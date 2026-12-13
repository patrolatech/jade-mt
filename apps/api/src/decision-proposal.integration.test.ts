import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import {
  createDatabasePool,
  PostgisGeometryRepository,
  PostgisValidationRepository,
} from '@jade/database';
import {
  EnvironmentalSourceUnavailableError,
  TerraBrasilisSource,
  evaluateDecisionProposal,
  type EnvironmentalSource,
  type EnvironmentalSourceResult,
} from '@jade/environmental-oracle';
import type { EnvironmentalEvent, SourceReport } from '@jade/schemas';
import { buildApp } from './app.js';
import {
  archiveSourcePage,
  describeSourcePage,
} from './plugins/source-evidence.js';
import { processingVersion } from './plugins/processing-version.js';

// Controlled A/B/C/D cases with real PostGIS geometry and explicit decision
// rule injection. Synthetic fixtures declare occurrence semantics; real WFS
// dates are never reclassified. Production API remains DRAFT/INCONCLUSIVE.
const databaseName = `jade_api_decision_${randomBytes(6).toString('hex')}`;
const adminUrl =
  process.env.DATABASE_URL ?? 'postgresql://jade:jade_dev@127.0.0.1:5432/jade';
const testUrl = new URL(adminUrl);
testUrl.pathname = `/${databaseName}`;
const admin = createDatabasePool(adminUrl);
const pool = createDatabasePool(testUrl.href);
const apps: FastifyInstance[] = [];
let directory: string;
let created = false;

const polygon = {
  type: 'Polygon' as const,
  coordinates: [
    [
      [-55.6, -12],
      [-55.4, -12],
      [-55.4, -11.8],
      [-55.6, -11.8],
      [-55.6, -12],
    ],
  ],
};
const payload = {
  geometry: polygon,
  commodity: 'soy',
  cutoffDate: '2020-12-31',
};

function syntheticSource(
  events: EnvironmentalEvent[],
  coverage: SourceReport['coverage'],
): EnvironmentalSource {
  return sourceFromPage(
    Buffer.from(JSON.stringify({ synthetic: true, features: events })),
    coverage,
  );
}

function sourceFromPage(
  bodyBytes: Buffer,
  coverage: SourceReport['coverage'],
): EnvironmentalSource {
  const payloadHash = createHash('sha256').update(bodyBytes).digest('hex');
  const body = bodyBytes.toString('utf8');
  const fixture = JSON.parse(body) as {
    synthetic: boolean;
    features: EnvironmentalEvent[];
  };
  expect(fixture.synthetic).toBe(true);
  const events = fixture.features.map((item, index) => ({
    ...item,
    provenance: {
      layer: 'fixture',
      payloadHash,
      recordLocator: `/features/${index}`,
      normalizerVersion: 'test/2',
    },
  }));
  return {
    fetchEvents: async (input): Promise<EnvironmentalSourceResult> => {
      const page = {
        requestUrl: 'https://synthetic.test/fixture',
        method: 'GET' as const,
        retrievedAt: new Date().toISOString(),
        payloadHash,
        body,
        bodyBytes,
      };
      await archiveSourcePage(directory)(page);
      await input.onPage?.(page);
      const sources: SourceReport[] = [
        {
          provider: 'synthetic',
          dataset: 'fixture',
          layer: 'fixture',
          crs: 'EPSG:4326',
          cutoffDate: payload.cutoffDate,
          datasetVersion: 'controlled-test',
          adapter: { name: 'synthetic', version: 'test/2' },
          matchedEvents: events.length,
          pages: [
            {
              requestUrl: page.requestUrl,
              method: page.method,
              retrievedAt: page.retrievedAt,
              payloadHash: page.payloadHash,
              returned: events.length,
            },
          ],
          coverage,
        },
      ];
      return { events, sources };
    },
  };
}

function event(
  id: string,
  geometry: EnvironmentalEvent['geometry'],
  observedAt: string | null,
  temporalBasis: EnvironmentalEvent['temporalBasis'] = 'occurrence',
  temporalPrecision: EnvironmentalEvent['temporalPrecision'] = 'day',
): EnvironmentalEvent {
  return {
    id,
    provider: 'synthetic',
    dataset: 'fixture',
    geometry,
    observedAt,
    temporalPrecision,
    temporalBasis,
  };
}

const sufficientCoverage: SourceReport['coverage'] = {
  status: 'sufficient',
  reason: 'Synthetic complete controlled universe',
};

