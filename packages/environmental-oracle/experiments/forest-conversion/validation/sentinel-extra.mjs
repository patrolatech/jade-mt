import { join } from 'node:path';
import assert from 'node:assert/strict';
import console from 'node:console';
import { cell } from '../sentinel.mjs';
import { data, bbox, readJson } from '../archive.mjs';
import { dir, getJson, openBand, items, persist } from './data.mjs';
const utm = readJson(join(data, 'utm21s.json'));
const months = [
  '2018-07',
  '2019-07',
  '2020-09',
  '2020-12',
  '2021-04',
  '2021-09',
  '2021-12',
  '2022-04',
  '2022-09',
  '2023-04',
  '2023-09',
  '2024-04',
  '2024-09',
  '2025-04',
  '2025-09',
];
const frames = { H03: [], H04: [], H08: [] };
for (const month of months) {
  const last = month.endsWith('07') || month.endsWith('12') ? '31' : '30';
  for (const parent of Object.keys(bbox)) {
    const { object, sha } = await getJson(
      'https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=' +
        bbox[parent].join(',') +
        '&datetime=' +
        month +
        '-01T00:00:00Z/' +
        month +
        '-' +
        last +
        'T23:59:59Z&limit=100',
    );
    assert.equal(object.numberMatched, object.features.length);
    for (const { id } of items.filter(
      (i) => i.parent === parent && i.id in frames,
    )) {
      const match = object.features
        .filter((f) => {
          if (
            f.properties['proj:epsg'] !== 32721 ||
            !f.assets.scl ||
            !f.assets.red ||
            !f.assets.nir ||
            !f.assets.swir22
          )
            return false;
          const [col, row] = cell(f.assets.scl, utm[id]),
            [height, width] = f.assets.scl['proj:shape'];
          return (
            col >= 11 && row >= 11 && col + 11 < width && row + 11 < height
          );
        })
        .sort(
          (a, b) =>
            a.properties['s2:nodata_pixel_percentage'] -
              b.properties['s2:nodata_pixel_percentage'] ||
            a.properties['eo:cloud_cover'] - b.properties['eo:cloud_cover'] ||
            a.id.localeCompare(b.id),
        )[0];
      if (!match) {
        console.log('gap', id, month);
        continue;
      }
      const frame = {
        scene: match.id,
        catalog: sha,
        datetime: match.properties.datetime,
        baseline: match.properties['s2:processing_baseline'],
        offsetApplied:
          match.properties['earthsearch:boa_offset_applied'] ?? null,
      };
      const bands = await Promise.all(
        ['scl', 'red', 'nir', 'swir22'].map(async (name) => {
          const a = match.assets[name],
            refs = new Set(),
            img = await openBand(a.href, refs);
          const [x, y] = cell(a, utm[id]),
            [scale, , west, , , north] = a['proj:transform'];
          assert.equal(img.getGeoKeys().ProjectedCSTypeGeoKey, 32721);
          assert.deepEqual(img.getOrigin().slice(0, 2), [west, north]);
          assert.deepEqual(img.getResolution().slice(0, 2), [scale, -scale]);
          const radius = 200 / scale;
          assert.ok([10, 20].includes(radius));
          const window = [
            x - radius,
            y - radius,
            x + radius + 1,
            y + radius + 1,
          ];
          const pixels = Array.from(
            await img.readRasters({ window, interleave: true }),
          );
          return [
            name,
            {
              url: a.href,
              window,
              pixels,
              transform: a['proj:transform'],
              band: a['raster:bands'][0],
              sha: [...refs].sort(),
            },
          ];
        }),
      );
      frame.bands = Object.fromEntries(bands);
      persist(join(dir, id + '-' + match.id + '.json'), frame);
      frames[id].push(match.id);
      console.log(id, match.id, frame.bands.scl.pixels[220]);
    }
  }
}
persist(join(dir, 'extra.json'), frames);
