import assert from 'node:assert/strict';
import { error, log } from 'node:console';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  researchMethod,
  verifyResearchBundle,
  publications,
  type Publication,
} from '../../packages/evidence/dist/index.js';
import {
  Keypair,
  Networks,
  TESTNET_RPC,
  TestnetAttestationClient,
  attestationKey,
  rpc,
  testnetDemoSigner,
  textValue,
} from '../../packages/stellar/dist/index.js';
import { publicationState, revokeControl } from './repository.js';

import { config } from './deployment.js';
const { validator, contractId } = config;
function input(pub: Publication) {
  return {
    validationId: pub.id,
    evidenceHash: pub.evidenceHash,
    methodologyVersion: researchMethod,
    result: 'INCONCLUSIVE' as const,
    validator,
  };
}
function call(
  client: TestnetAttestationClient,
  pub: Publication,
  revoke: boolean,
) {
  if (!revoke) return client.attestOperation(input(pub));
  assert.equal(pub.purpose, 'revocation-control');
  return client.contract.call('revoke', textValue(pub.id));
}

async function checkTransaction(
  client: TestnetAttestationClient,
  pub: Publication,
  revoke: boolean,
  hash: string,
) {
  assert.match(hash, /^[a-f0-9]{64}$/);
  const tx = await client.session.server.getTransaction(hash);
  assert.ok(
    tx.status === rpc.Api.GetTransactionStatus.SUCCESS,
    'Not confirmed or outside RPC retention',
  );
  assert.equal(tx.txHash, hash);
  const envelope = tx.envelopeXdr;
  assert.ok(envelope.type === 'envelopeTypeTx');
  assert.equal(envelope.v1.tx.operations.length, 1);
  const actual = envelope.v1.tx.operations[0]!,
    expected = call(client, pub, revoke);
  assert.ok(
    actual.body.type === 'invokeHostFunction' &&
      expected.body.type === 'invokeHostFunction',
  );
  assert.equal(
    actual.body.invokeHostFunctionOp.hostFunction.toXDR('base64'),
    expected.body.invokeHostFunctionOp.hostFunction.toXDR('base64'),
  );
  return {
    transactionHash: hash,
    status: tx.status,
    ledger: tx.ledger,
    createdAt: tx.createdAt,
    feeChargedStroops: tx.resultXdr.feeCharged.toString(),
    envelopeXdr: tx.envelopeXdr.toXDR('base64'),
    resultXdr: tx.resultXdr.toXDR('base64'),
  };
}

async function read(client: TestnetAttestationClient, pub: Publication) {
  const start = performance.now();
  const value = await client.getAttestation(pub.id);
  const elapsedMs = performance.now() - start;
  assert.ok(value, 'No live record');
  assert.deepEqual(value, { ...input(pub), status: value.status });
  const ledger = await client.session.server.getLedgerEntries(
    attestationKey(contractId, pub.id),
  );
  assert.equal(ledger.entries.length, 1);
  return {
    value,
    elapsedMs,
    ledger: ledger.latestLedger,
    liveUntil: ledger.entries[0]!.liveUntilLedgerSeq,
  };
}

