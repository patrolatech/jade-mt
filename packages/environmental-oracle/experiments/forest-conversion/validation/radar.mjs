import { join } from 'node:path';
import console from 'node:console';
import assert from 'node:assert/strict';
import { bbox, readJson, data } from '../archive.mjs';
import { cell } from '../sentinel.mjs';
import { dir, items, getJson, openBand, persist } from './data.mjs';

const utm = readJson(join(data, 'utm21s.json'));
const dates = [
  '2019-07',
  '2020-07',
  '2020-12',
  '2021-07',
  '2021-12',
  '2022-07',
  '2022-12',
  '2023-07',
  '2024-07',
  '2025-07',
  '2026-07',
];
const frames = {};
for (const parent of Object.keys(bbox)) {
  const subset = items.filter((i) => i.parent === parent);
  const listings = [];
  for (const month of dates) {
    const url =
      'https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=sentinel-1-rtc&bbox=' +
      bbox[parent].join(',') +
      '&datetime=' +
      month +
      '-01T00:00:00Z/' +
      month +
      '-31T23:59:59Z&limit=100';
    const { object, sha } = await getJson(url);
    assert.ok(!object.links.some((x) => x.rel === 'next'));
    const eligible = object.features.filter((f) => {
      const p = f.properties;
      if (
        !f.assets.vh ||
        p['proj:epsg'] !== 32721 ||
        p.platform !== 'SENTINEL-1A' ||
        p['sat:orbit_state'] !== 'descending'
      )
        return false;
      return subset.every((item) => {
        const [x, y] = cell(p, utm[item.id]);
        return (
          x >= 20 &&
          y >= 20 &&
          x + 20 < p['proj:shape'][1] &&
          y + 20 < p['proj:shape'][0]
        );
      });
    });
    listings.push({ month, sha, eligible });
  }
  const orbit = (f) => f.properties['sat:relative_orbit'];
  const counts = new Map();
  for (const l of listings)
    for (const n of new Set(l.eligible.map(orbit)))
      counts.set(n, (counts.get(n) ?? 0) + 1);
  const track = [...counts.keys()].sort(
    (a, b) => counts.get(b) - counts.get(a) || a - b,
  )[0];
  console.log(parent, 'months by track', counts);
  frames[parent] = [];
  for (const { month, eligible, sha } of listings) {
    const center = Date.parse(month + '-15T12:00:00Z');
    const distance = (f) =>
      Math.abs(Date.parse(f.properties.datetime) - center);
    const f = eligible
      .filter((v) => orbit(v) === track)
      .sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id))[0];
    if (!f) {
      console.log('Gap', parent, month);
      continue;
    }
    const p = f.properties,
      asset = f.assets.vh,
      refs = new Set();
    const img = await openBand(asset.href, refs);
    assert.equal(img.getGeoKeys().ProjectedCSTypeGeoKey, 32721);
    assert.deepEqual(img.getResolution().slice(0, 2), [10, -10]);
    const [, , x0, , , y0] = p['proj:transform'];
    assert.deepEqual(img.getOrigin().slice(0, 2), [x0, y0]);
    const crops = {};
    for (const { id } of subset) {
      const [x, y] = cell(p, utm[id]),
        window = [x - 20, y - 20, x + 21, y + 21];
      const values = Array.from(
        await img.readRasters({ window, interleave: true }),
      );
      assert.ok(values.every(Number.isFinite) && values.length === 1681);
      crops[id] = { window, values };
    }
    const frame = {
      scene: f.id,
      datetime: p.datetime,
      orbit: track,
      source: asset.href,
      catalog: sha,
      transform: p['proj:transform'],
      band: asset['raster:bands'][0],
      ranges: [...refs].sort(),
      crops,
    };
    persist(join(dir, parent + '-' + f.id + '.json'), frame);
    frames[parent].push(f.id);
    console.log(
      parent,
      frame.datetime,
      Object.values(crops).map((c) => c.values[840].toFixed(4)),
    );
  }
}
persist(join(dir, 'radar.json'), frames);
