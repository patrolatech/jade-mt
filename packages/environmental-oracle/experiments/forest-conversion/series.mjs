import process from 'node:process';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { json } from './archive.mjs';
export async function history([lon, lat]) {
  const url =
    'https://data.inpe.br/bdc/wlts/v1/trajectory?latitude=' +
    lat +
    '&longitude=' +
    lon +
    '&collections=mapbiomas-v11&start_date=1985';
  const { meta, value } = await json(url);
  assert.equal(value.query.latitude, lat);
  assert.equal(value.query.longitude, lon);
  const years = {};
  for (const row of value.result.trajectory) {
    assert.equal(row.collection, 'mapbiomas-v11');
    assert.ok(/^\d{4}$/.test(row.date) && !(row.date in years));
    years[row.date] = row.class;
  }
  if (process.argv.includes('--acquire')) await delay(120);
  return { point: [lon, lat], sha256: meta.sha256, years };
}
export function points([x, y]) {
  const result = [];
  for (const dy of [1, 0, -1])
    for (const dx of [-1, 0, 1])
      result.push([
        Number((x + dx / 3000).toFixed(9)),
        Number((y + dy / 3000).toFixed(9)),
      ]);
  return result;
}
