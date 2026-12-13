import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import assert from 'node:assert/strict';
import { bbox, readJson, data } from '../archive.mjs';
import { dir, items, getJson, openBand, persist } from './data.mjs';

const utm = readJson(join(data, 'utm21s.json'));
const frames = Object.fromEntries(items.map((x) => [x.id, []]));
const early = process.argv.includes('--early');
for (const parent of Object.keys(bbox)) {
  const subset = items.filter((i) => i.parent === parent);
  for (let year = early ? 2015 : 2019; year <= (early ? 2018 : 2026); year++) {
    const periods = ['06-01:08-31'];
    if (year === 2020 || year === 2021) periods.push('11-01:12-31');
    if (year >= 2021) periods.push('01-01:03-31');
    for (const period of periods) {
      const [from, to] = period.split(':');
      const url =
        'https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=landsat-c2-l2&bbox=' +
        bbox[parent].join(',') +
        '&datetime=' +
        year +
        '-' +
        from +
        'T00:00:00Z/' +
        year +
        '-' +
        to +
        'T23:59:59Z&limit=100';
      const { object, sha } = await getJson(url);
      assert.ok(!object.links.some((x) => x.rel === 'next'));
      const path = parent === 'R01' ? '226' : '227',
        row = parent === 'R01' ? '068' : '067';
      const candidates = object.features
        .filter(
          ({ id, properties: p }) =>
            /^LC0[89]_L2/.test(id) &&
            p['landsat:collection_category'] === 'T1' &&
            p['landsat:wrs_path'] === path &&
            p['landsat:wrs_row'] === row,
        )
        .sort(
          (a, b) =>
            a.properties['eo:cloud_cover'] - b.properties['eo:cloud_cover'] ||
            a.id.localeCompare(b.id),
        );
      const frame = candidates[0];
      if (!frame) {
        console.log('No candidates', parent, year, period);
        continue;
      }
      const p = frame.properties,
        epsg = p['proj:epsg'];
      assert.ok([32621, 32721].includes(epsg));
      const [dx, rx, x0, ry, dy, y0] = p['proj:transform'];
      assert.deepEqual([dx, rx, ry, dy], [30, 0, 0, -30]);
      const observations = subset.map(({ id }) => {
        const [x, y] = utm[id];
        const col = Math.floor((x - x0) / dx),
          line = Math.floor((y - (epsg === 32621 ? 10000000 : 0) - y0) / dy);
        return {
          id,
          scene: frame.id,
          datetime: p.datetime,
          catalog: sha,
          cloud: p['eo:cloud_cover'],
          epsg,
          transform: p['proj:transform'],
          window: [col - 15, line - 15, col + 16, line + 16],
          bands: {},
        };
      });
      for (const names of [
        ['qa_pixel', 'qa_radsat', 'red'],
        ['nir08', 'swir22'],
      ]) {
        await Promise.all(
          names.map(async (name) => {
            const asset = frame.assets[name];
            const refs = new Set();
            const img = await openBand(asset.href, refs);
            assert.equal(img.getGeoKeys().ProjectedCSTypeGeoKey, epsg);
            const registration = img.getGeoKeys().GTRasterTypeGeoKey;
            assert.ok([1, 2].includes(registration));
            const offset = registration === 2 ? 0.5 : 0;
            assert.deepEqual(img.getOrigin().slice(0, 2), [
              x0 + offset * dx,
              y0 + offset * dy,
            ]);
            assert.deepEqual(img.getResolution().slice(0, 2), [30, -30]);
            for (const obs of observations) {
              const window = obs.window;
              assert.ok(
                window[0] >= 0 &&
                  window[1] >= 0 &&
                  window[2] <= img.getWidth() &&
                  window[3] <= img.getHeight(),
              );
              const dn = await img.readRasters({ window, interleave: true });
              assert.equal(dn.length, 961);
              obs.bands[name] = {
                url: asset.href,
                dn: Array.from(dn),
                band: asset['raster:bands']?.[0] ?? null,
              };
            }
            for (const obs of observations)
              obs.bands[name].sourceRanges = [...refs].sort();
          }),
        );
      }
      console.log(parent, frame.id, p['eo:cloud_cover']);
      for (const obs of observations) {
        obs.bands = Object.fromEntries(
          Object.keys(obs.bands)
            .sort()
            .map((k) => [k, obs.bands[k]]),
        );
        persist(join(dir, obs.id + '-' + frame.id + '.json'), obs);
        frames[obs.id].push(obs.scene);
      }
    }
  }
}
persist(join(dir, early ? 'early.json' : 'frames.json'), frames);
