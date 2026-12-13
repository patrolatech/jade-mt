import { performance } from 'node:perf_hooks';
import console from 'node:console';
import process from 'node:process';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { hashPayload } from '../../../evidence/dist/index.js';
import {
  forestContext,
  qualifySignal,
  tracePoint,
} from '../../dist/validation/trajectory-evidence.js';
import { data, digest, pilot, used, save, readJson } from './archive.mjs';
import { openSpatial, inspectPilot } from './spatial.mjs';
import { measure, projected, cases } from './regions.mjs';
import { history, points } from './series.mjs';
import { scenes } from './sentinel.mjs';

const runs = join(data, 'runs');
mkdirSync(runs, { recursive: true });
const run = mkdtempSync(join(runs, 'study-'));
console.log('Output', run);

function jrc(item) {
  const prefix = join(data, 'jrc', item.parent);
  const meta = readJson(prefix + '.json');
  const bytes = readFileSync(prefix + '.bin');
  assert.equal(hashPayload(bytes), meta.sha256);
  assert.equal(bytes.length, meta.width * meta.height);
  assert.equal(meta.noData, null);
  const [lon, lat] = item.center;
  const col = Math.round((lon - meta.west) / meta.dx);
  const row = Math.round((lat - meta.north) / meta.dy);
  const pixels = [];
  for (let j = row - 60; j < row + 60; j++) {
    assert.ok(j >= 0 && j < meta.height && col >= 60 && col + 60 <= meta.width);
    pixels.push(
      ...bytes.subarray(j * meta.width + col - 60, j * meta.width + col + 60),
    );
  }
  const sample = ([x, y]) =>
    Math.floor((y - meta.north) / meta.dy) * meta.width +
    Math.floor((x - meta.west) / meta.dx);
  const center = sample(item.center);
  const grid = Uint8Array.from(pixels);
  const inside = pixels.filter(
    (v, i) =>
      i % 120 >= 54 &&
      i % 120 < 66 &&
      Math.floor(i / 120) >= 54 &&
      Math.floor(i / 120) < 66,
  );
  assert.equal(inside.length, 144);
  const pos =
    (Math.floor(center / meta.width) - row + 60) * 120 +
    ((center % meta.width) - col + 60);
  const component = forestContext(grid, 120, 120, pos);
  const crop = {
    west: meta.west + (col - 60) * meta.dx,
    north: meta.north + (row - 60) * meta.dy,
    size: 120,
    dx: meta.dx,
    dy: meta.dy,
  };
  return {
    meta,
    crop,
    grid: Array.from(grid),
    samples: points(item.center).map((p) => bytes[sample(p)]),
    component,
    forestPixels: inside.filter((v) => v === 1).length,
  };
}

function bundleReceipts(meta) {
  return meta.receipts.map((key) =>
    readJson(join(data, 'http', key + '.json')),
  );
}

function interpret(vectors, marco, forest, annual, images) {
  const alerts = vectors.features.filter((f) => f.area > 0);
  const hit = marco?.features.filter((f) => f.area > 0) ?? [];
  const issues = [...vectors.features, ...(marco?.features ?? [])]
    .filter((f) => f.issue)
    .map((f) => f.id);
  const signals = alerts.filter(
    (f) =>
      (f.kind === 'PRODES' && f.attr.sourceAttributes.reportingYear > 2020) ||
      (f.kind === 'DETER' &&
        f.attr.temporalBasis === 'observation' &&
        f.attr.observedAt > '2020-12-31'),
  );
  const sites = pointsFromHistory(annual, forest, signals, hit);
  const conflicts = new Set(sites.flatMap((s) => s.conflicts));
  if (forest && hit.some((g) => g.samples.some((i) => forest.samples[i] === 1)))
    conflicts.add('MARCO_FOREST_SIGNAL');
  if (
    marco &&
    signals.some((f) =>
      f.samples.some((i) => hit.some((g) => g.samples.includes(i))),
    )
  )
    conflicts.add('SIGNAL_ON_HISTORICAL_MASK');
  const questions = [
    'No independent forest, use or conversion-date reference',
    'Unknown coverage',
    'No productive origin or period',
  ];
  if (!marco) questions.push('Pre-cutoff suppression not investigated');
  if (!forest) questions.push('No 2020 forest layer');
  if (!annual) questions.push('No annual use observations');
  if (annual && sites.some((s) => s.missing.length))
    questions.push('Missing map observations');
  if (!images) questions.push('No dated scenes');
  if (images)
    questions.push(
      'July only; scene classes cannot distinguish forest, pasture or crop',
    );
  if (signals.some((f) => f.attr.observedAt > '2025-12-31'))
    questions.push('Signal after last annual map');
  if (issues.length) questions.push('Unmeasured invalid geometries');
  return {
    signals: signals.map((f) => f.id),
    historicalHits: hit.map((f) => f.id),
    issues,
    forestPixels: forest?.forestPixels ?? null,
    sites,
    sceneLabels: images?.map((x) => [x.datetime, x.scl.center]) ?? null,
    conflicts: [...conflicts],
    questions,
    ...qualifySignal(conflicts.size > 0, signals.length > 0),
    coverage: 'unknown',
    productionPeriod: null,
    unit: 'INCONCLUSIVE',
    lot: null,
  };
}

