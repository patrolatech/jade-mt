import { join } from 'node:path';
import { readJson } from '../archive.mjs';
import { items, dir, original, csv, persist } from './data.mjs';
import { inside } from './evidence.mjs';
const xy = readJson(join(dir, 'sites-utm.json')),
  grids = readJson(join(dir, 'grids.json'));
const series = readJson(join(dir, 'extra.json'));
const rows = [],
  maps = {};

function cells(band, ring) {
  const {
    window,
    pixels,
    transform: [dx, , x0, , , y0],
  } = band;
  const width = window[2] - window[0],
    result = new Map();
  pixels.forEach((value, i) => {
    const x = x0 + (window[0] + (i % width) + 0.5) * dx,
      y = y0 - (window[1] + Math.floor(i / width) + 0.5) * dx;
    if (inside([x, y], ring)) result.set(x + ',' + y, { x, y, value });
  });
  return result;
}

for (const { id } of items) {
  const ring = grids[id].roi.shape.coordinates[0];
  const shots = original(id).images.map((f) => ({
    date: f.datetime.slice(0, 10),
    band: f.scl,
  }));
  for (const name of series[id] ?? []) {
    const f = readJson(join(dir, id + '-' + name + '.json'));
    shots.push({ date: f.datetime.slice(0, 10), band: f.bands.scl });
  }
  const before = shots[0],
    ref = cells(before.band, ring);
  for (const { date, band } of shots.sort((a, b) =>
    a.date.localeCompare(b.date),
  )) {
    const target = cells(band, ring);
    const sites = xy[id].map(([x, y]) => [x, y]);
    const mapped = [];
    for (const [key, { x, y, value }] of target) {
      const previous = ref.get(key)?.value;
      const usable = [4, 5, 6].includes(previous) && [4, 5, 6].includes(value);
      const sampled = sites.some(
        ([sx, sy]) =>
          sx >= x - 10 && sx < x + 10 && sy > y - 10 && sy <= y + 10,
      );
      mapped.push({
        x,
        y,
        sampled,
        usable,
        previous: previous ?? null,
        value,
        changed: usable && previous === 4 && value === 5,
      });
    }
    const lost = mapped.filter((x) => x.changed);
    rows.push({
      id,
      baseline: before.date,
      date,
      centers: mapped.length,
      paired: mapped.filter((x) => x.usable).length,
      sampled: mapped.filter((x) => x.sampled).length,
      fourToFive: lost.length,
      offGrid: lost.filter((x) => !x.sampled).length,
    });
    maps[id + '-' + date] = mapped;
  }
}
csv(join(dir, 'sampling-scl.csv'), rows);
persist(join(dir, 'change.json'), maps);
