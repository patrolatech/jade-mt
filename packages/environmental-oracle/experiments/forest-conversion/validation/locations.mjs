import { join } from 'node:path';
import { openSpatial } from '../spatial.mjs';
import { points } from '../series.mjs';
import { items, dir, persist } from './data.mjs';
const db = await openSpatial();
try {
  const coords = {};
  for (const { id, center } of items) {
    const records = await db.query(
      `select ST_X(pt) x,ST_Y(pt) y from
  (select n,ST_Transform(ST_SetSRID(ST_Point((v->>0)::float8,(v->>1)::float8),4326),32721) pt
   from jsonb_array_elements($1::jsonb) with ordinality as t(v,n)) a order by n`,
      [JSON.stringify(points(center))],
    );
    coords[id] = records.map((r) => [r.x, r.y]);
  }
  persist(join(dir, 'sites-utm.json'), coords);
} finally {
  await db.close();
}
