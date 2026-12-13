#![no_std]
// soroban-sdk 27.0.6's generated conversions use Self::Error, which collides
// with the required ValidationResult::Error ABI variant (upstream macro issue).
#![allow(ambiguous_associated_items)]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, Address, BytesN, Env,
    String,
};

// Five seconds per ledger is an estimate, not a scheduling guarantee.
// Effective limits are read from the host for each environment.
#[cfg(not(feature = "archival-experiment"))]
const LEDGERS_PER_DAY: u32 = 17_280;
#[cfg(not(feature = "archival-experiment"))]
const RENEW_THRESHOLD: u32 = 30 * LEDGERS_PER_DAY;
#[cfg(feature = "archival-experiment")]
const RENEW_THRESHOLD: u32 = 32;
#[cfg(not(feature = "archival-experiment"))]
const RENEW_TO: u32 = 365 * LEDGERS_PER_DAY;
#[cfg(feature = "archival-experiment")]
const RENEW_TO: u32 = 128;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum ValidationResult {
    Pass,
    Fail,
    Inconclusive,
    Error,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AttestationStatus {
    Active,
    Revoked,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Attestation {
    pub validation_id: String,
    pub evidence_hash: BytesN<32>,
    pub methodology_version: String,
    pub result: ValidationResult,
    pub validator: Address,
    pub status: AttestationStatus,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Attestation(String),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    Unauthorized = 1,
    AlreadyExists = 2,
    NotFound = 3,
    InvalidInput = 4,
    NotInitialized = 5,
}

#[contractevent]
pub struct Attested {
    #[topic]
    pub validation_id: String,
    pub validator: Address,
}

#[contractevent]
pub struct Revoked {
    #[topic]
    pub validation_id: String,
}

#[contract]
pub struct JadeAttestation;

#[contractimpl]
impl JadeAttestation {
    pub fn __constructor(env: Env, admin: Address) {
        #[cfg(feature = "archival-experiment")]
        {
            let local_network: BytesN<32> = env
                .crypto()
                .sha256(&soroban_sdk::Bytes::from_slice(
                    &env,
                    b"Standalone Network ; February 2017",
                ))
                .into();
            assert_eq!(env.ledger().network_id(), local_network);
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
    }

    pub fn attest(
        env: Env,
        validation_id: String,
        evidence_hash: BytesN<32>,
        methodology_version: String,
        result: ValidationResult,
        validator: Address,
    ) -> Result<(), Error> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(Error::NotInitialized)?;
        if validator != admin {
            return Err(Error::Unauthorized);
        }
        validator.require_auth();
        if validation_id.is_empty()
            || validation_id.len() > 128
            || methodology_version.is_empty()
            || methodology_version.len() > 64
        {
            return Err(Error::InvalidInput);
        }
        let key = DataKey::Attestation(validation_id.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::AlreadyExists);
        }
        let attestation = Attestation {
            validation_id: validation_id.clone(),
            evidence_hash,
            methodology_version,
            result,
            validator: validator.clone(),
            status: AttestationStatus::Active,
        };
        env.storage().persistent().set(&key, &attestation);
        Self::keep_alive(&env, &key);
        Attested {
            validation_id,
            validator,
        }
        .publish(&env);
        Ok(())
    }

    pub fn get_attestation(env: Env, validation_id: String) -> Option<Attestation> {
        env.storage()
            .persistent()
            .get(&DataKey::Attestation(validation_id))
    }

    /// Renews the TTL of an attestation and of the contract instance. Anyone may
    /// call it: it changes no data and only prepays rent. Simulation prepares
    /// restoration of archived entries; only a confirmed transaction restores them.
    pub fn extend_ttl(env: Env, validation_id: String) -> Result<(), Error> {
        let key = DataKey::Attestation(validation_id);
        if !env.storage().persistent().has(&key) {
            return Err(Error::NotFound);
        }
        Self::keep_alive(&env, &key);
        Ok(())
    }

    pub fn revoke(env: Env, validation_id: String) -> Result<(), Error> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(Error::NotInitialized)?;
        admin.require_auth();
        let key = DataKey::Attestation(validation_id.clone());
        let mut attestation: Attestation = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::NotFound)?;
        if attestation.status == AttestationStatus::Revoked {
            return Ok(());
        }
        attestation.status = AttestationStatus::Revoked;
        env.storage().persistent().set(&key, &attestation);
        Self::keep_alive(&env, &key);
        Revoked { validation_id }.publish(&env);
        Ok(())
    }

    fn keep_alive(env: &Env, key: &DataKey) {
        let target = RENEW_TO.min(env.storage().max_ttl());
        let threshold = RENEW_THRESHOLD.min(target / 4);
        env.storage()
            .persistent()
            .extend_ttl(key, threshold, target);
        // Instance extension also extends the Wasm, with independent TTL checks.
        env.storage().instance().extend_ttl(threshold, target);
    }
}

#[cfg(test)]
mod test;
