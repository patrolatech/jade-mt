import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import assert from 'node:assert/strict';
import console from 'node:console';
import process from 'node:process';
import { items, getJson, dir, persist } from './data.mjs';
import { points } from '../series.mjs';
const observations = [];
for (const item of items) {
  for (const [index, [x, y]] of points(item.center).entries()) {
    const { object, sha } = await getJson(
      'https://data.inpe.br/bdc/wlts/v1/trajectory?latitude=' +
        y +
        '&longitude=' +
        x +
        '&collections=terraclass_amazonia,lapig_areas_pastagem&start_date=2016',
    );
    assert.equal(object.query.longitude, x);
    assert.equal(object.query.latitude, y);
    observations.push({
      id: item.id,
      index,
      x,
      y,
      sha,
      records: object.result.trajectory,
    });
    if (process.argv.includes('--acquire')) await pause(150);
  }
  console.log(
    item.id,
    observations.at(-5).records.map((r) => r.date + ' ' + r.class),
  );
}
persist(join(dir, 'wlts.json'), observations);
