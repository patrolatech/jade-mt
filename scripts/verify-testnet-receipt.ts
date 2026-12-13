import assert from 'node:assert/strict';
import { log, error } from 'node:console';
import { readFile } from 'node:fs/promises';
import { verifyEvidenceBundle } from '../packages/evidence/dist/index.js';
import {
  Keypair,
  Networks,
  TESTNET_RPC,
  TestnetAttestationClient,
  rpc,
  sha256,
} from '../packages/stellar/dist/index.js';

try {
  const path = process.argv[2];
  if (!path) throw new Error('Usage: pnpm smoke:testnet <receipt.json>');
  const receipt = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(receipt.network, 'Stellar Testnet');
  assert.equal(receipt.networkPassphrase, Networks.TESTNET);
  assert.equal(receipt.transactionStatus, 'SUCCESS');
  const proof = await verifyEvidenceBundle(
    receipt.bundleDirectory,
    receipt.manifestHash,
  );
  assert.equal(proof.validationId, receipt.validationId);
  assert.equal(receipt.attestationId, proof.validationId);
  const wasmHash = sha256(
    await readFile('target/wasm32v1-none/release/jade_attestation.wasm'),
  );
  assert.equal(wasmHash, receipt.contractWasmHash);
  const client = new TestnetAttestationClient({
    rpcUrl: TESTNET_RPC,
    networkPassphrase: Networks.TESTNET,
    contractId: receipt.contractId,
    expectedWasmHash: wasmHash,
    signer: Keypair.fromPublicKey(receipt.validator),
  });
  await client.verifyContract();
  const transaction = await client.session.server.getTransaction(
    receipt.transactionHash,
  );
  assert.equal(
    transaction.status,
    rpc.Api.GetTransactionStatus.SUCCESS,
    'Transaction is not confirmed or outside RPC retention',
  );
  assert.ok(transaction.status === rpc.Api.GetTransactionStatus.SUCCESS);
  assert.equal(transaction.ledger, receipt.ledger);
  assert.equal(transaction.txHash, receipt.transactionHash);
  const envelope = transaction.envelopeXdr;
  assert.ok(envelope.type === 'envelopeTypeTx');
  assert.equal(envelope.v1.tx.operations.length, 1);
  const expectedOperation = client.attestOperation({
    validationId: proof.validationId,
    evidenceHash: proof.evidenceHash,
    methodologyVersion: 'JADE-ENV-0.1',
    result: 'INCONCLUSIVE',
    validator: receipt.validator,
  });
  const actual = envelope.v1.tx.operations[0]!;
  assert.ok(
    actual.body.type === 'invokeHostFunction' &&
      expectedOperation.body.type === 'invokeHostFunction',
  );
  assert.equal(
    actual.body.invokeHostFunctionOp.hostFunction.toXDR('base64'),
    expectedOperation.body.invokeHostFunctionOp.hostFunction.toXDR('base64'),
  );
  const readback = await client.getAttestation(receipt.attestationId);
  assert.ok(readback);
  assert.equal(readback.evidenceHash, proof.evidenceHash);
  assert.equal(readback.result, 'INCONCLUSIVE');
  assert.equal(readback.methodologyVersion, 'JADE-ENV-0.1');
  log(
    JSON.stringify(
      {
        outcome: 'HISTORICAL TRANSACTION REVERIFIED',
        transactionHash: transaction.txHash,
        ledger: transaction.ledger,
        validationId: proof.validationId,
        readbackDigest: readback.evidenceHash,
        currentStatus: readback.status,
        digestMatch: true,
        offlineVerification: 'passed',
      },
      null,
      2,
    ),
  );
} catch (cause) {
  error(
    (cause instanceof Error ? cause.message : String(cause)).replace(
      /S[A-Z2-7]{55}/g,
      '[REDACTED]',
    ),
  );
  process.exitCode = 1;
}
