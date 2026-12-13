import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
  type Transaction,
} from '@stellar/stellar-sdk';
import type { ValidationStatus } from '@jade/schemas';

export const TESTNET_RPC = 'https://soroban-testnet.stellar.org';
export const TESTNET_PASSPHRASE = Networks.TESTNET;
export const sha256 = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
export const symbol = (value: string) =>
  nativeToScVal(value, { type: 'symbol' });
export const textValue = (value: string) =>
  nativeToScVal(value, { type: 'string' });
export const variant = (name: string) => xdr.ScVal.scvVec([symbol(name)]);

export interface Attestation {
  validationId: string;
  evidenceHash: string;
  methodologyVersion: string;
  result: ValidationStatus;
  validator: string;
  status: 'Active' | 'Revoked';
}

export interface StellarClientConfig {
  rpcUrl: string;
  networkPassphrase: string;
  contractId: string;
  expectedWasmHash: string;
  signer: Keypair;
}

export function assertTestnet(rpcUrl: string, passphrase: string) {
  assert.equal(
    rpcUrl,
    TESTNET_RPC,
    'Only the dedicated Stellar Testnet RPC is allowed',
  );
  assert.equal(
    passphrase,
    Networks.TESTNET,
    'Only the Stellar Testnet passphrase is allowed',
  );
}

export function attestationKey(contractId: string, validationId: string) {
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(contractId).toScAddress(),
      key: xdr.ScVal.scvVec([symbol('Attestation'), textValue(validationId)]),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
}

export function simulationMetrics(
  simulation: rpc.Api.SimulateTransactionSuccessResponse,
  transaction: Transaction,
) {
  const data = simulation.transactionData.build();
  const resources = data.resources;
  return {
    simulationLedger: simulation.latestLedger,
    cpuInstructionBudget: resources.instructions,
    diskReadBytes: resources.diskReadBytes,
    writeBytes: resources.writeBytes,
    readOnlyEntries: resources.footprint.readOnly.length,
    readWriteEntries: resources.footprint.readWrite.length,
    minResourceFeeStroops: simulation.minResourceFee,
    resourceFeeStroops: data.resourceFee.toString(),
    totalEstimatedFeeStroops: transaction.fee,
    inclusionFeeStroops: (
      BigInt(transaction.fee) - data.resourceFee
    ).toString(),
    // Memory and measured CPU are not exposed by this SDK response.
    restorePreambleRequired: rpc.Api.isSimulationRestore(simulation),
    automaticRestoreEntries:
      data.ext.type === 'resourceExt'
        ? data.ext.resourceExt.archivedSorobanEntries.length
        : 0,
  };
}

export class RpcSession {
  readonly server: rpc.Server;
  readonly passphrase: string;
  constructor(
    readonly signer: Keypair,
    network: 'testnet' | 'local-archival' = 'testnet',
  ) {
    this.passphrase =
      network === 'testnet'
        ? Networks.TESTNET
        : 'Standalone Network ; February 2017';
    this.server = new rpc.Server(
      network === 'testnet' ? TESTNET_RPC : 'http://127.0.0.1:18000/rpc',
      { timeout: 30_000, allowHttp: network === 'local-archival' },
    );
  }

  async verifyNetwork() {
    const network = await this.server.getNetwork();
    assert.equal(
      network.passphrase,
      this.passphrase,
      'Unexpected network passphrase',
    );
    return network;
  }

  async build(operation: xdr.Operation, data?: xdr.SorobanTransactionData) {
    await this.verifyNetwork();
    const builder = new TransactionBuilder(
      await this.server.getAccount(this.signer.publicKey()),
      {
        fee: BASE_FEE,
        networkPassphrase: this.passphrase,
      },
    )
      .addOperation(operation)
      .setTimeout(120);
    if (data) builder.setSorobanData(data);
    return builder.build();
  }

  async prepare(operation: xdr.Operation, data?: xdr.SorobanTransactionData) {
    const transaction = await this.build(operation, data);
    const simulation = await this.server.simulateTransaction(transaction);
    if (rpc.Api.isSimulationError(simulation))
      throw new Error(`Simulation: ${simulation.error}`);
    if (rpc.Api.isSimulationRestore(simulation))
      throw new Error(
        'Simulation requires a separate RestoreFootprint transaction before retrying',
      );
    assert.ok(
      rpc.Api.isSimulationSuccess(simulation),
      'Simulation did not succeed',
    );
    // This demo uses source-account authorization only; never sign an unknown address's auth.
    for (const auth of simulation.result?.auth ?? [])
      assert.equal(
        auth.credentials.type,
        'sorobanCredentialsSourceAccount',
        'Unexpected contract authorizer',
      );
    const prepared = rpc.assembleTransaction(transaction, simulation).build();
    return {
      transaction: prepared,
      simulation,
      metrics: simulationMetrics(simulation, prepared),
    };
  }

