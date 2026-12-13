import { Buffer } from 'node:buffer';
import { join } from 'node:path';
import {
  readFileSync,
  existsSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
} from 'node:fs';
import assert from 'node:assert/strict';
import { URL } from 'node:url';
import process from 'node:process';
import { setTimeout as pause } from 'node:timers/promises';
import { hashPayload } from '../../../../evidence/dist/index.js';
import { fromCustomClient } from 'geotiff';
import { data, save, readJson } from '../archive.mjs';

export const dir = join(data, '..', 'validation-v1');
export const base = join(data, 'runs', 'study-pVL7YB');
export const original = (id) => readJson(join(base, id + '.json'));
export const items = readJson(join(import.meta.dirname, '..', 'cases.json'));
export function writeResult(path, body) {
  if (!existsSync(path)) writeFileSync(path, body, { flag: 'wx' });
  else if (path === join(dir, 'costs.csv')) {
    const repeat = mkdtempSync(join(dir, 'timing-'));
    writeFileSync(join(repeat, 'costs.csv'), body, { flag: 'wx' });
  } else
    assert.equal(
      hashPayload(readFileSync(path)),
      hashPayload(Buffer.from(body)),
      path,
    );
}
export function csv(path, rows) {
  const fmt = (x) => '"' + String(x ?? '').replaceAll('"', '""') + '"';
  const body =
    [Object.keys(rows[0]), ...rows.map((r) => Object.values(r))]
      .map((row) => row.map(fmt).join(','))
      .join('\n') + '\n';
  writeResult(path, body);
}

const archive = join(dir, 'raw');
mkdirSync(archive, { recursive: true });
const versions = new Map(),
  pending = new Map();
const passes = new Map();
async function access(url) {
  const target = new URL(url);
  if (!target.hostname.endsWith('.blob.core.windows.net')) return url;
  const scope =
    target.hostname.split('.')[0] + '/' + target.pathname.split('/')[1];
  assert.ok(
    [
      'landsateuwest/landsat-c2',
      'sentinel1euwestrtc/sentinel1-grd-rtc',
    ].includes(scope),
  );
  // Anonymous public data access only. Do not persist signed URLs or tokens.
  if (!passes.has(scope))
    passes.set(
      scope,
      globalThis
        .fetch(
          'https://planetarycomputer.microsoft.com/api/sas/v1/token/' + scope,
        )
        .then(async (r) => {
          assert.equal(r.status, 200);
          return (await r.json()).token;
        }),
    );
  return url + '?' + (await passes.get(scope));
}
async function fetchBytes(url, range, key) {
  const file = join(archive, key + '.json');
  let meta, bytes;
  if (existsSync(file)) {
    meta = readJson(file);
    assert.equal(meta.url, url);
    assert.equal(meta.range, range);
    assert.match(meta.sha256, /^[a-f0-9]{64}$/);
    bytes = readFileSync(join(archive, meta.sha256 + '.bin'));
    assert.equal(hashPayload(bytes), meta.sha256);
    assert.equal(bytes.length, meta.size);
  } else {
    assert.ok(
      process.argv.includes('--acquire'),
      'Offline miss ' + url + ' ' + range,
    );
    assert.ok(
      url.startsWith('https://') &&
        [
          'data.inpe.br',
          'planetarycomputer.microsoft.com',
          'landsateuwest.blob.core.windows.net',
          'sentinel1euwestrtc.blob.core.windows.net',
          'earth-search.aws.element84.com',
          'sentinel-cogs.s3.us-west-2.amazonaws.com',
        ].includes(new URL(url).hostname),
    );
    for (let i = 0; i < 3; i++) {
      try {
        const response = await globalThis.fetch(await access(url), {
          headers: range ? { Range: range } : {},
          redirect: 'error',
          signal: globalThis.AbortSignal.timeout(90000),
        });
        if (
          response.status !== (range ? 206 : 200) ||
          Number(response.headers.get('content-length')) > 16000000
        ) {
          await response.body?.cancel();
          throw Error('HTTP ' + response.status);
        }
        bytes = Buffer.from(await response.arrayBuffer());
        meta = {
          url,
          range,
          sha256: hashPayload(bytes),
          size: bytes.length,
          at: new Date().toISOString(),
          status: response.status,
          contentRange: response.headers.get('content-range'),
          etag: response.headers.get('etag'),
        };
        break;
      } catch {
        // Keep signed query strings out of logs, including nested client errors.
        if (i === 2) throw Error('Cannot acquire ' + url + ' ' + range);
        await pause(500 * (i + 1));
      }
    }
  }
  assert.equal(meta.status, range ? 206 : 200);
  if (range) {
    const r = /^bytes=(\d+)-(\d+)$/.exec(range);
    const a = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(meta.contentRange);
    assert.ok(r && a && meta.etag);
    assert.equal(r[1], a[1]);
    assert.equal(+a[2], Math.min(+r[2], +a[3] - 1));
    assert.equal(bytes.length, +a[2] - a[1] + 1);
    assert.equal(versions.get(url) ?? meta.etag, meta.etag);
    versions.set(url, meta.etag);
  }
  if (!existsSync(file)) {
    const bin = join(archive, meta.sha256 + '.bin');
    if (!existsSync(bin)) writeFileSync(bin, bytes, { flag: 'wx' });
    else assert.equal(hashPayload(readFileSync(bin)), meta.sha256);
    save(file, meta);
  }
  return { meta, bytes };
}
function acquire(url, range = '') {
  const key = hashPayload(Buffer.from(JSON.stringify([url, range])));
  if (!pending.has(key))
    pending.set(
      key,
      fetchBytes(url, range, key).finally(() => pending.delete(key)),
    );
  return pending.get(key);
}
export async function getJson(url) {
  const { bytes, meta } = await acquire(url);
  return { object: JSON.parse(bytes.toString('utf8')), sha: meta.sha256 };
}
export async function openBand(url, refs) {
  const tiff = await fromCustomClient(
    {
      url,
      async request({ headers }) {
        const { meta, bytes } = await acquire(url, headers.Range);
        refs.add(meta.sha256);
        return {
          status: 206,
          ok: true,
          getData: async () => Uint8Array.from(bytes).buffer,
          getHeader: (n) =>
            n === 'content-range' ? meta.contentRange : 'image/tiff',
        };
      },
    },
    { blockSize: 65536, cacheSize: 128 },
  );
  return tiff.getImage();
}
export function persist(file, obj) {
  if (existsSync(file)) assert.deepEqual(readJson(file), obj);
  else save(file, obj);
}