async function main() {
  process.umask(0o077);
  const [action, directory, expected, key] = process.argv.slice(2);
  assert.ok(action && directory);
  if (process.env.STELLAR_NETWORK)
    assert.equal(process.env.STELLAR_NETWORK, 'testnet');
  if (process.env.STELLAR_RPC_URL)
    assert.equal(process.env.STELLAR_RPC_URL, TESTNET_RPC);
  if (process.env.STELLAR_NETWORK_PASSPHRASE)
    assert.equal(process.env.STELLAR_NETWORK_PASSPHRASE, Networks.TESTNET);
  const publicClient = new TestnetAttestationClient({
    ...config,
    signer: Keypair.fromPublicKey(validator),
  });
  const network = await publicClient.session.verifyNetwork();
  await publicClient.verifyContract();
  if (action === 'lookup') {
    // The only input is an opaque identifier. No document store or secret required.
    assert.match(directory, /^(?:fc02|rv02)-[a-f0-9]{64}$/);
    const value = await publicClient.getAttestation(directory);
    assert.ok(value, 'Absent from live contract state');
    log(JSON.stringify({ config, value }, null, 2));
    return;
  }
  assert.ok(expected && key, 'Expected external digest and issuer public key');
  const path = join(directory, 'testnet');
  const proof = await verifyResearchBundle(join(directory, 'bundle'), expected);
  const { entries, heads } = await publicationState(directory, key, expected);
  assert.deepEqual(
    entries,
    publications(proof.manifest.execution.id, expected),
  );
  const primary = entries[0]!,
    control = entries[1]!;
  assert.equal(heads[0]!.status, 'Active');
  if (action === 'check') {
    const current = [];
    for (const [i, pub] of entries.entries()) {
      const state = await read(publicClient, pub);
      assert.equal(
        state.value.status,
        heads[i]!.status,
        'Signed history and contract differ',
      );
      current.push(state);
    }
    const required = [
      'research.receipt.json',
      'revocation-control.receipt.json',
    ];
    if (heads[1]!.status === 'Revoked') required.push('revoke.receipt.json');
    assert.deepEqual(
      (await readdir(path)).filter((n) => n.endsWith('.receipt.json')).sort(),
      required.sort(),
    );
    for (const name of required) {
      const receipt = JSON.parse(await readFile(join(path, name), 'utf8'));
      const pub = name === 'research.receipt.json' ? primary : control;
      assert.equal(receipt.revoke, name === 'revoke.receipt.json');
      assert.deepEqual(receipt.config, config);
      assert.deepEqual(receipt.publication, pub);
      const tx = await checkTransaction(
        publicClient,
        pub,
        receipt.revoke,
        receipt.transaction.transactionHash,
      );
      assert.deepEqual(tx, receipt.transaction);
    }
    log(
      JSON.stringify(
        {
          outcome: 'Live state and supplied historical transactions verified',
          current,
        },
        null,
        2,
      ),
    );
    return;
  }
  assert.ok(action === 'issue' || action === 'revoke-control');
  const signer = await testnetDemoSigner(validator);
  const client = new TestnetAttestationClient({ ...config, signer });
  await client.verifyContract();
  await mkdir(path, { recursive: true, mode: 0o700 });
  const record = async (name: string, data: unknown) =>
    writeFile(
      join(path, name + '.json'),
      JSON.stringify(data, null, 2) + '\n',
      { flag: 'wx' },
    );
  const send = async (pub: Publication, revoke = false) => {
    const tag = revoke ? 'revoke' : pub.purpose;
    const existing = await client.getAttestation(pub.id);
    if (revoke) {
      assert.equal(pub.purpose, 'revocation-control');
      assert.deepEqual(existing, { ...input(pub), status: 'Active' });
    } else
      assert.equal(
        existing,
        null,
        'Already issued, inspect instead of resubmitting',
      );
    const start = performance.now();
    const prepared = await client.session.prepare(call(client, pub, revoke));
    const simulateMs = performance.now() - start;
    const predicted = Buffer.from(prepared.transaction.hash()).toString('hex');
    await record(tag + '.prepared', {
      publication: pub,
      revoke,
      transactionHash: predicted,
      metrics: prepared.metrics,
      at: new Date().toISOString(),
    });
    const sent = performance.now();
    const result = await client.session.submit(
      prepared.transaction,
      async (hash) =>
        record(tag + '.pending', { hash, at: new Date().toISOString() }),
    );
    const submitConfirmMs = performance.now() - sent;
    assert.equal(predicted, result.txHash);
    const transaction = await checkTransaction(
      publicClient,
      pub,
      revoke,
      result.txHash,
    );
    const readback = await read(publicClient, pub);
    assert.equal(readback.value.status, revoke ? 'Revoked' : 'Active');
    await record(tag + '.receipt', {
      config,
      protocol: network.protocolVersion,
      publication: pub,
      revoke,
      transaction,
      readback,
      simulateMs,
      submitConfirmMs,
      totalMs: performance.now() - start,
      at: new Date().toISOString(),
    });
    log(
      tag,
      result.txHash,
      result.ledger,
      readback.value.status,
      transaction.feeChargedStroops,
    );
  };
  if (action === 'issue') {
    assert.equal(heads[1]!.status, 'Active');
    await send(primary);
    await send(control);
  } else {
    const prior = await read(publicClient, primary);
    assert.equal(prior.value.status, 'Active');
    assert.equal((await read(publicClient, control)).value.status, 'Active');
    if (heads[1]!.status === 'Active') {
      const start = performance.now();
      const state = await revokeControl(directory, key, expected);
      await record('offchain-revocation', {
        state,
        elapsedMs: performance.now() - start,
      });
    }
    await send(control, true);
    assert.equal((await read(publicClient, primary)).value.status, 'Active');
  }
}
main().catch(async (e) => {
  const reason = (e instanceof Error ? e.message : 'Failure')
    .replace(/S[A-Z2-7]{55}/g, '[REDACTED]')
    .slice(0, 420);
  error(reason);
  const [action, dir] = process.argv.slice(2);
  if (dir && (action === 'issue' || action === 'revoke-control')) {
    await writeFile(
      join(dir, 'failure-' + Date.now() + '.json'),
      JSON.stringify({ action, reason, at: new Date().toISOString() }),
      { flag: 'wx', mode: 0o600 },
    ).catch(() => {});
  }
  process.exitCode = 1;
});
