import console from 'node:console';
import { join } from 'node:path';
import { readJson, bbox, json } from './archive.mjs';
import { history, points } from './series.mjs';
import { searchURL, years } from './sentinel.mjs';

const cases = readJson(join(import.meta.dirname, 'cases.json'));
for (const parent of Object.keys(bbox)) {
  for (const year of years) {
    const url = searchURL(parent, year);
    const { value } = await json(url);
    console.log(parent, year, value.features.length, [
      ...new Set(value.features.map((f) => f.properties['grid:code'])),
    ]);
  }
}
for (const item of cases) {
  const queries = [];
  for (const point of points(item.center)) queries.push(await history(point));
  console.log(item.id, queries.length);
}
