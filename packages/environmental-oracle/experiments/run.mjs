// Offline pilot. Only versioned synthetic cases reach the injected rule.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';

const root = resolve(import.meta.dirname, '../../..');
const version = join(import.meta.dirname, 'v1');
const research = join(root, '.data/research');
const mode = process.argv[2] ?? 'verify';
assert.ok(
  ['check', 'verify', 'controls', 'replay', 'all'].includes(mode),
  'Use check, verify, controls, replay or all',
);
const archive = resolve(process.argv[3] ?? join(research, 'dataset-env-v1'));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const parse = (bytes) => JSON.parse(bytes.toString('utf8'));
function checked(path, digest) {
  const bytes = readFileSync(path);
  assert.equal(
    sha(bytes),
    digest,
    'SHA-256 mismatch: ' + path.split('/').at(-1),
  );
  return bytes;
}

const manifest = readFileSync(join(version, 'SHA256SUMS'));
for (const line of manifest.toString('utf8').trim().split('\n')) {
  const [digest, relative] = line.split('  ');
  assert.match(digest, /^[a-f0-9]{64}$/);
  checked(join(root, relative), digest);
}
const catalog = parse(readFileSync(join(version, 'catalog.json')));
const controls = parse(readFileSync(join(version, catalog.controls)));
const profile = catalog.profiles['inpe-wfs'];
const ids = [...controls.cases, ...catalog.captures, ...catalog.historical].map(
  (c) => c.id,
);
assert.equal(new Set(ids).size, ids.length);
assert.equal(catalog.scope.approval, null);
assert.deepEqual(catalog.evaluation, []);
assert.deepEqual(catalog.independentlyLabelled, []);
for (const c of controls.cases) {
  const page = parse(checked(join(version, c.page), c.payloadHash));
  assert.equal(page.synthetic, true);
  assert.equal(page.features.length, c.areas.length);
  assert.equal(c.page, `controls/${c.id}.json`);
}

function verifyTerritory() {
  const files = new Map();
  for (const [name, hash] of Object.entries(catalog.profileChecksums)) {
    files.set(name, checked(join(archive, 'profiles', name), hash));
  }
  const queries = ['boundary-requests.json', 'boundary-north.json'].flatMap(
    (name) => parse(files.get(name)),
  );
  for (const item of catalog.captures) {
    const input = parse(readFileSync(join(root, item.input)));
    const ring = input.geometry.coordinates[0]
      .map((p) => p.join(' '))
      .join(',');
    for (const layer of profile.boundaryLayers) {
      const matches = queries.filter(
        (q) =>
          q.id === item.territoryId && 'prodes-amazon-nb:' + q.layer === layer,
      );
      assert.equal(matches.length, 1);
      const q = matches[0];
      const url = new URL(q.requestUrl);
      assert.equal(url.origin + url.pathname, profile.boundaryEndpoint);
      assert.equal(url.searchParams.get('typeName'), layer);
      assert.equal(
        url.searchParams.get('CQL_FILTER'),
        `CONTAINS(geom,SRID=4326;POLYGON((${ring})))`,
      );
      assert.equal(q.httpStatus, 200);
      const body = files.get(q.payloadHash + '.json');
      assert.equal(sha(body), q.payloadHash);
      const fc = parse(body);
      assert.equal(fc.numberMatched, 1);
      assert.equal(fc.features.length, 1);
      if (q.layer === 'states_amazon_biome')
        assert.equal(fc.features[0].properties.sigla, 'MT');
    }
  }
}

