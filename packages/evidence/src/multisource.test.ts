import { generateKeyPairSync, sign } from 'node:crypto';
import {
  mkdtemp,
  readFile,
  rm,
  writeFile,
  rename,
  symlink,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it, expect, afterEach } from 'vitest';
import {
  canonicalJsonBytes,
  hashPayload,
  writeResearchBundle,
  verifyResearchBundle,
  verifyDocument,
  verifyHistory,
  signPublication,
} from './index.js';
const folders: string[] = [];
afterEach(async () => {
  for (const path of folders.splice(0))
    await rm(path, { recursive: true, force: true });
});
async function fixture() {
  const d = await mkdtemp(join(tmpdir(), 'jade-multi-'));
  folders.push(d);
  const bundle = join(d, 'bundle'),
    completedAt = '2026-01-01T00:00:00Z';
  const caseData = {
    item: { id: 'H04' },
    vectors: {
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      },
    },
    summary: [
      {
        stage: 'C5',
        unit: 'INCONCLUSIVE',
        lot: null,
        candidate: 'unresolved',
        coverage: 'unknown',
        productionPeriod: null,
        conflicts: ['different observations'],
        questions: ['unknown date'],
      },
    ],
  };
  const artifacts = {
    'raw.bin': Buffer.from([0xef, 0xbb, 0xbf, 0x20, 0xff, 0x0a]),
    'case.json': JSON.stringify(caseData),
    'run.json': JSON.stringify({ completedAt }),
    'rules.md': 'draft',
    'lock.yaml': 'v1',
  };
  for (const [name, bytes] of Object.entries(artifacts))
    await writeFile(join(d, name), bytes);
  const proof = await writeResearchBundle(
    bundle,
    d,
    {
      study: 'synthetic',
      caseId: 'H04',
      completedAt,
      casePath: 'case.json',
      runPath: 'run.json',
      rules: 'rules.md',
      observations: ['change'],
      limitations: ['unverified'],
      sources: [{ name: 'synthetic', version: null, reference: 'raw.bin' }],
      revision: {
        base: '0'.repeat(40),
        dirty: true,
        lockfile: 'lock.yaml',
        runtime: 'test',
      },
    },
    Object.keys(artifacts),
  );
  return { bundle, proof };
}
it('checks the complete draft and reconstructs its canonical manifest', async () => {
  const { bundle, proof } = await fixture();
  const checked = await verifyResearchBundle(bundle, proof.evidenceHash);
  expect(checked.manifest).toEqual(proof.manifest);
  expect(checked.manifest.apiValidationId).toBeNull();
  expect(checked.manifest.referenceReview).toBe('pending');
  await expect(verifyResearchBundle(bundle, '')).rejects.toThrow();
});
it.each([
  'raw',
  'derived',
  'manifest',
  'missing',
  'method',
  'inventory',
  'extra',
  'symlink',
] as const)('rejects %s changes', async (kind) => {
  const { bundle, proof } = await fixture();
  const raw = join(bundle, 'workspace/raw.bin');
  if (kind === 'raw') await writeFile(raw, Buffer.alloc(6));
  if (kind === 'derived')
    await writeFile(join(bundle, 'workspace/case.json'), '{}');
  if (kind === 'manifest')
    await writeFile(join(bundle, 'evidence-manifest.json'), '{}');
  if (kind === 'missing') await rename(raw, join(bundle, '..', 'removed.bin'));
  if (kind === 'method')
    await writeFile(
      join(bundle, 'evidence-manifest.json'),
      canonicalJsonBytes({
        ...proof.manifest,
        methodology: { id: 'JADE-ENV', version: '0.1' },
      }),
    );
  if (kind === 'inventory')
    await writeFile(join(bundle, 'bundle-files.json'), '{}');
  if (kind === 'extra') await writeFile(join(bundle, 'unlisted.txt'), 'x');
  if (kind === 'symlink') await symlink(raw, join(bundle, 'link'));
  await expect(
    verifyResearchBundle(bundle, proof.evidenceHash),
  ).rejects.toThrow();
});
it('a consistent replacement fails under the original digest and document authority', async () => {
  const { bundle, proof } = await fixture();
  const issuer = generateKeyPairSync('ed25519');
  const path = join(bundle, 'evidence-manifest.json');
  const signed = sign(null, await readFile(path), issuer.privateKey);
  const changed = Buffer.alloc(6);
  const indexPath = join(bundle, 'bundle-files.json');
  const index = JSON.parse(await readFile(indexPath, 'utf8'));
  index['workspace/raw.bin'].sha256 = hashPayload(changed);
  const bytes = canonicalJsonBytes(index);
  const manifest = canonicalJsonBytes({
    ...proof.manifest,
    evidenceUri: 'urn:sha256:' + hashPayload(bytes),
  });
  const forged = hashPayload(manifest);
  await writeFile(join(bundle, 'workspace/raw.bin'), changed);
  await writeFile(indexPath, bytes);
  await writeFile(path, manifest);
  await writeFile(join(bundle, 'manifest.sha256'), forged + '\n');
  expect((await verifyResearchBundle(bundle, forged)).evidenceHash).toBe(
    forged,
  );
  await expect(
    verifyResearchBundle(bundle, proof.evidenceHash),
  ).rejects.toThrow('External commitment');
  expect(() => verifyDocument(manifest, signed, issuer.publicKey)).toThrow();
  expect(() =>
    verifyDocument(
      manifest,
      sign(null, manifest, generateKeyPairSync('ed25519').privateKey),
      issuer.publicKey,
    ),
  ).toThrow();
});
it('distinguishes a valid old signature from current revocation', async () => {
  const { bundle } = await fixture();
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const bytes = await readFile(join(bundle, 'evidence-manifest.json'));
  const [primary, control] = verifyDocument(
    bytes,
    sign(null, bytes, privateKey),
    publicKey,
  );
  const active = signPublication(control!, null, privateKey);
  const revoked = signPublication(control!, active, privateKey);
  const head = verifyHistory([active, revoked], control!, publicKey);
  expect(head.status).toBe('Revoked');
  expect(verifyHistory([active], control!, publicKey).status).toBe('Active');
  expect(() => verifyHistory([active], control!, publicKey, head.head)).toThrow(
    'stale',
  );
  expect(() => verifyHistory([revoked, active], control!, publicKey)).toThrow();
  expect(() => verifyHistory([active, revoked], primary!, publicKey)).toThrow();
});
