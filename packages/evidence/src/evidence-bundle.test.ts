import { afterEach, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { StoredValidation } from '@jade/schemas';
import {
  writeEvidenceBundle,
  verifyEvidenceBundle,
} from './evidence-bundle.js';
import { hashPayload } from './hash-payload.js';
import { canonicalJsonBytes, parseCanonicalJson } from './json-bytes.js';
import { jcsEvidenceCanonicalizer } from './jcs-canonicalizer.js';

const directories: string[] = [];
afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((p) => rm(p, { recursive: true, force: true })),
  );
});
const pages = [
  Buffer.from('\ufeff{"page":1}\n'),
  Buffer.from('{ "page": 2 }\n'),
];
function stored(): StoredValidation {
  const receipts = pages.map((bytes, index) => ({
    payloadHash: hashPayload(bytes),
    storageKey: `${hashPayload(bytes)}.json`,
    byteLength: bytes.byteLength,
    requestUrl: `https://synthetic.invalid/page/${index}`,
    method: 'GET' as const,
    retrievedAt: '2026-01-01T00:00:00.000Z',
  }));
  return {
    validationId: '1f9ff5ae-6ccd-4ee2-8ecd-b0c1af1e2bb3',
    executionStatus: 'completed',
    input: {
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
      commodity: 'soy',
      cutoffDate: '2020-12-31',
    },
    result: {
      validationId: '1f9ff5ae-6ccd-4ee2-8ecd-b0c1af1e2bb3',
      methodology: { id: 'JADE-ENV', version: '0.1' },
      methodologyStatus: 'draft',
      status: 'INCONCLUSIVE',
      eventsFound: 0,
      eventAnalyses: [],
      sources: [
        {
          provider: 'synthetic',
          dataset: 'fixture',
          layer: 'fixture',
          crs: 'EPSG:4326',
          cutoffDate: '2020-12-31',
          datasetVersion: null,
          coverage: { status: 'unknown', reason: 'Synthetic' },
          matchedEvents: 0,
          pages: receipts.map(({ storageKey: _s, byteLength: _b, ...page }) => {
            void _s;
            void _b;
            return { ...page, returned: 0 };
          }),
        },
      ],
    },
    error: null,
    evidence: receipts,
    processingVersion: 'test',
    runtimeVersions: { node: 'test' },
    createdAt: '2026-01-01T00:00:00.000Z',
    finishedAt: '2026-01-01T00:00:01.000Z',
  };
}
async function bundle(value = stored()) {
  const parent = await mkdtemp(join(tmpdir(), 'jade-bundle-'));
  directories.push(parent);
  const path = join(parent, 'bundle');
  const proof = await writeEvidenceBundle(path, value, async (hash) =>
    pages.find((p) => hashPayload(p) === hash)!,
  );
  return { path, proof };
}

it('creates identical bytes for equivalent persisted inputs with reordered object keys', async () => {
  const first = await bundle();
  const second = await bundle(
    JSON.parse(
      JSON.stringify(stored(), (_key, v) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? Object.fromEntries(Object.entries(v).reverse())
          : v,
      ),
    ),
  );
  expect(first.proof.evidenceHash).toBe(second.proof.evidenceHash);
  for (const name of (await readdir(first.path)).filter((n) => n !== 'sources'))
    expect(await readFile(join(first.path, name))).toEqual(
      await readFile(join(second.path, name)),
    );
  await expect(
    verifyEvidenceBundle(first.path, first.proof.evidenceHash),
  ).resolves.toMatchObject({ artifactsVerified: 6 });
});

it.each([
  'geometry.json',
  'validation.json',
  'validation-result.json',
  'receipts.json',
  'bundle-files.json',
  'evidence-manifest.json',
  'manifest.sha256',
  `sources/${hashPayload(pages[0]!)}.json`,
  `sources/${hashPayload(pages[1]!)}.json`,
])('rejects single-byte tampering in %s', async (name) => {
  const { path, proof } = await bundle();
  const file = join(path, name);
  const bytes = await readFile(file);
  bytes[Math.floor(bytes.length / 2)]! ^= 1;
  await writeFile(file, bytes);
  await expect(
    verifyEvidenceBundle(path, proof.evidenceHash),
  ).rejects.toThrow();
});

it('requires the external commitment when all local commitment files are replaced', async () => {
  const first = await bundle();
  const modified = stored();
  modified.input.commodity = 'coffee';
  const replacement = await bundle(modified);
  await expect(
    verifyEvidenceBundle(replacement.path, first.proof.evidenceHash),
  ).rejects.toThrow('External commitment mismatch');
});

it('rejects missing, duplicated or foreign receipts and incorrect original bytes', async () => {
  const value = stored();
  value.evidence.pop();
  await expect(bundle(value)).rejects.toThrow();
  const duplicate = stored();
  duplicate.evidence[1] = duplicate.evidence[0]!;
  await expect(bundle(duplicate)).rejects.toThrow();
  const wrong = stored();
  wrong.evidence[0]!.byteLength += 1;
  await expect(bundle(wrong)).rejects.toThrow('Source byte length mismatch');
});

it('preserves Unicode without normalization, including astral characters and UTF-16 key order', () => {
  expect(canonicalJsonBytes({ text: 'é' })).not.toEqual(
    canonicalJsonBytes({ text: 'e\u0301' }),
  );
  expect(canonicalJsonBytes({ '\ue000': 2, '😀': 1 }).toString()).toBe(
    '{"😀":1,"":2}',
  );
  expect(() => canonicalJsonBytes({ text: '\ud800' })).toThrow('surrogate');
  expect(() => canonicalJsonBytes({ '\udfff': 1 })).toThrow('surrogate');
});

it('uses ECMAScript number serialization at boundaries without rounding measurements', () => {
  expect(
    canonicalJsonBytes([
      Number.MIN_VALUE,
      Number.MAX_VALUE,
      -0,
      1e-7,
      1e-6,
      1e21,
      Number.MAX_SAFE_INTEGER,
      9007199254740992,
    ]).toString(),
  ).toBe(
    '[5e-324,1.7976931348623157e+308,0,1e-7,0.000001,1e+21,9007199254740991,9007199254740992]',
  );
  expect(JSON.parse('9007199254740993')).toBe(9007199254740992);
  expect(() => parseCanonicalJson(Buffer.from('9007199254740993'))).toThrow();
  for (const n of [NaN, Infinity, -Infinity])
    expect(() => canonicalJsonBytes({ n })).toThrow('Non-finite');
  expect(() => canonicalJsonBytes({ n: 1n })).toThrow('Unsupported');
});

it('distinguishes omitted and null optional fields and rejects unsupported serialization', async () => {
  const { path } = await bundle();
  const manifest = JSON.parse(
    await readFile(join(path, 'evidence-manifest.json'), 'utf8'),
  );
  delete manifest.evidenceUri;
  expect(jcsEvidenceCanonicalizer(manifest)).not.toEqual(
    jcsEvidenceCanonicalizer({ ...manifest, evidenceUri: null }),
  );
  delete manifest.implementationVersion;
  expect(jcsEvidenceCanonicalizer(manifest)).not.toEqual(
    jcsEvidenceCanonicalizer({ ...manifest, implementationVersion: null }),
  );
  expect(() => canonicalJsonBytes({ missing: undefined })).toThrow(
    'Unsupported',
  );
  expect(() => canonicalJsonBytes(new Array(2))).toThrow('Unsupported');
  expect(() => parseCanonicalJson(Buffer.from('{"a":1,"a":2}'))).toThrow();
});
