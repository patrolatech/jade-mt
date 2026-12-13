import assert from 'node:assert/strict';
import { constants } from 'node:fs';
import {
  copyFile,
  cp,
  mkdtemp,
  readFile,
  rename,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { log } from 'node:console';
import {
  canonicalJsonBytes,
  hashPayload,
  verifyDocument,
  verifyResearchBundle,
} from '../../packages/evidence/dist/index.js';
import { publicationState, trustedKey } from './repository.js';

process.umask(0o077);
const [root, expected, pin] = process.argv.slice(2);
assert.ok(root && expected && pin);
const session = await mkdtemp(join(root, 'trials-'));
const original = join(root, 'bundle');
const bundle = join(session, 'replacement');
const times = [];
const start = performance.now();
const baseline = await verifyResearchBundle(original, expected);
const { heads } = await publicationState(root, pin, expected);
times.push({
  scenario: 'intact',
  verified: true,
  elapsedMs: performance.now() - start,
  heads,
});
const recovery = performance.now();
await cp(original, bundle, {
  recursive: true,
  force: false,
  errorOnExist: true,
  mode: constants.COPYFILE_FICLONE,
});
const copied = performance.now();
assert.equal(
  (await verifyResearchBundle(bundle, expected)).evidenceHash,
  expected,
);
times.push({
  scenario: 'recovered',
  copyMs: copied - recovery,
  verifyMs: performance.now() - copied,
  verified: true,
});

const manifest = 'evidence-manifest.json',
  index = 'bundle-files.json';
const files = JSON.parse(await readFile(join(bundle, index), 'utf8'));
const raw = Object.keys(files).find(
  (k) =>
    k.includes('/v1/http/') && k.endsWith('.bin') && files[k].bytes >= 1048576,
);
assert.ok(raw);
const result =
  'workspace/' +
  JSON.parse(await readFile(join(bundle, 'study.json'), 'utf8')).casePath;
async function modify(name: string, bytes: Buffer | string) {
  await writeFile(join(bundle, name), bytes);
}
async function rejection(scenario: string) {
  const begin = performance.now();
  let reason = '';
  try {
    await verifyResearchBundle(bundle, expected!);
  } catch (e) {
    reason = (e as Error).message.split('\n')[0]!;
  }
  assert.ok(reason, 'Unexpected acceptance: ' + scenario);
  times.push({
    scenario,
    rejected: true,
    reason,
    elapsedMs: performance.now() - begin,
  });
}
for (const [scenario, name] of [
  ['source-byte', raw],
  ['derived-result', result],
  ['manifest', manifest],
] as const) {
  const bytes = await readFile(join(bundle, name));
  bytes[bytes.length - 1] = bytes.at(-1)! ^ 1;
  await modify(name, bytes);
  await rejection(scenario);
  await copyFile(join(original, name), join(bundle, name));
}
await rename(join(bundle, result), join(session, 'removed'));
await rejection('removed');
await rename(join(session, 'removed'), join(bundle, result));
const changed = canonicalJsonBytes({
  ...baseline.manifest,
  methodology: { id: 'JADE-ENV', version: '0.1', status: 'draft' },
});
await modify(manifest, changed);
await modify('manifest.sha256', hashPayload(changed) + '\n');
await rejection('methodology');
await modify(index, canonicalJsonBytes({}));
await modify(manifest, canonicalJsonBytes(baseline.manifest));
await modify('manifest.sha256', expected + '\n');
await rejection('inventory');

// Controlled replacement of a derived research note, with all internal commitments regenerated.
const note = 'study.json';
const description = JSON.parse(await readFile(join(bundle, note), 'utf8'));
description.observations.push('Synthetic substitution test only');
const noteBytes = canonicalJsonBytes(description);
await modify(note, noteBytes);
files[note] = { bytes: noteBytes.length, sha256: hashPayload(noteBytes) };
const indexBytes = canonicalJsonBytes(files);
await modify(index, indexBytes);
const forged = canonicalJsonBytes({
  ...baseline.manifest,
  observations: description.observations,
  evidenceUri: 'urn:sha256:' + hashPayload(indexBytes),
});
const forgedDigest = hashPayload(forged);
await modify(manifest, forged);
await modify('manifest.sha256', forgedDigest + '\n');
assert.equal(
  (await verifyResearchBundle(bundle, forgedDigest)).evidenceHash,
  forgedDigest,
);
await rejection('rewritten-inventory-and-local-hashes');
const signature = await readFile(join(root, 'signed', 'manifest.ed25519'));
assert.throws(
  () => verifyDocument(forged, signature, trustedKey(pin)),
  /Untrusted/,
);
times.push({
  scenario: 'replacement-signature',
  internallyConsistent: true,
  rejected: true,
});
await writeFile(
  join(session, 'observations.json'),
  JSON.stringify(times, null, 2) + '\n',
  { flag: 'wx' },
);
log(
  session,
  times.map((x) => x.scenario),
);
