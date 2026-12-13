# Initial attestation contract

This contract stores an attestation supplied by an authorized validator. It has no
environmental algorithms or geospatial/source concepts. The ABI and storage layout
are engineering hypotheses for Intern 1 to evaluate.

- `__constructor(admin)` initializes the admin atomically and requires its authorization.
- `attest(validation_id, evidence_hash, methodology_version, result, validator)`
  only accepts that admin as validator and requires Soroban authorization for the
  full invocation. Duplicate IDs, including revoked IDs, cannot be overwritten.
- `get_attestation(validation_id)` reads the record or returns `None` for an absent key.
- `extend_ttl(validation_id)` renews TTL; no authorization, no data change.
- `revoke(validation_id)` requires the stored admin's authorization and retains the
  original hash and result. Repeating a revocation is harmless; unknown IDs error.

The result variants are `Pass`, `Fail`, `Inconclusive`, `Error`; lifecycle status is
`Active` or `Revoked`. The hash is `BytesN<32>`. Initial ID/methodology string limits
are 128/64 bytes. There is no key rotation, multi-validator system or upgrade flow.

## Storage and lifecycle

Instance storage holds the admin; one Persistent entry holds each attestation.
`attest` and `revoke` renew the attestation, instance and Wasm TTL up to the
smaller of 365 days and the environment limit (threshold up to 30 days), and `extend_ttl(validation_id)` lets anyone renew without
authorization. Reads never extend TTL. Rationale, experiments and policy:
`docs/research/soroban-storage-ttl.md`; record and auth model:
`docs/research/attestation-model-v01.md`.

Native expiration tests cross the observed live-until boundary but do not prove
network restoration. `pnpm research:archival` runs two independent archived entries
through actual automatic and manual restoration on an isolated local network.
Its `archival-experiment` feature uses a 128-ledger target and rejects non-standalone
network initialization. The normal `pnpm demo:testnet` build never enables it.
See the storage document for experiment receipts and limits.

Active authorization tests verify recorded auth trees and reject both an outsider
address and an unsigned claim to the admin identity.

## Tooling

Rust 1.91+ is required by pinned Soroban SDK 27.0.6. Use a Rust toolchain that
supports the committed Cargo lockfile. Native tests do not require Stellar CLI:

```bash
cargo test --workspace
cargo fmt --check
rustup target add wasm32v1-none
cargo build --release --target wasm32v1-none -p jade-attestation
```

Wasm output: `target/wasm32v1-none/release/jade_attestation.wasm`.

The standalone `pnpm demo:testnet` explicitly creates an isolated Testnet identity,
funds/deploys when needed and confirms a registration through the pinned JavaScript
SDK. Ordinary application startup does not publish to Stellar. See
`docs/research/testnet-demo.md` for credential handling and observed proof.

The SDK macro generates `Self::Error` conversion types that clash with the requested
`ValidationResult::Error` variant under this Rust compiler. A documented
`ambiguous_associated_items` lint allowance preserves the required ABI until the
upstream macro qualifies that associated type. It does not disable authorization
or contract errors.

[Official Soroban SDK](https://docs.rs/soroban-sdk/27.0.6/soroban_sdk/)
and [Stellar CLI](https://developers.stellar.org/docs/tools/cli/stellar-cli).
