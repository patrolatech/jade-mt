import { Buffer } from 'node:buffer';
import { performance } from 'node:perf_hooks';
import console from 'node:console';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashPayload } from '../../../evidence/dist/index.js';
import { bbox, data, raster, save, used } from './archive.mjs';

const tiles = { R01: 'S10_W60', R03: 'N0_W60' };
const directory = join(data, 'jrc');
mkdirSync(directory, { recursive: true });
for (const [id, tile] of Object.entries(tiles)) {
  const start = performance.now();
  const url =
    'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/FOREST/GFC2020/LATEST/tiles/JRC_GFC2020_V4_' +
    tile +
    '.tif';
  const image = await raster(url, 1024 * 1024);
  const [x, y] = image.getOrigin();
  const [dx, dy] = image.getResolution();
  const epsg = image.getGeoKeys().GeographicTypeGeoKey;
  const noData = image.getGDALNoData();
  assert.equal(epsg, 4326);
  assert.equal(image.getGeoKeys().GTRasterTypeGeoKey, 1);
  assert.equal(image.getSamplesPerPixel(), 1);
  assert.equal(image.getWidth(), 120000);
  assert.equal(image.getHeight(), 120000);
  assert.equal(x, -60);
  assert.equal(y, id === 'R01' ? -10 : 0);
  assert.equal(dx, 1 / 12000);
  assert.equal(dy, -dx);
  const [west, south, east, north] = bbox[id];
  const col = (v) => Math.round((v - x) / dx),
    row = (v) => Math.round((v - y) / dy);
  // 60 native cells of context on each side, never a decision threshold.
  const window = [
    col(west) - 60,
    row(north) - 60,
    col(east) + 60,
    row(south) + 60,
  ];
  const [left, top, right, bottom] = window;
  const width = right - left,
    height = bottom - top;
  const pixels = Buffer.alloc(width * height);
  // Read strips in batches to limit memory on the 120,000-column BigTIFF.
  for (let i = 0; i < height; i += 128) {
    const block = await image.readRasters({
      window: [left, top + i, right, top + Math.min(height, i + 128)],
      interleave: true,
    });
    pixels.set(block, width * i);
  }
  const counts = {};
  for (const value of pixels) counts[value] = (counts[value] ?? 0) + 1;
  assert.ok(
    Object.keys(counts).every((v) => [0, 1, noData].includes(Number(v))),
  );
  const meta = {
    id,
    url,
    epsg,
    noData,
    origin: [x, y],
    dx,
    dy,
    window,
    width,
    height,
    west: x + left * dx,
    north: y + top * dy,
    counts,
    sha256: hashPayload(pixels),
    receipts: [...used]
      .filter(([, v]) => v.url === url)
      .map(([key]) => key)
      .sort(),
  };
  const file = join(directory, id);
  if (existsSync(file + '.json')) {
    assert.equal(hashPayload(readFileSync(file + '.bin')), meta.sha256);
    assert.deepEqual(JSON.parse(readFileSync(file + '.json', 'utf8')), meta);
  } else {
    writeFileSync(file + '.bin', pixels, { flag: 'wx' });
    save(file + '.json', meta);
  }
  console.log(
    id,
    counts,
    'NoData',
    noData,
    meta.receipts.length,
    'ranges',
    Math.round(performance.now() - start),
    'ms',
  );
}
