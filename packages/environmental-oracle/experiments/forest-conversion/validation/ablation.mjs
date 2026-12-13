import { join } from 'node:path';
import { statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import console from 'node:console';
import { tracePoint } from '../../../dist/validation/trajectory-evidence.js';
import { dir, items, original, csv } from './data.mjs';
import { data, pilot, readJson } from '../archive.mjs';

const sources = ['PRODES', 'DETER', 'Marco', 'JRC', 'MapBiomas'];
const cases = items.map(({ id }) => original(id));
const ledgers = Object.fromEntries(sources.map((k) => [k, new Map()]));
const records = readJson(join(data, 'runs/study-pVL7YB/receipts.json'));
ledgers.Marco.set('ZIP', statSync(join(data, 'marco.zip')).size);
for (const d of cases) {
  for (const p of d.pages) {
    const kind = p.requestUrl.includes('prodes-legal-amz') ? 'PRODES' : 'DETER';
    ledgers[kind].set(
      p.payloadHash,
      statSync(join(pilot, d.item.parent, p.payloadHash + '.json')).size,
    );
  }
}
for (const r of records) {
  if (r.url.includes('/tiles/')) ledgers.JRC.set(r.sha256, r.size);
  if (r.url.includes('/trajectory?')) ledgers.MapBiomas.set(r.sha256, r.size);
}

function inputs(d, removed) {
  const active = (k) => k !== removed;
  const signals = d.vectors.features.filter(
    (f) =>
      active(f.kind) &&
      f.area > 0 &&
      (f.kind === 'PRODES'
        ? f.attr.sourceAttributes.reportingYear > 2020
        : f.attr.temporalBasis === 'observation' &&
          f.attr.observedAt > '2020-12-31'),
  );
  return {
    id: d.item.id,
    removed,
    signals,
    marco: active('Marco') ? d.marco.features.filter((f) => f.area > 0) : null,
    forest: active('JRC') ? d.forest.samples : null,
    annual: active('MapBiomas') ? d.annual : null,
  };
}
function assess({ id, removed, signals, marco, forest, annual }) {
  const pattern = [],
    unknown = [],
    compatible = [],
    conflicts = new Set();
  for (let i = 0; i < 9; i++) {
    const events = signals.filter((f) => f.samples.includes(i));
    const p =
      removed === 'PRODES' ? null : events.some((f) => f.kind === 'PRODES');
    const m = marco === null ? null : marco.some((f) => f.samples.includes(i));
    const j = forest === null ? null : forest[i] === 1;
    const trace = annual
      ? tracePoint(annual[i].years, forest?.[i] ?? null, m === true)
      : null;
    const t =
      trace === null ? null : trace.shifts.some((x) => x.lastForestMap > 2020);
    const tests = [p, t, j, m === null ? null : !m];
    if (!tests.includes(false)) {
      compatible.push(i);
      if (tests.includes(null)) unknown.push(i);
      else pattern.push(i);
    }
    if (m && events.length) conflicts.add('SIGNAL_ON_HISTORICAL_MASK');
    if (m && j) conflicts.add('MARCO_FOREST_SIGNAL');
    for (const reason of trace?.conflicts ?? []) conflicts.add(reason);
  }
  return {
    id,
    removed,
    signals: signals.map((f) => f.id),
    pattern,
    unknown,
    compatible,
    conflicts: [...conflicts].sort(),
  };
}
const modes = ['none', ...sources];
const sets = modes.map((label) => cases.map((d) => inputs(d, label)));
const observed = sets.map((set) => set.map(assess));
for (const [i, d] of cases.entries()) {
  const c4 = d.summary.find((s) => s.stage === 'C4');
  assert.deepEqual(
    observed[0][i].pattern,
    c4.sites.flatMap((s, j) => (s.reviewWithoutMask ? [j] : [])),
  );
  assert.deepEqual(observed[0][i].conflicts, [...c4.conflicts].sort());
}
const durations = modes.map(() => []);
let sink = 0;
// Paired rotation on the same in-memory inputs. Excludes I/O and the construction of feature masks.
for (let round = -6; round < 30; round++) {
  for (let step = 0; step < modes.length; step++) {
    const k = (step + round + modes.length) % modes.length;
    const start = performance.now();
    for (let n = 0; n < 40; n++)
      for (const row of sets[k]) sink += assess(row).compatible.length;
    if (round >= 0) durations[k].push((performance.now() - start) / 40);
  }
}
assert.ok(sink > 0);
const details = [],
  summary = [];
for (const [k, rows] of observed.entries()) {
  const removed = modes[k];
  const sum = (f) => rows.reduce((n, r) => n + f(r), 0);
  const bytes = sources
    .filter((s) => s !== removed)
    .reduce(
      (n, s) => n + [...ledgers[s].values()].reduce((a, v) => a + v, 0),
      0,
    );
  const sorted = durations[k].sort((a, b) => a - b);
  for (const [i, r] of rows.entries()) {
    const base = observed[0][i];
    details.push({
      id: r.id,
      removed,
      pattern: r.pattern.join('|'),
      unknown: r.unknown.join('|'),
      compatible: r.compatible.join('|'),
      lostSignals: base.signals.filter((s) => !r.signals.includes(s)).join('|'),
      conflicts: r.conflicts.join('|'),
      hiddenConflicts: base.conflicts
        .filter((s) => !r.conflicts.includes(s))
        .join('|'),
    });
  }
  summary.push({
    removed,
    signals: sum((r) => r.signals.length),
    pattern: sum((r) => r.pattern.length),
    unknown: sum((r) => r.unknown.length),
    compatible: sum((r) => r.compatible.length),
    caseConflicts: sum((r) => r.conflicts.length),
    casesWithConflicts: sum((r) => Number(r.conflicts.length > 0)),
    bytes,
    medianMs: ((sorted[14] + sorted[15]) / 2).toFixed(5),
    q1Ms: sorted[7].toFixed(5),
    q3Ms: sorted[22].toFixed(5),
  });
}
csv(join(dir, 'ablation.csv'), details);
csv(join(dir, 'costs.csv'), summary);
console.table(summary);