  async submit(
    transaction: Transaction,
    onSubmitted?: (hash: string) => Promise<void>,
  ) {
    await this.verifyNetwork();
    assert.equal(transaction.networkPassphrase, this.passphrase);
    transaction.sign(this.signer);
    const expectedHash = Buffer.from(transaction.hash()).toString('hex');
    const submitted = await this.server.sendTransaction(transaction);
    assert.equal(submitted.hash, expectedHash, 'RPC transaction hash mismatch');
    if (submitted.status !== 'PENDING' && submitted.status !== 'DUPLICATE') {
      throw new Error(
        `Submission: ${submitted.status}; ${submitted.errorResult?.toXDR('base64') ?? 'no result XDR'}`,
      );
    }
    await onSubmitted?.(submitted.hash);
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      const result = await this.server.getTransaction(submitted.hash);
      if (result.status === rpc.Api.GetTransactionStatus.FAILED)
        throw new Error(
          `Confirmation FAILED: ${submitted.hash}; ${result.resultXdr.toXDR('base64')}`,
        );
      if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
        assert.equal(result.txHash, expectedHash);
        return result;
      }
      await setTimeout(1_000);
    }
    throw new Error(
      `Confirmation timed out; inspect transaction ${submitted.hash} before retrying`,
    );
  }

  async transact(operation: xdr.Operation) {
    const prepared = await this.prepare(operation);
    return {
      result: await this.submit(prepared.transaction),
      metrics: prepared.metrics,
    };
  }
}

export class TestnetAttestationClient {
  readonly session: RpcSession;
  readonly contract: Contract;
  constructor(readonly config: StellarClientConfig) {
    assertTestnet(config.rpcUrl, config.networkPassphrase);
    assert.match(config.expectedWasmHash, /^[a-f0-9]{64}$/);
    this.session = new RpcSession(config.signer);
    this.contract = new Contract(config.contractId);
  }

  async verifyContract() {
    await this.session.verifyNetwork();
    assert.equal(
      sha256(
        await this.session.server.getContractWasmByContractId(
          this.config.contractId,
        ),
      ),
      this.config.expectedWasmHash,
      'Contract Wasm version mismatch',
    );
    const entries = await this.session.server.getLedgerEntries(
      this.contract.getFootprint(),
    );
    const entry = entries.entries[0];
    assert.ok(
      entry && entry.val.type === 'contractData',
      'Contract instance missing or archived',
    );
    const value = entry.val.contractData.val;
    assert.ok(value.type === 'scvContractInstance');
    const admin = value.instance.storage?.find(
      (item) => JSON.stringify(scValToNative(item.key)) === '["Admin"]',
    );
    assert.ok(admin, 'Contract admin is not initialized');
    assert.equal(
      scValToNative(admin.val),
      this.config.signer.publicKey(),
      'Contract validator differs from the isolated Testnet signer',
    );
    return {
      contractId: this.config.contractId,
      contractWasmHash: this.config.expectedWasmHash,
      validator: this.config.signer.publicKey(),
      contractVersionVerification: 'exact Wasm SHA-256 equality',
    };
  }

  attestOperation(input: Omit<Attestation, 'status'>) {
    assert.equal(
      input.result,
      'INCONCLUSIVE',
      'Demo only registers INCONCLUSIVE experimental evidence',
    );
    if (input.methodologyVersion === 'JADE-ENV-0.2-DRAFT') {
      assert.match(input.validationId, /^(fc02|rv02)-[0-9a-f]{64}$/);
    } else {
      assert.equal(input.methodologyVersion, 'JADE-ENV-0.1');
    }
    assert.equal(input.validator, this.config.signer.publicKey());
    assert.match(input.evidenceHash, /^[a-f0-9]{64}$/);
    return this.contract.call(
      'attest',
      textValue(input.validationId),
      nativeToScVal(Buffer.from(input.evidenceHash, 'hex')),
      textValue(input.methodologyVersion),
      variant('Inconclusive'),
      new Address(input.validator).toScVal(),
    );
  }

  async attest(input: Omit<Attestation, 'status'>) {
    await this.verifyContract();
    const { result } = await this.session.transact(this.attestOperation(input));
    return { transactionHash: result.txHash, ledger: result.ledger };
  }

  async getAttestation(validationId: string): Promise<Attestation | null> {
    await this.verifyContract();
    const { simulation } = await this.session.prepare(
      this.contract.call('get_attestation', textValue(validationId)),
    );
    assert.ok(simulation.result);
    const value: unknown = scValToNative(simulation.result.retval);
    if (value == null) return null;
    assert.ok(typeof value === 'object');
    const record = value as Record<string, unknown>;
    assert.equal(record.validation_id, validationId);
    assert.ok(
      record.evidence_hash instanceof Uint8Array &&
        record.evidence_hash.byteLength === 32,
    );
    assert.ok(typeof record.methodology_version === 'string');
    assert.equal(record.validator, this.config.signer.publicKey());
    const results: Record<string, ValidationStatus> = {
      Pass: 'PASS',
      Fail: 'FAIL',
      Inconclusive: 'INCONCLUSIVE',
      Error: 'ERROR',
    };
    assert.ok(Array.isArray(record.result) && record.result.length === 1);
    const result = results[String(record.result[0])];
    assert.ok(result);
    assert.ok(Array.isArray(record.status) && record.status.length === 1);
    const status: unknown = record.status[0];
    assert.ok(status === 'Active' || status === 'Revoked');
    return {
      validationId,
      evidenceHash: Buffer.from(record.evidence_hash).toString('hex'),
      methodologyVersion: record.methodology_version,
      validator: this.config.signer.publicKey(),
      result,
      status,
    };
  }

  async revoke(validationId: string) {
    await this.verifyContract();
    const { result } = await this.session.transact(
      this.contract.call('revoke', textValue(validationId)),
    );
    return { transactionHash: result.txHash, ledger: result.ledger };
  }
}

export type AttestationClient = Pick<
  TestnetAttestationClient,
  'attest' | 'getAttestation' | 'revoke'
>;
export const createStellarClient = (
  config: StellarClientConfig,
): AttestationClient => new TestnetAttestationClient(config);
export {
  Address,
  Keypair,
  Networks,
  Operation,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
};