function pointsFromHistory(annual, forest, signals, hit) {
  if (!annual) return [];
  return annual.map(({ point, years }, i) => {
    const events = signals.filter((f) => f.samples.includes(i));
    const previous = hit.filter((f) => f.samples.includes(i));
    const trajectory = tracePoint(
      years,
      forest.samples[i],
      previous.length > 0,
    );
    const indexes = events.filter((f) => f.kind === 'PRODES').map((f) => f.id);
    const aligned =
      trajectory.shifts.some((t) => t.lastForestMap > 2020) &&
      forest.samples[i] === 1 &&
      indexes.length > 0;
    return {
      point,
      jrc: forest.samples[i],
      events: events.map((f) => f.id),
      marco: previous.map((f) => f.id),
      ...trajectory,
      aligned,
      reviewWithoutMask: aligned && previous.length === 0,
    };
  });
}

const stats = [];
const results = [];
const allReceipts = new Map();
const zip = join(data, 'marco.zip');
const zipBytes = statSync(zip).size;
assert.equal(
  await digest(zip),
  'f030ec1f98c1bd3a0a3fe77312ee38e60de1772035e557f7c180d4d25740de6e',
);
assert.equal(
  await digest(join(data, 'marco_biome_amazonia_v20261119.gpkg')),
  '16e5d3add0f577ce04f6ec2c856ec490c326bb71534f7da29fd3bfb63177fc67',
);
const db = await openSpatial();
try {
  const reassessed = await inspectPilot(db);
  assert.deepEqual(
    reassessed.windows,
    readJson(join(data, 'pilot-comparison.json')).windows,
  );
  const xy = readJson(join(data, 'utm21s.json'));
  for (const item of cases) {
    const { id, parent } = item;
    assert.deepEqual(await projected(db, item), xy[id]);
    const summary = [];
    let elapsed = 0,
      volume = 0;
    let vectors, marco, forest, annual, images;
    for (let stage = 1; stage <= 5; stage++) {
      used.clear();
      const t0 = performance.now();
      if (stage === 1) vectors = await measure(db, item, false);
      if (stage === 1 && item.seed)
        assert.ok(
          vectors.features.some(
            (f) => f.id === item.seed && f.samples?.includes(4),
          ),
          'Seed must contain its center',
        );
      if (stage === 2) marco = await measure(db, item, true);
      if (stage === 3) forest = jrc(item);
      if (stage === 4) {
        annual = [];
        for (const p of points(item.center)) annual.push(await history(p));
      }
      if (stage === 5) images = await scenes(item);
      const result = interpret(vectors, marco, forest, annual, images);
      const delta = performance.now() - t0;
      const records =
        stage === 3 ? bundleReceipts(forest.meta) : [...used.values()];
      for (const r of records)
        allReceipts.set(JSON.stringify([r.url, r.range]), r);
      const extra =
        stage === 1
          ? db.pages[parent].reduce(
              (n, p) =>
                n + statSync(join(pilot, parent, p.payloadHash + '.json')).size,
              0,
            )
          : stage === 2
            ? zipBytes
            : records.reduce((n, p) => n + p.size, 0);
      volume += extra;
      elapsed += delta;
      const label = 'C' + stage;
      summary.push({
        stage: label,
        receipts: records.map((r) => r.sha256).sort(),
        ...result,
      });
      stats.push({
        id,
        stage: label,
        extraBytes: extra,
        bytes: volume,
        stepMs: delta,
        cumulativeMs: elapsed,
      });
    }
    const detail = {
      item,
      pages: db.pages[parent],
      vectors,
      marco,
      forest,
      annual,
      images,
      summary,
    };
    save(join(run, id + '.json'), detail);
    const final = summary.at(-1);
    const row = {
      id,
      area: vectors.area,
      signals: final.signals.length,
      marco: final.historicalHits.length,
      jrc: forest.forestPixels,
      component: forest.component,
      classes: Array.from({ length: 8 }, (_, i) => annual[4].years[2018 + i]),
      center: final.sites[4],
      scl: images.map((x) => x.scl.center),
      shifted: final.sites.filter((s) => s.shifts.length).length,
      aligned: final.sites.filter((s) => s.aligned).length,
      review: final.sites.filter((s) => s.reviewWithoutMask).length,
      conflicts: final.conflicts,
    };
    results.push(row);
    console.log(
      id,
      'pixels',
      row.jrc,
      'shifts',
      row.shifted,
      'aligned',
      row.aligned,
      'outside',
      row.review,
      'SCL',
      row.scl.join(''),
      row.conflicts,
    );
  }
  save(join(run, 'summary.json'), results);
  save(
    join(run, 'receipts.json'),
    [...allReceipts.values()].sort(
      (a, b) => a.url.localeCompare(b.url) || a.range.localeCompare(b.range),
    ),
  );
  const columns = Object.keys(stats[0]);
  writeFileSync(
    join(run, 'metrics.csv'),
    [
      columns.join(','),
      ...stats.map((row) =>
        columns
          .map((k) => (k.endsWith('Ms') ? row[k].toFixed(3) : row[k]))
          .join(','),
      ),
    ].join('\n') + '\n',
    { flag: 'wx' },
  );
  save(join(run, 'run.json'), {
    node: process.version,
    postgis: db.versions,
    initializationMs: db.times,
    startedOffline: !process.argv.includes('--acquire'),
    completedAt: new Date().toISOString(),
  });
} finally {
  await db.close();
}
