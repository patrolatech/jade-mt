import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../apps/api/src/app.js';
import {
  archiveSourcePage,
  describeSourcePage,
  defaultEvidenceDirectory,
} from '../apps/api/src/plugins/source-evidence.js';
import { processingVersion } from '../apps/api/src/plugins/processing-version.js';
import {
  createDatabasePool,
  PostgisGeometryRepository,
  PostgisValidationRepository,
} from '../packages/database/dist/index.js';
import { TerraBrasilisSource } from '../packages/environmental-oracle/dist/index.js';
import {
  hashPayload,
  writeEvidenceBundle,
} from '../packages/evidence/dist/index.js';
import type {
  StoredValidation,
  ValidationInput,
  ValidationResult,
} from '../packages/schemas/dist/index.js';

export async function replayDemo(bundleDirectory: string) {
  const fixtureDirectory = fileURLToPath(
    new URL('./fixtures/testnet-demo/', import.meta.url),
  );
  const fixtureFiles = ['request.json', 'prodes.json', 'deter.json'];
  const original = await Promise.all(
    fixtureFiles.map((name) => readFile(join(fixtureDirectory, name))),
  );
  const payload: ValidationInput = JSON.parse(original[0]!.toString('utf8'));
  const pool = createDatabasePool(
    process.env.DATABASE_URL ??
      'postgresql://jade:jade_dev@127.0.0.1:5432/jade',
  );
  const repository = new PostgisValidationRepository(
    pool,
    await processingVersion(),
  );
  const seen = new Set<string>();
  const source = new TerraBrasilisSource({
    endpoint: 'https://synthetic.invalid/wfs',
    datasets: ['PRODES', 'DETER'],
    onPage: archiveSourcePage(defaultEvidenceDirectory),
    fetch: async (input) => {
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://synthetic.invalid');
      assert.equal(url.searchParams.get('startIndex'), '0');
      const layer = url.searchParams.get('typeName');
      assert.ok(
        layer === 'prodes-legal-amz:yearly_deforestation' ||
          layer === 'deter-amz:deter_amz',
      );
      assert.ok(!seen.has(layer));
      seen.add(layer);
      const bytes = original[layer.startsWith('prodes') ? 1 : 2]!;
      return new Response(bytes, {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  const app = await buildApp({
    config: {
      databaseUrl: '',
      host: '127.0.0.1',
      port: 3000,
      logLevel: 'silent',
    },
    validationDependencies: {
      source,
      geometryRepository: new PostgisGeometryRepository(pool),
    },
    validationPersistence: {
      repository,
      describePage: describeSourcePage(defaultEvidenceDirectory),
    },
  });
  try {
    const response = await app.inject({
      method: 'POST',
      url: '/validations',
      payload,
    });
    assert.equal(response.statusCode, 200, response.body);
    const result = response.json<ValidationResult>();
    assert.equal(result.status, 'INCONCLUSIVE');
    assert.equal(result.eventsFound, 2);
    assert.equal(seen.size, 2);
    const retrieval = await app.inject({
      method: 'GET',
      url: `/validations/${result.validationId}`,
    });
    assert.equal(retrieval.statusCode, 200);
    const stored = retrieval.json<StoredValidation>();
    assert.deepEqual(stored.result, result);
    assert.deepEqual(stored.input, payload);
    assert.deepEqual(await repository.find(result.validationId), stored);
    const bundle = await writeEvidenceBundle(bundleDirectory, stored, (hash) =>
      readFile(join(defaultEvidenceDirectory, `${hash}.json`)),
    );
    for (const [index, name] of fixtureFiles.entries()) {
      assert.equal(
        hashPayload(await readFile(join(fixtureDirectory, name))),
        hashPayload(original[index]!),
      );
    }
    return bundle;
  } finally {
    await app.close();
    await pool.end();
  }
}