beforeAll(async () => {
  await admin.query(`CREATE DATABASE ${databaseName}`);
  created = true;
  directory = await mkdtemp(join(tmpdir(), 'jade-api-decision-'));
  const migrations = new URL(
    '../../../packages/database/migrations/',
    import.meta.url,
  );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const file of (await readdir(migrations))
      .filter((name) => name.endsWith('.sql'))
      .sort()) {
      await client.query(await readFile(new URL(file, migrations), 'utf8'));
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}, 30_000);

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  vi.restoreAllMocks();
});
afterAll(async () => {
  await pool.end();
  if (created) await admin.query(`DROP DATABASE ${databaseName}`);
  await admin.end();
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function application(
  source: EnvironmentalSource,
  mode: 'proposal' | 'draft' = 'proposal',
) {
  const app = await buildApp({
    config: {
      databaseUrl: testUrl.href,
      host: '127.0.0.1',
      port: 3000,
      logLevel: 'silent',
    },
    validationDependencies: {
      source,
      geometryRepository: new PostgisGeometryRepository(pool),
      ...(mode === 'proposal'
        ? { decisionRule: evaluateDecisionProposal }
        : {}),
    },
    validationPersistence: {
      repository: new PostgisValidationRepository(
        pool,
        await processingVersion(),
      ),
      describePage: describeSourcePage(directory),
    },
  });
  apps.push(app);
  return app;
}

async function submit(app: FastifyInstance, input = payload) {
  return app.inject({ method: 'POST', url: '/validations', payload: input });
}

it('A — no positive intersection with sufficient coverage → PASS', async () => {
  const disjoint: EnvironmentalEvent['geometry'] = {
    type: 'Polygon',
    coordinates: [
      [
        [-54, -11],
        [-53.8, -11],
        [-53.8, -10.8],
        [-54, -10.8],
        [-54, -11],
      ],
    ],
  };
  const app = await application(
    syntheticSource(
      [event('disjoint-1', disjoint, '2021-01-01')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  const result = response.json();
  expect(result.status).toBe('PASS');
  expect(result.eventAnalyses[0].analysis.intersectionAreaM2).toBe(0);
});

it('C07 — shared edge with an undated event is measured zero in the proposal', async () => {
  const adjacent = {
    type: 'Polygon' as const,
    coordinates: [
      [
        [-55.4, -12],
        [-55.2, -12],
        [-55.2, -11.8],
        [-55.4, -11.8],
        [-55.4, -12],
      ],
    ],
  };
  const app = await application(
    syntheticSource(
      [event('edge', adjacent, null, 'unknown', 'unknown')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  expect(response.json()).toMatchObject({
    status: 'PASS',
    eventAnalyses: [
      {
        eventId: 'edge',
        analysis: { intersectionAreaM2: 0, intersectionExists: false },
      },
    ],
  });
});

it('C06 — a self-intersection prevents a decision and has no measurement', async () => {
  const invalid = {
    type: 'Polygon' as const,
    coordinates: [
      [
        [-55.6, -12],
        [-55.4, -11.8],
        [-55.4, -12],
        [-55.6, -11.8],
        [-55.6, -12],
      ],
    ],
  };
  const app = await application(
    syntheticSource(
      [event('invalid', invalid, '2021-01-01')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  expect(response.json()).toMatchObject({
    status: 'INCONCLUSIVE',
    eventAnalyses: [],
    issues: [{ eventId: 'invalid', code: 'INVALID_EVENT_GEOMETRY' }],
  });
});

it('B — positive intersection with occurrence before cutoff → PASS', async () => {
  const app = await application(
    syntheticSource(
      [event('overlap-before', polygon, '2020-01-01')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  const result = response.json();
  expect(result.status).toBe('PASS');
  expect(result.eventAnalyses[0].analysis.intersectionAreaM2).toBeGreaterThan(
    0,
  );
});

it('C — positive intersection with occurrence after cutoff → FAIL', async () => {
  const app = await application(
    syntheticSource(
      [event('overlap-after', polygon, '2021-06-15')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  const result = response.json();
  expect(result.status).toBe('FAIL');
  expect(result.eventAnalyses[0].analysis.intersectionAreaM2).toBeGreaterThan(
    0,
  );
});

it('D1 — unknown coverage → INCONCLUSIVE', async () => {
  const app = await application(
    syntheticSource([event('overlap-before', polygon, '2020-01-01')], {
      status: 'unknown',
      reason: 'Coverage not established',
    }),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  const result = response.json();
  expect(result.status).toBe('INCONCLUSIVE');
  expect(
    result.issues?.some(
      (i: { code: string }) => i.code === 'INSUFFICIENT_COVERAGE',
    ),
  ).toBe(true);
});

it('D2 — uncertain temporal basis (observation, unknown precision) → INCONCLUSIVE', async () => {
  const app = await application(
    syntheticSource(
      [event('overlap-uncertain', polygon, null, 'unknown', 'unknown')],
      sufficientCoverage,
    ),
  );
  const response = await submit(app);
  expect(response.statusCode, response.body).toBe(200);
  const result = response.json();
  expect(result.status).toBe('INCONCLUSIVE');
});

it('D3 — source failure → 503, no partial environmental decision', async () => {
  const failingSource: EnvironmentalSource = {
    fetchEvents: vi
      .fn()
      .mockRejectedValue(new EnvironmentalSourceUnavailableError()),
  };
  const app = await application(failingSource);
  const response = await submit(app);
  expect(response.statusCode).toBe(503);
  const error = response.json();
  expect(error.code).toBe('SOURCE_UNAVAILABLE');
  expect(error.validationId).toBeDefined();
});

it.each([
  ['later image', '2021-01-01', 'observation', 'day'],
  ['earlier reporting year', '2019', 'prodes-year', 'year'],
] as const)(
  'D2 — %s stays uncertain alongside a known later occurrence',
  async (_name, date, basis, precision) => {
    const app = await application(
      syntheticSource(
        [
          event('confirmed', polygon, '2021-01-01'),
          event('ambiguous', polygon, date, basis, precision),
        ],
        sufficientCoverage,
      ),
    );
    const response = await submit(app);
    expect(response.statusCode, response.body).toBe(200);
    const result = response.json();
    expect(result.status).toBe('INCONCLUSIVE');
    expect(result.eventAnalyses).toHaveLength(2);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: 'UNCERTAIN_EVENT_DATE',
        eventId: 'ambiguous',
      }),
    );
  },
);

const root = new URL('../../../', import.meta.url);
const pilot = new URL('packages/environmental-oracle/experiments/v1/', root);
const controls: {
  input: string;
  cases: {
    id: string;
    coverage: SourceReport['coverage']['status'] | null;
    http: number;
    proposal: string | null;
    areas: ('full' | 'zero' | 'missing')[];
    issues: string[];
    rationale: string;
  }[];
} = JSON.parse(await readFile(new URL('controls.json', pilot), 'utf8'));
const pilotInput = JSON.parse(
  await readFile(new URL(controls.input, root), 'utf8'),
);

it.each(controls.cases)('dataset v1 $id', async (control) => {
  expect(pilotInput).toEqual(payload);
  const bytes = await readFile(new URL(`controls/${control.id}.json`, pilot));
  const hash = createHash('sha256').update(bytes).digest('hex');
  const features: EnvironmentalEvent[] = JSON.parse(
    bytes.toString('utf8'),
  ).features;
  expect(features).toHaveLength(control.areas.length);
  for (const mode of ['draft', 'proposal'] as const) {
    const source = control.coverage
      ? sourceFromPage(bytes, {
          status: control.coverage,
          reason: control.rationale,
        })
      : new TerraBrasilisSource({
          onPage: archiveSourcePage(directory),
          fetch: async (url) =>
            new URL(String(url)).searchParams
              .get('typeName')
              ?.startsWith('deter-')
              ? new Response('', { status: 503 })
              : new Response(bytes),
        });
    const app = await application(source, mode);
    const response = await submit(app, pilotInput);
    expect(response.statusCode, response.body).toBe(control.http);
    const result = response.json();
    const saved = (
      await app.inject({
        method: 'GET',
        url: `/validations/${result.validationId}`,
      })
    ).json();
    expect(saved.evidence).toHaveLength(1);
    expect(saved.evidence[0].payloadHash).toBe(hash);
    expect(await readFile(join(directory, `${hash}.json`))).toEqual(bytes);
    if (control.http === 503) {
      expect(result.code).toBe('SOURCE_UNAVAILABLE');
      expect(saved).toMatchObject({ executionStatus: 'failed', result: null });
      continue;
    }
    expect(result.status).toBe(
      mode === 'draft' ? 'INCONCLUSIVE' : control.proposal,
    );
    expect(result.eventsFound).toBe(features.length);
    const codes = control.issues.slice();
    if (mode === 'draft') codes.push('METHODOLOGY_PENDING_APPROVAL');
    expect(
      (result.issues ?? []).map((issue: { code: string }) => issue.code).sort(),
    ).toEqual(codes.sort());
    expect(result.eventAnalyses).toHaveLength(
      control.areas.filter((x) => x !== 'missing').length,
    );
    expect(result).not.toHaveProperty('intersectionAreaM2');
    expect(result).not.toHaveProperty('intersectionPercentage');
    const { rows } = await pool.query(
      `SELECT v.record_locator, sr.external_id, p.payload_hash, f.intersection_area_m2, f.intersection_percentage
       FROM validation_runs r JOIN validation_findings f ON f.validation_run_id = r.id
       JOIN observation_versions v ON v.id = f.observation_version_id
       JOIN ingestion_pages p ON p.id = v.ingestion_page_id
       JOIN environmental_observations o ON o.id = v.observation_id
       JOIN source_records sr ON sr.id = o.source_record_id
       WHERE r.public_id = $1 ORDER BY v.record_locator`,
      [result.validationId],
    );
    expect(rows).toHaveLength(features.length);
    for (const [index, row] of rows.entries()) {
      expect(row).toMatchObject({
        record_locator: `/features/${index}`,
        external_id: features[index]!.id,
        payload_hash: hash,
      });
      const expected = control.areas[index];
      if (expected === 'full') {
        expect(row.intersection_area_m2).toBeGreaterThan(0);
        expect(row.intersection_percentage).toBeCloseTo(100, 6);
      } else {
        expect(row.intersection_area_m2).toBe(
          expected === 'missing' ? null : 0,
        );
        expect(row.intersection_percentage).toBe(
          expected === 'missing' ? null : 0,
        );
      }
    }
  }
});
