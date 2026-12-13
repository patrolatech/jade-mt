import console from 'node:console';
import { join } from 'node:path';
import { data, readJson } from './archive.mjs';
import { scenes } from './sentinel.mjs';
const cases = readJson(join(import.meta.dirname, 'cases.json'));
for (const item of cases) {
  const observations = await scenes(item);
  console.log(
    item.id,
    observations.map((x) => x.scene + '=' + x.scl.center).join(' '),
  );
}
console.log('UTM source', join(data, 'utm21s.json'));
