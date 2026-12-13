import { randomBytes, randomInt } from 'node:crypto';
import { join } from 'node:path';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { dir, items } from './data.mjs';
import { views } from './evidence.mjs';
import { readJson, save } from '../archive.mjs';

const folder = join(dir, 'review');
mkdirSync(folder, { recursive: true });
const template = readFileSync(join(import.meta.dirname, 'packet.html'), 'utf8');
new Script(template.split('<script>')[1].split('</script>')[0]);
const privateFile = join(dir, 'custodian.json');
if (!existsSync(privateFile)) {
  const vault = {};
  for (const group of ['A', 'B']) {
    const ids = items.map((x) => x.id);
    const key = {};
    while (ids.length)
      key['U' + randomBytes(7).toString('hex')] = ids.splice(
        randomInt(ids.length),
        1,
      )[0];
    vault[group] = { code: group + '-' + randomBytes(6).toString('hex'), key };
  }
  writeFileSync(privateFile, JSON.stringify(vault, null, 2), {
    mode: 0o600,
    flag: 'wx',
  });
}
for (const [group, { code, key }] of Object.entries(readJson(privateFile))) {
  const rows = {},
    lookup = {};
  for (const [unit, id] of Object.entries(key)) {
    const images = views(id);
    assert.ok(images.length === 37);
    rows[unit] = images.map(({ date, source, dx, n, pixels, ring }) => ({
      date,
      source,
      dx,
      n,
      pixels,
      ring,
    }));
    lookup[unit] = images.map(({ date, source }) => ({ date, source }));
  }
  const payload = JSON.stringify({ code, rows });
  assert.doesNotMatch(
    payload,
    /H\d\d|className|priority|PRODES|MapBiomas|Marco|DETER|JRC|JADE|coordinates|\.blob\./,
  );
  const document = template.replace('@@DATA@@', payload);
  const file = join(folder, 'Reader-' + group + '.html');
  if (existsSync(file)) assert.equal(readFileSync(file, 'utf8'), document);
  else writeFileSync(file, document, { flag: 'wx' });
  const timestamps = join(dir, 'dates-' + group + '.json');
  if (!existsSync(timestamps)) save(timestamps, lookup);
}