// Check the exact bytes of every artifact before interpreting it. Copies for
// replay are written from these buffers, never from a second upstream request.
function verifyCapture(item) {
  assert.equal(item.capture, 'inventory/' + item.id);
  assert.equal(item.split, 'development');
  assert.equal(item.independentEnvironmentalReference, null);
  const dir = join(archive, item.capture);
  const files = new Map();
  for (const [name, digest] of Object.entries(item.files)) {
    files.set(name, checked(join(dir, name), digest));
  }
  const input = parse(files.get('request.json'));
  assert.deepEqual(input, parse(readFileSync(join(root, item.input))));
  assert.equal(input.cutoffDate, catalog.scope.cutoffDate);
  assert.equal(input.commodity, catalog.scope.commodity);
  const metadata = parse(files.get('metadata.json'));
  assert.equal(metadata.mode, 'live');
  assert.equal(metadata.processingVersion, item.processingVersion);
  assert.equal(metadata.executedAt, item.timestamp);
  const failed = item.expectedTechnical.http === 503;
  const result = failed ? null : parse(files.get('result.json'));
  if (failed) {
    const failure = parse(files.get('failure.json'));
    assert.equal(failure.httpStatus, 503);
    assert.ok(failure.message.includes(item.expectedTechnical.code));
    assert.ok(!files.has('result.json'));
  } else {
    assert.equal(result.status, 'INCONCLUSIVE');
    assert.equal(result.methodologyStatus, 'draft');
    assert.deepEqual(
      result.sources.map((s) => s.dataset),
      ['PRODES', 'DETER'],
    );
    assert.ok(
      result.sources.every(
        (s) => s.coverage.status === 'unknown' && s.datasetVersion === null,
      ),
    );
  }
  assert.deepEqual(item.pages.map((p) => p.dataset).sort(), [
    'DETER',
    'PRODES',
  ]);
  const featureIds = new Set();
  for (const page of item.pages) {
    const name = page.payloadHash + '.json';
    const body = checked(join(dir, name), page.payloadHash);
    files.set(name, body);
    assert.equal(body.length, page.bytes);
    const receiptName = page.receiptHash + '.receipt.json';
    const rb = checked(join(dir, receiptName), page.receiptHash);
    files.set(receiptName, rb);
    const receipt = parse(rb);
    assert.equal(receipt.payloadHash, page.payloadHash);
    assert.equal(receipt.retrievedAt, page.retrievedAt);
    const url = new URL(receipt.requestUrl);
    const layer = profile.layers[page.dataset];
    assert.equal(url.origin + url.pathname, layer.endpoint);
    assert.equal(url.searchParams.get('typeName'), layer.layer);
    assert.equal(url.searchParams.get('version'), profile.version);
    assert.equal(url.searchParams.get('srsName'), profile.crs);
    const ring = input.geometry.coordinates[0]
      .map((p) => p.join(' '))
      .join(',');
    assert.equal(
      url.searchParams.get('CQL_FILTER'),
      `INTERSECTS(geom,SRID=4326;POLYGON((${ring})))`,
    );
    const fc = parse(body);
    assert.equal(fc.numberReturned, fc.features.length);
    assert.equal(fc.numberMatched, fc.features.length);
    if (failed) {
      assert.equal(fc.crs, null);
      assert.equal(fc.features.length, 0);
    } else {
      const source = result.sources.find((s) => s.dataset === page.dataset);
      assert.equal(source.layer, layer.layer);
      assert.deepEqual(source.pages, [
        { ...receipt, returned: fc.numberReturned },
      ]);
      assert.equal(source.matchedEvents, fc.numberReturned);
      for (const f of fc.features) {
        assert.ok(!featureIds.has(f.id));
        featureIds.add(f.id);
      }
    }
  }
  if (result) {
    const invalid = result.issues.filter(
      (i) => i.code === 'INVALID_EVENT_GEOMETRY',
    );
    const found = [...result.eventAnalyses, ...invalid].map((e) => e.eventId);
    assert.equal(found.length, featureIds.size);
    assert.deepEqual(new Set(found), featureIds);
    assert.equal(result.eventsFound, featureIds.size);
    assert.deepEqual(
      {
        features: featureIds.size,
        measured: result.eventAnalyses.length,
        positive: result.eventAnalyses.filter(
          (x) => x.analysis.intersectionAreaM2 > 0,
        ).length,
        invalid: invalid.length,
        uncertain: result.issues.filter(
          (i) => i.code === 'UNCERTAIN_EVENT_DATE',
        ).length,
      },
      item.observedForReplay,
    );
  }
  return files;
}

const useReal = ['verify', 'replay', 'all'].includes(mode);
const sources = new Map();
if (useReal) {
  verifyTerritory();
  for (const item of catalog.captures)
    sources.set(item.id, verifyCapture(item));
}
log(
  'Verified',
  controls.cases.length,
  'synthetic cases and',
  sources.size,
  'archived runs.',
);
if (mode === 'check' || mode === 'verify') process.exit(0);

assert.ok(
  process.env.DATABASE_URL,
  'Set DATABASE_URL to a disposable local PostGIS database',
);
const host = new URL(process.env.DATABASE_URL).hostname;
assert.ok(
  ['localhost', '127.0.0.1', '[::1]'].includes(host),
  'Use local PostGIS',
);
process.umask(0o077);
mkdirSync(research, { recursive: true });
const output = mkdtempSync(join(research, 'pilot-v1-'));
const summary = {
  version: catalog.version,
  checksums: sha(manifest),
  node: process.version,
  startedAt: new Date().toISOString(),
  mode,
  controls: [],
  replays: [],
  complete: false,
};
const record = () =>
  writeFileSync(
    join(output, 'summary.json'),
    JSON.stringify(summary, null, 2) + '\n',
  );
log('Local report:', output);
record();
const execute = (args) =>
  execFileSync(process.execPath, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
if (mode === 'controls' || mode === 'all') {
  const report = join(output, 'vitest.json');
  execute([
    'node_modules/vitest/vitest.mjs',
    'run',
    '--config',
    'vitest.integration.config.ts',
    'apps/api/src/decision-proposal.integration.test.ts',
    '-t',
    'dataset v1 ',
    '--reporter=json',
    '--outputFile=' + report,
  ]);
  const tests = parse(readFileSync(report)).testResults.flatMap(
    (t) => t.assertionResults,
  );
  for (const c of controls.cases) {
    const test = tests.find((t) => t.title === 'dataset v1 ' + c.id);
    assert.equal(test?.status, 'passed', c.id);
    summary.controls.push({
      id: c.id,
      status: test.status,
      durationMs: test.duration,
    });
  }
  record();
}
if (useReal) {
  for (const item of catalog.captures) {
    for (let i = 1; i <= 3; i++) {
      const dir = join(output, item.id + '-' + i);
      mkdirSync(dir);
      for (const [name, bytes] of sources.get(item.id))
        writeFileSync(join(dir, name), bytes, { flag: 'wx' });
      const args = [
        '--import',
        'tsx',
        'scripts/replay-environmental-api.ts',
        dir,
      ];
      if (item.expectedTechnical.http === 503) args.push('--empty-crs-failure');
      const replay = JSON.parse(execute(args));
      assert.equal(replay.outcome, 'ok');
      assert.equal(replay.httpStatus, item.expectedTechnical.http);
      const meta = parse(readFileSync(join(dir, 'metadata.json')));
      summary.replays.push({
        id: item.id,
        repetition: i,
        http: replay.httpStatus,
        outcome: replay.outcome,
        processingVersion: meta.processingVersion,
        totalMs: replay.metrics.totalMs,
      });
      record();
    }
  }
}
summary.complete = true;
record();
log(
  'Control cases passed:',
  summary.controls.length,
  'Replays matched:',
  summary.replays.length,
);
