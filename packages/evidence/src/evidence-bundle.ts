import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import {
  EvidenceManifestV01Schema,
  GeometrySchema,
  StoredValidationSchema,
  isPolygonGeometry,
  countPositions,
  MAX_INPUT_POSITIONS,
  type EvidenceManifestV01,
  type StoredValidation,
  type ArchivedSourcePage,
} from '@jade/schemas';
import { hashEvidence } from './hash-evidence.js';
import { hashGeometry } from './hash-geometry.js';
import { hashPayload } from './hash-payload.js';
import { jcsEvidenceCanonicalizer } from './jcs-canonicalizer.js';
import { canonicalJsonBytes, parseCanonicalJson } from './json-bytes.js';

const ajv = new Ajv({ strict: false, allErrors: true });
addFormats.default(ajv);
ajv.addSchema(GeometrySchema);
const validStored = ajv.compile<StoredValidation>(StoredValidationSchema);
const validManifest = ajv.compile<EvidenceManifestV01>(
  EvidenceManifestV01Schema,
);

function assertStored(value: unknown): asserts value is StoredValidation {
  assert.ok(validStored(value), 'Invalid persisted validation schema');
  assert.equal(value.executionStatus, 'completed');
  assert.equal(value.error, null);
  assert.ok(value.result);
  assert.equal(value.validationId, value.result.validationId);
  assert.equal(value.result.status, 'INCONCLUSIVE');
  assert.equal(value.result.methodologyStatus, 'draft');
  assert.ok(isPolygonGeometry(value.input.geometry));
  assert.ok(countPositions(value.input.geometry) <= MAX_INPUT_POSITIONS);
  assert.ok(Number.isSafeInteger(value.result.eventsFound));
  const pages = value.result.sources.flatMap((s) => s.pages);
  assert.ok(pages.length > 0, 'No source receipts');
  assert.equal(pages.length, value.evidence.length);
  for (const page of pages) {
    const receipts: ArchivedSourcePage[] = value.evidence.filter(
      (r) =>
        r.payloadHash === page.payloadHash &&
        r.requestUrl === page.requestUrl &&
        r.method === page.method &&
        r.requestBody === page.requestBody &&
        r.retrievedAt === page.retrievedAt,
    );
    assert.equal(receipts.length, 1, 'Missing or ambiguous source receipt');
  }
}

function manifestFor(
  stored: StoredValidation,
  inventoryHash: string,
): EvidenceManifestV01 {
  assertStored(stored);
  const result = stored.result!;
  const manifest: EvidenceManifestV01 = {
    schema: 'jade-evidence/0.1',
    validationId: stored.validationId,
    methodology: result.methodology,
    input: {
      geometryHash: hashGeometry(stored.input.geometry),
      commodity: stored.input.commodity,
      cutoffDate: stored.input.cutoffDate,
    },
    sources: result.sources.flatMap((source) =>
      source.pages.map((page) => ({
        provider: source.provider,
        dataset: source.dataset,
        datasetVersion: source.datasetVersion,
        layer: source.layer,
        retrievedAt: page.retrievedAt,
        payloadHash: page.payloadHash,
      })),
    ),
    analysis: {
      intersectionAreaM2: null,
      intersectionPercentage: null,
      eventsFound: result.eventsFound,
    },
    result: result.status,
    evidenceUri: `urn:sha256:${inventoryHash}`,
    implementationVersion: stored.processingVersion,
  };
  assert.ok(validManifest(manifest), 'Invalid evidence manifest schema');
  return manifest;
}

function metadataFiles(stored: StoredValidation): Record<string, Buffer> {
  return {
    'geometry.json': canonicalJsonBytes(stored.input.geometry),
    'validation.json': canonicalJsonBytes(stored),
    'validation-result.json': canonicalJsonBytes(stored.result),
    'receipts.json': canonicalJsonBytes(stored.evidence),
  };
}

