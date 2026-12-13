import process from 'node:process';
import { performance } from 'node:perf_hooks';
import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { hashPayload } from '../../../evidence/dist/index.js';
import { fromCustomClient } from 'geotiff';

export const root = resolve(import.meta.dirname, '../../../..');
export const data = join(root, '.data/research/forest-conversion/v1');
export const pilot = join(root, '.data/research/dataset-env-v1/inventory');
export const bbox = {
  R01: [-55.6, -12, -55.4, -11.8],
  R03: [-55.55, -9.95, -55.45, -9.85],
};
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const save = (path, value) =>
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
export async function digest(path) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest('hex');
}

const cache = join(data, 'http');
const versions = new Map();
export const used = new Map();
const ongoing = new Map();

function validateRange(range, contentRange, size) {
  const requested = /^bytes=(\d+)-(\d+)$/.exec(range);
  const received = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(contentRange);
  assert.ok(requested && received);
  assert.equal(received[1], requested[1]);
  assert.equal(+received[2], Math.min(+requested[2], +received[3] - 1));
  assert.equal(size, +received[2] - received[1] + 1);
}

async function load(url, range, key) {
  const file = join(cache, key + '.json');
  let meta, bytes;
  if (existsSync(file)) {
    meta = readJson(file);
    assert.equal(meta.url, url);
    assert.equal(meta.range, range);
    assert.match(meta.sha256, /^[0-9a-f]{64}$/);
    bytes = readFileSync(join(cache, meta.sha256 + '.bin'));
    assert.equal(hashPayload(bytes), meta.sha256);
    assert.equal(bytes.length, meta.size);
  } else {
    assert.ok(
      process.argv.includes('--acquire'),
      'Offline cache miss: ' + url + ' ' + range,
    );
    assert.ok(
      [
        'data.inpe.br',
        'jeodpp.jrc.ec.europa.eu',
        'earth-search.aws.element84.com',
        'sentinel-cogs.s3.us-west-2.amazonaws.com',
        'sentinel-cogs.s3.amazonaws.com',
      ].includes(new URL(url).hostname) && url.startsWith('https://'),
    );
    const start = performance.now();
    const response = await globalThis.fetch(url, {
      headers: range ? { Range: range } : {},
      redirect: 'error',
      signal: globalThis.AbortSignal.timeout(240000),
    });
    if (response.status !== (range ? 206 : 200)) {
      await response.body?.cancel();
      throw new Error('Unexpected HTTP ' + response.status + ' ' + url);
    }
    assert.ok(
      Number(response.headers.get('content-length')) <= 16 * 1024 * 1024,
    );
    bytes = Buffer.from(await response.arrayBuffer());
    const sha256 = hashPayload(bytes);
    meta = {
      url,
      range,
      status: response.status,
      sha256,
      size: bytes.length,
      at: new Date().toISOString(),
      ms: performance.now() - start,
      etag: response.headers.get('etag'),
      modified: response.headers.get('last-modified'),
      contentRange: response.headers.get('content-range'),
    };
    if (range) validateRange(range, meta.contentRange, bytes.length);
    mkdirSync(cache, { recursive: true });
    const destination = join(cache, sha256 + '.bin');
    if (!existsSync(destination))
      writeFileSync(destination, bytes, { flag: 'wx' });
    else assert.equal(hashPayload(readFileSync(destination)), sha256);
    save(file, meta);
  }
  assert.equal(meta.status, range ? 206 : 200);
  if (range) {
    validateRange(range, meta.contentRange, bytes.length);
    const version = meta.etag ?? meta.modified;
    assert.ok(version, 'Unknown raster version');
    assert.equal(
      versions.get(url) ?? version,
      version,
      'Raster changed across byte ranges',
    );
    versions.set(url, version);
  }
  used.set(key, meta);
  return { meta, bytes };
}

export function request(url, range = '') {
  const key = hashPayload(Buffer.from(JSON.stringify([url, range])));
  if (!ongoing.has(key)) {
    const work = load(url, range, key).finally(() => ongoing.delete(key));
    ongoing.set(key, work);
  }
  return ongoing.get(key);
}

export async function json(url) {
  const { meta, bytes } = await request(url);
  return { meta, value: JSON.parse(bytes.toString('utf8')) };
}

export async function raster(url, blockSize = 65536) {
  const tiff = await fromCustomClient(
    {
      url,
      async request({ headers }) {
        const { meta, bytes } = await request(url, headers.Range);
        return {
          ok: true,
          status: 206,
          getData: async () => Uint8Array.from(bytes).buffer,
          getHeader: (name) =>
            name === 'content-range' ? meta.contentRange : 'image/tiff',
        };
      },
    },
    { blockSize, cacheSize: 128 },
  );
  return tiff.getImage();
}
