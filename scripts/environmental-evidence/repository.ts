import assert from 'node:assert/strict';
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
} from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  canonicalJsonBytes,
  hashPayload,
  signPublication,
  verifyDocument,
  verifyHistory,
  verifyResearchBundle,
  type Publication,
} from '../../packages/evidence/dist/index.js';

const authority = '.data/environmental-evidence-issuer';
const file = join(authority, 'ed25519.pem');
export async function issuer() {
  await mkdir(authority, { mode: 0o700, recursive: true });
  assert.equal((await stat(authority)).mode & 0o077, 0);
  if (!(await readdir(authority)).includes('ed25519.pem')) {
    const { privateKey } = generateKeyPairSync('ed25519');
    await writeFile(file, privateKey.export({ format: 'pem', type: 'pkcs8' }), {
      mode: 0o600,
      flag: 'wx',
    });
  }
  assert.equal((await stat(file)).mode & 0o077, 0);
  return createPrivateKey(await readFile(file));
}
export function trustedKey(encoded: string) {
  assert.match(encoded, /^[0-9a-f]{88}$/);
  return createPublicKey({
    key: Buffer.from(encoded, 'hex'),
    format: 'der',
    type: 'spki',
  });
}
export const publicHex = (key: ReturnType<typeof createPrivateKey>) =>
  createPublicKey(key).export({ format: 'der', type: 'spki' }).toString('hex');
export async function records(folder: string, pub: Publication) {
  const files = await readdir(join(folder, pub.id));
  assert.ok(files.length === 1 || files.length === 2);
  return Promise.all(
    files.map((_, i) => readFile(join(folder, pub.id, i + 1 + '.json'))),
  );
}
export async function publicationState(
  directory: string,
  publicKey: string,
  expected: string,
  revokedHead?: string,
) {
  const key = trustedKey(publicKey);
  const manifest = await readFile(
    join(directory, 'bundle', 'evidence-manifest.json'),
  );
  const signature = await readFile(
    join(directory, 'signed', 'manifest.ed25519'),
  );
  const entries = verifyDocument(manifest, signature, key);
  assert.equal(entries[0]!.evidenceHash, expected);
  const heads = [];
  for (const entry of entries) {
    const chain = await records(join(directory, 'signed'), entry);
    heads.push(
      verifyHistory(
        chain,
        entry,
        key,
        entry.purpose === 'revocation-control' ? revokedHead : undefined,
      ),
    );
  }
  return { entries, heads };
}
export async function writeSigned(directory: string, expected: string) {
  const proof = await verifyResearchBundle(join(directory, 'bundle'), expected);
  const key = await issuer();
  const pub = publicHex(key);
  const start = performance.now();
  const folder = join(directory, 'signed');
  await mkdir(folder, { mode: 0o700 });
  const bytes = canonicalJsonBytes(proof.manifest);
  const signature = sign(null, bytes, key);
  await writeFile(join(folder, 'manifest.ed25519'), signature, {
    flag: 'wx',
    mode: 0o600,
  });
  const entries = verifyDocument(bytes, signature, createPublicKey(key));
  for (const entry of entries) {
    const sub = join(folder, entry.id);
    await mkdir(sub, { mode: 0o700 });
    await writeFile(join(sub, '1.json'), signPublication(entry, null, key), {
      flag: 'wx',
      mode: 0o600,
    });
  }
  const elapsedMs = performance.now() - start;
  const { heads } = await publicationState(directory, pub, expected);
  return {
    publicKeySpki: pub,
    elapsedMs,
    heads,
    signatureBytes: signature.length,
  };
}
export async function revokeControl(
  directory: string,
  publicKey: string,
  expected: string,
) {
  const key = await issuer();
  assert.equal(publicHex(key), publicKey);
  const { entries, heads } = await publicationState(
    directory,
    publicKey,
    expected,
  );
  const control = entries[1]!;
  assert.equal(control.purpose, 'revocation-control');
  assert.ok(heads.every((x) => x.status === 'Active'));
  const folder = join(directory, 'signed', control.id);
  const prev = await readFile(join(folder, '1.json'));
  assert.equal(hashPayload(prev), heads[1]!.head);
  const next = signPublication(control, prev, key);
  await writeFile(join(folder, '2.json'), next, { mode: 0o600, flag: 'wx' });
  return verifyHistory([prev, next], control, createPublicKey(key));
}
