import assert from 'node:assert/strict';
import { join, relative } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { hashPayload } from '../../../../evidence/dist/index.js';
import { readJson, digest, root } from '../archive.mjs';
import { dir, writeResult } from './data.mjs';

const folder = join(dir, 'raw');
const inputs = new Set();
let n = 0,
  bytes = 0;
for (const name of readdirSync(folder).filter((s) => s.endsWith('.json'))) {
  const path = join(folder, name);
  const m = readJson(path);
  assert.equal(
    name,
    hashPayload(Buffer.from(JSON.stringify([m.url, m.range]))) + '.json',
  );
  assert.match(m.sha256, /^[a-f0-9]{64}$/);
  assert.ok(!m.url.includes('sig='));
  const raw = join(folder, m.sha256 + '.bin'),
    body = readFileSync(raw);
  assert.equal(hashPayload(body), m.sha256);
  assert.equal(body.length, m.size);
  inputs.add(path);
  inputs.add(raw);
  n++;
  bytes += m.size;
}
for (const f of readdirSync(dir)) {
  if (
    /^(?:[HR]\d\d-.*|extra|radar|frames|early|wlts|sites-utm|grids|change|geometries)\.json$/.test(
      f,
    )
  )
    inputs.add(join(dir, f));
}
const index = [];
for (const path of [...inputs].sort())
  index.push((await digest(path)) + '  ' + relative(root, path));
writeResult(join(dir, 'validation-inputs.sha256'), index.join('\n') + '\n');
console.log(
  n,
  'requests,',
  bytes,
  'bytes,',
  index.length,
  'objects, ledger SHA-256:',
  await digest(join(dir, 'validation-inputs.sha256')),
);
