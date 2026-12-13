import { join } from 'node:path';
import { readJson } from '../archive.mjs';
import { items, dir, csv, original } from './data.mjs';
import { views } from './evidence.mjs';
const rows = [];
for (const { id } of items) {
  const scenes = views(id, true);
  for (const f of scenes) {
    const valid = f.indices.filter((i) => f.pixels[i] !== null);
    const rounded = (x) => (Number.isFinite(x) ? x.toFixed(5) : null);
    rows.push({
      id,
      date: f.date,
      source: f.source,
      origin: f.source === 'S2' && !f.extra ? 'v1' : 'additional',
      centers: f.indices.length,
      valid: valid.length,
      ndvi: rounded(f.ndvi),
      nbr: rounded(f.nbr),
      gamma0VH: rounded(f.vh),
      scl4: f.vegetated,
      scl5: f.notVegetated,
      scl6: f.water,
    });
  }
}
csv(join(dir, 'timeseries.csv'), rows);
const observations = readJson(join(dir, 'wlts.json')).map(
  ({ id, index, x, y, sha, records }) => {
    const annual = original(id).annual[index];
    const row = { id, index, x, y, sha };
    for (const t of [2016, 2018, 2020, 2022, 2024]) {
      row['tc' + t] = records.find(
        (s) => s.collection === 'terraclass_amazonia' && s.date === String(t),
      )?.class;
      row['mb' + t] = annual.years[t];
    }
    row.lapigPositiveYears = records
      .filter(
        (r) =>
          r.collection === 'lapig_areas_pastagem' && r.class === 'Pastagem',
      )
      .map((r) => r.date)
      .join('|');
    return row;
  },
);
csv(join(dir, 'additional-use.csv'), observations);
