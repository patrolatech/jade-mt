import assert from 'node:assert/strict';
import { join } from 'node:path';
import { bbox, data, readJson, json, raster } from './archive.mjs';

export const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
export function searchURL(parent, year) {
  return (
    'https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=' +
    bbox[parent].join(',') +
    '&datetime=' +
    year +
    '-07-01T00:00:00Z/' +
    year +
    '-07-31T23:59:59Z&limit=100'
  );
}
export function cell(asset, [x, y]) {
  const [dx, b, west, d, dy, north] = asset['proj:transform'];
  assert.ok(dx > 0 && dy === -dx && b === 0 && d === 0);
  return [Math.floor((x - west) / dx), Math.floor((y - north) / dy)];
}

const opened = new Map();
async function sample(asset, xy, radius) {
  const url = asset.href;
  if (!opened.has(url)) opened.set(url, raster(url, 131072));
  const image = await opened.get(url);
  const [x, y] = cell(asset, xy);
  const [dx, , west, , , north] = asset['proj:transform'];
  assert.equal(image.getGeoKeys().ProjectedCSTypeGeoKey, 32721);
  assert.deepEqual(image.getOrigin().slice(0, 2), [west, north]);
  assert.deepEqual(image.getResolution().slice(0, 2), [dx, -dx]);
  assert.equal(image.getSamplesPerPixel(), 1);
  const window = [x - radius, y - radius, x + radius + 1, y + radius + 1];
  assert.ok(
    window[0] >= 0 &&
      window[1] >= 0 &&
      window[2] <= image.getWidth() &&
      window[3] <= image.getHeight(),
  );
  const pixels = Array.from(
    await image.readRasters({ window, interleave: true }),
  );
  const center = pixels[(pixels.length - 1) / 2];
  return {
    url,
    window,
    pixels,
    center,
    band: asset['raster:bands'][0],
    transform: asset['proj:transform'],
  };
}
export async function scenes(item) {
  opened.clear();
  const xy = readJson(join(data, 'utm21s.json'))[item.id];
  const found = [];
  for (const year of years) {
    const { meta, value } = await json(searchURL(item.parent, year));
    assert.equal(value.numberMatched, value.features.length);
    const ordered = value.features
      .filter((f) => {
        if (
          f.properties['proj:epsg'] !== 32721 ||
          !f.assets.scl ||
          !f.assets.red ||
          !f.assets.nir
        )
          return false;
        const [col, row] = cell(f.assets.scl, xy),
          [height, width] = f.assets.scl['proj:shape'];
        return col >= 3 && row >= 3 && col + 3 < width && row + 3 < height;
      })
      .sort(
        (a, b) =>
          a.properties['s2:nodata_pixel_percentage'] -
            b.properties['s2:nodata_pixel_percentage'] ||
          a.properties['eo:cloud_cover'] - b.properties['eo:cloud_cover'] ||
          a.id.localeCompare(b.id),
      );
    const f = ordered[0];
    assert.ok(f, 'No scene in catalog');
    const scl = await sample(f.assets.scl, xy, 3);
    // Keep digital numbers and metadata; no inferred reflectance, NDVI or crop type.
    const [red, nir] = await Promise.all(
      ['red', 'nir'].map((b) => sample(f.assets[b], xy, 6)),
    );
    found.push({
      scene: f.id,
      search: meta.sha256,
      datetime: f.properties.datetime,
      baseline: f.properties['s2:processing_baseline'],
      boaOffsetApplied: f.properties['earthsearch:boa_offset_applied'],
      epsg: 32721,
      scl,
      red,
      nir,
    });
  }
  return found;
}