export async function writeEvidenceBundle(
  directory: string,
  stored: StoredValidation,
  readPage: (hash: string) => Promise<Uint8Array>,
) {
  assertStored(stored);
  const files = metadataFiles(stored);
  for (const receipt of stored.evidence) {
    const bytes = await readPage(receipt.payloadHash);
    assert.equal(
      hashPayload(bytes),
      receipt.payloadHash,
      'Source payload hash mismatch',
    );
    assert.equal(
      bytes.byteLength,
      receipt.byteLength,
      'Source byte length mismatch',
    );
    files[`sources/${receipt.payloadHash}.json`] = Buffer.from(bytes);
  }
  const inventory = Object.fromEntries(
    Object.entries(files).map(([name, bytes]) => [name, hashPayload(bytes)]),
  );
  const inventoryBytes = canonicalJsonBytes(inventory);
  const manifest = manifestFor(stored, hashPayload(inventoryBytes));
  const manifestHash = hashEvidence(manifest, jcsEvidenceCanonicalizer);
  // Exclusive directory creation prevents overwriting a previous capture/bundle.
  await mkdir(directory);
  await mkdir(join(directory, 'sources'));
  for (const [name, bytes] of Object.entries(files))
    await writeFile(join(directory, name), bytes, { flag: 'wx' });
  await writeFile(join(directory, 'bundle-files.json'), inventoryBytes, {
    flag: 'wx',
  });
  await writeFile(
    join(directory, 'evidence-manifest.json'),
    jcsEvidenceCanonicalizer(manifest),
    { flag: 'wx' },
  );
  await writeFile(join(directory, 'manifest.sha256'), `${manifestHash}\n`, {
    flag: 'wx',
  });
  return verifyEvidenceBundle(directory, manifestHash);
}

export async function verifyEvidenceBundle(
  directory: string,
  expectedDigest?: string,
) {
  const manifest = parseCanonicalJson(
    await readFile(join(directory, 'evidence-manifest.json')),
  );
  assert.ok(validManifest(manifest), 'Invalid evidence manifest schema');
  const manifestHash = hashEvidence(manifest, jcsEvidenceCanonicalizer);
  assert.equal(
    await readFile(join(directory, 'manifest.sha256'), 'utf8'),
    `${manifestHash}\n`,
    'Manifest commitment mismatch',
  );
  if (expectedDigest !== undefined)
    assert.equal(manifestHash, expectedDigest, 'External commitment mismatch');
  const inventoryBytes = await readFile(join(directory, 'bundle-files.json'));
  assert.equal(
    manifest.evidenceUri,
    `urn:sha256:${hashPayload(inventoryBytes)}`,
    'Inventory commitment mismatch',
  );
  const inventory = parseCanonicalJson(inventoryBytes);
  assert.ok(
    inventory && typeof inventory === 'object' && !Array.isArray(inventory),
    'Invalid inventory',
  );
  const entries = Object.entries(inventory);
  for (const [name, digest] of entries) {
    assert.match(
      name,
      /^(geometry|validation|validation-result|receipts)\.json$|^sources\/[a-f0-9]{64}\.json$/,
    );
    assert.equal(typeof digest, 'string');
    assert.equal(
      hashPayload(await readFile(join(directory, name))),
      digest,
      `Artifact hash mismatch: ${name}`,
    );
  }
  const stored = parseCanonicalJson(
    await readFile(join(directory, 'validation.json')),
  );
  assertStored(stored);
  const files = metadataFiles(stored);
  for (const [name, bytes] of Object.entries(files))
    assert.ok(
      bytes.equals(await readFile(join(directory, name))),
      `Inconsistent ${name}`,
    );
  for (const receipt of stored.evidence) {
    const name = `sources/${receipt.payloadHash}.json`;
    const bytes = await readFile(join(directory, name));
    assert.equal(
      hashPayload(bytes),
      receipt.payloadHash,
      'Source receipt mismatch',
    );
    assert.equal(
      bytes.byteLength,
      receipt.byteLength,
      'Source byte length mismatch',
    );
    files[name] = bytes;
  }
  assert.deepEqual(
    entries.map(([name]) => name).sort(),
    Object.keys(files).sort(),
    'Inventory file set mismatch',
  );
  assert.deepEqual(
    manifest,
    manifestFor(stored, hashPayload(inventoryBytes)),
    'Manifest does not describe the saved execution',
  );
  return {
    validationId: stored.validationId,
    manifestHash,
    evidenceHash: manifestHash,
    geometryHash: manifest.input.geometryHash,
    artifactsVerified: entries.length,
    stored,
  };
}
