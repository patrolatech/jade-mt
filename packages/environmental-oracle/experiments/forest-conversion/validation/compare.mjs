// Custodian only. Do not run until both independent reviews have been deposited.
import { join } from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { readJson, digest, save } from '../archive.mjs';
import { dir, csv } from './data.mjs';

const [fileA, fileB] = process.argv.slice(2);
assert.ok(fileA && fileB, 'Two actual independent review files required');
const submitted = [readJson(fileA), readJson(fileB)];
const vault = readJson(join(dir, 'custodian.json'));
const fields = [
  'forest',
  'change',
  'agriculture',
  'incidence',
  'coverage',
  'conclusion',
];
const pairs = {};
for (const [i, label] of ['A', 'B'].entries()) {
  const { reader, packet, answers } = submitted[i];
  const { code, key } = vault[label];
  assert.equal(packet, code);
  assert.ok(reader?.trim());
  assert.deepEqual(Object.keys(answers).sort(), Object.keys(key).sort());
  for (const [unit, record] of Object.entries(answers)) {
    const id = key[unit];
    assert.equal(record.state, 'Revisada');
    assert.ok(record.evidence?.trim() && record.alternatives?.trim());
    for (const k of fields)
      assert.ok(['Sim', 'Não', 'Indeterminado'].includes(record[k]));
    pairs[id] ??= {};
    pairs[id][label] = record;
  }
}
assert.notEqual(submitted[0].reader.trim(), submitted[1].reader.trim());
const location = join(dir, 'submitted');
mkdirSync(location);
const rows = [];
for (const [id, records] of Object.entries(pairs)) {
  for (const field of fields) {
    const a = records.A[field],
      b = records.B[field];
    rows.push({
      id,
      field,
      a,
      b,
      different: a !== b,
      reviewNeeded: a !== b || a === 'Indeterminado',
    });
  }
}
save(join(location, 'originals.json'), {
  sourceDigests: [await digest(fileA), await digest(fileB)],
  pairs,
});
csv(join(location, 'disagreements.csv'), rows);
