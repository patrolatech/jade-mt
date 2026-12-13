import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { join, relative, resolve } from 'node:path';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { hashPayload } from '../../../evidence/dist/index.js';
import { data, root, readJson, pilot, digest } from './archive.mjs';
import { figure } from './figure.mjs';

const [first, second] = process.argv.slice(2).map((p) => resolve(p));
assert.ok(
  first && second && first !== second,
  'Pass two distinct completed study directories',
);
const out = mkdtempSync(join(data, 'comparison-'));
const sources = new Set(),
  files = [];
function csv(file, rows) {
  const format = (x) => '"' + String(x ?? '').replaceAll('"', '""') + '"';
  const values = [Object.keys(rows[0]), ...rows.map((r) => Object.values(r))];
  writeFileSync(
    join(out, file),
    values.map((r) => r.map(format).join(',')).join('\n') + '\n',
    { flag: 'wx' },
  );
}
function checked(name) {
  const a = readFileSync(join(first, name)),
    b = readFileSync(join(second, name));
  assert.equal(
    hashPayload(a),
    hashPayload(b),
    name + ' differed between replays',
  );
  files.push(hashPayload(a) + '  ' + name);
  return JSON.parse(a.toString('utf8'));
}
const results = checked('summary.json');
const receipts = checked('receipts.json');
for (const r of receipts) {
  const key = hashPayload(Buffer.from(JSON.stringify([r.url, r.range])));
  const file = join(data, 'http', key + '.json');
  const raw = join(data, 'http', r.sha256 + '.bin');
  assert.deepEqual(readJson(file), r);
  assert.equal(await digest(raw), r.sha256);
  sources.add(file);
  sources.add(raw);
}
const stageRows = [],
  sites = [],
  dates = [],
  details = [];
function metrics(dir) {
  const lines = readFileSync(join(dir, 'metrics.csv'), 'utf8')
    .trim()
    .split('\n')
    .slice(1);
  return new Map(
    lines.map((line) => {
      const [id, stage, ...values] = line.split(',');
      return [id + stage, values];
    }),
  );
}
const a = metrics(first),
  b = metrics(second);
for (const row of results) {
  const { id } = row;
  const d = checked(id + '.json');
  details.push(d);
  const final = d.summary.at(-1);
  assert.equal(final.stage, 'C5');
  assert.equal(final.sites.length, 9);
  for (const p of d.pages)
    sources.add(join(pilot, d.item.parent, p.payloadHash + '.json'));
  for (const stage of d.summary) {
    const key = id + stage.stage;
    const [extra, bytes, delta, total] = a.get(key);
    const [extraB, bytesB, deltaB, totalB] = b.get(key);
    assert.equal(extra, extraB);
    assert.equal(bytes, bytesB);
    stageRows.push({
      id,
      stage: stage.stage,
      signals: stage.signals.join('|'),
      mask: stage.historicalHits.join('|'),
      jrcPixels: stage.forestPixels,
      annualShifts: stage.sites.length
        ? stage.sites.filter((s) => s.shifts.length).length
        : null,
      priority: stage.sites.length
        ? stage.sites.filter((s) => s.reviewWithoutMask).length
        : null,
      sceneCenters: stage.sceneLabels?.map((x) => x[1]).join('|'),
      conflicts: stage.conflicts.join('|'),
      gaps: stage.questions.join('|'),
      candidate: stage.candidate,
      unit: stage.unit,
      lot: stage.lot,
      extraBytes: extra,
      totalBytes: bytes,
      stepMsA: delta,
      totalMsA: total,
      stepMsB: deltaB,
      totalMsB: totalB,
    });
  }
  for (const [i, s] of final.sites.entries()) {
    const entry = {
      id,
      index: i,
      lon: s.point[0],
      lat: s.point[1],
      jrc2020: s.jrc,
      events: s.events.join('|'),
      marco: s.marco.join('|'),
      gaps: s.missing.join('|'),
      lastForestMap: s.shifts[0]?.lastForestMap,
      firstFarmMap: s.shifts[0]?.firstFarmMap,
      returnToForest: s.returns.join('|'),
      conflicts: s.conflicts.join('|'),
      aligned: s.aligned,
      priority: s.reviewWithoutMask,
      wltsSha256: d.annual[i].sha256,
    };
    for (let year = 1985; year <= 2025; year++)
      entry['y' + year] = d.annual[i].years[year] ?? null;
    sites.push(entry);
  }
  for (const scene of d.images)
    dates.push({
      id,
      scene: scene.scene,
      datetime: scene.datetime,
      baseline: scene.baseline,
      scl: scene.scl.center,
      redDN: scene.red.center,
      nirDN: scene.nir.center,
      boaOffsetApplied: scene.boaOffsetApplied,
      searchSha256: scene.search,
    });
}
const pairs = [];
for (const [parent, rows] of Object.entries(
  readJson(join(data, 'pilot-comparison.json')).windows,
)) {
  for (const event of rows.filter((r) => r.year > 2020)) {
    for (const hit of event.overlaps ?? [null])
      pairs.push({
        parent,
        prodes: event.id,
        year: event.year,
        imageDate: event.obs,
        valid: event.valid,
        eventM2: event.area,
        mask: hit?.id,
        defProdes: hit?.flag,
        intersectionM2: hit?.area,
      });
  }
}
csv('stages.csv', stageRows);
csv('points.csv', sites);
csv('scenes.csv', dates);
csv('prodes-marco.csv', pairs);
const footprints = {
  type: 'FeatureCollection',
  features: details.map(({ item, vectors, summary }) => ({
    type: 'Feature',
    id: item.id,
    geometry: vectors.geometry,
    properties: {
      parent: item.parent,
      areaM2: vectors.area,
      originDocument: null,
      candidateSites: summary.at(-1).sites.filter((s) => s.reviewWithoutMask)
        .length,
    },
  })),
};
writeFileSync(
  join(out, 'regions.geojson'),
  JSON.stringify(footprints, null, 2) + '\n',
);
writeFileSync(join(out, 'trajectory.svg'), figure(details));
writeFileSync(join(out, 'replay.sha256'), files.join('\n') + '\n');
for (const name of [
  'marco.zip',
  'marco_biome_amazonia_v20261119.gpkg',
  'jrc/R01.json',
  'jrc/R01.bin',
  'jrc/R03.json',
  'jrc/R03.bin',
  'utm21s.json',
  'pilot-comparison.json',
])
  sources.add(join(data, name));
const index = [];
for (const file of [...sources].sort())
  index.push((await digest(file)) + '  ' + relative(root, file));
writeFileSync(join(out, 'inputs.sha256'), index.join('\n') + '\n');
console.log(
  out,
  'Verified artifacts',
  files.length,
  'source files',
  sources.size,
);
