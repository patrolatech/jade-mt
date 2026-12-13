import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { log } from 'node:console';
import {
  verifyDocument,
  verifyHistory,
  verifyResearchBundle,
} from '../../packages/evidence/dist/index.js';
import { records, trustedKey } from './repository.js';
import {
  Keypair,
  TestnetAttestationClient,
} from '../../packages/stellar/dist/index.js';
import { config } from './deployment.js';

process.umask(0o077);
const [root, id, pin, phase] = process.argv.slice(2);
assert.ok(root && id && pin && (phase === 'active' || phase === 'revoked'));
assert.match(id, /^rv02-[0-9a-f]{64}$/);
const checkpoint = join(root, 'active-cache');
if (phase === 'active') {
  await mkdir(checkpoint);
  await copyFile(
    join(root, 'signed', 'manifest.ed25519'),
    join(checkpoint, 'signature'),
  );
  await copyFile(
    join(root, 'bundle', 'evidence-manifest.json'),
    join(checkpoint, 'manifest'),
  );
  await copyFile(
    join(root, 'signed', id, '1.json'),
    join(checkpoint, 'snapshot'),
  );
}
const key = trustedKey(pin);
const client = new TestnetAttestationClient({
  ...config,
  signer: Keypair.fromPublicKey(config.validator),
});
const samples = [];
for (const mode of ['A', 'B']) {
  // P0: identical package verification in both arms. No cached trust in local digest markers.
  const start = performance.now();
  const manifest: Buffer = await readFile(
    join(root, 'bundle', 'evidence-manifest.json'),
  );
  const pub: ReturnType<typeof verifyDocument>[number] = verifyDocument(
    manifest,
    await readFile(join(root, 'signed', 'manifest.ed25519')),
    key,
  )[1]!;
  assert.equal(pub.id, id);
  const state = verifyHistory(
    await records(join(root, 'signed'), pub),
    pub,
    key,
  );
  const signatureAndStateMs = performance.now() - start;
  const content = await verifyResearchBundle(
    join(root, 'bundle'),
    pub.evidenceHash,
  );
  assert.equal(state.status, phase === 'active' ? 'Active' : 'Revoked');
  const offchainMs = performance.now() - start;
  let readMs: number | null = null;
  if (mode === 'B') {
    const before = performance.now();
    const live = await client.getAttestation(id);
    readMs = performance.now() - before;
    assert.equal(live?.evidenceHash, content.evidenceHash);
    assert.equal(live?.status, state.status);
    assert.equal(live?.methodologyVersion, state.methodology);
    assert.equal(live?.result, state.result);
  }
  samples.push({
    scenario: 'P0',
    mode,
    signatureAndStateMs,
    offchainMs,
    readMs,
    totalMs: performance.now() - start,
    status: state.status,
    head: state.head,
    evidenceHash: content.evidenceHash,
  });
}
// P1: verify the previously held signed checkpoint with no access to the latest journal.
const previous = verifyDocument(
  await readFile(join(checkpoint, 'manifest')),
  await readFile(join(checkpoint, 'signature')),
  key,
)[1]!;
assert.equal(previous.id, id);
const snapshot = verifyHistory(
  [await readFile(join(checkpoint, 'snapshot'))],
  previous,
  key,
);
samples.push({
  scenario: 'P1',
  mode: 'A',
  snapshot: snapshot.status,
  currentStateFromSnapshot: null,
  rollbackDetectedWithNewHead: snapshot.head !== samples[0]!.head,
});
// P2: this read has no package input or signing secret. Log the public observation even if the archive is absent.
const before = performance.now();
const remote = await client.getAttestation(id);
assert.ok(remote);
samples.push({
  scenario: 'P2',
  mode: 'B',
  readMs: performance.now() - before,
  remote,
});
assert.equal(remote.status, samples[0]!.status);
assert.equal(remote.evidenceHash, previous.evidenceHash);
const report =
  JSON.stringify({ phase, at: new Date().toISOString(), samples }, null, 2) +
  '\n';
await writeFile(join(root, 'comparison-' + phase + '.json'), report, {
  flag: 'wx',
});
log(report);
