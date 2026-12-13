import assert from 'node:assert/strict';
import console from 'node:console';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { openSpatial, inspectPilot } from './spatial.mjs';
import { bbox, data, readJson, save } from './archive.mjs';
import { points } from './series.mjs';

export function region([lon, lat]) {
  const x = Math.round(lon * 12000),
    y = Math.round(lat * 12000);
  const ring = [
    [-6, -6],
    [6, -6],
    [6, 6],
    [-6, 6],
    [-6, -6],
  ].map(([i, j]) => [(x + i) / 12000, (y + j) / 12000]);
  return { type: 'Polygon', coordinates: [ring] };
}

export async function measure(db, item, marco) {
  const { parent, center } = item;
  const geometry = region(center);
  const [west, south, east, north] = bbox[parent];
  for (const [x, y] of geometry.coordinates[0])
    assert.ok(x > west && x < east && y > south && y < north);
  await db.repo.validateProperty(geometry);
  const args = [
    JSON.stringify(geometry),
    parent,
    marco,
    JSON.stringify(points(center)),
  ];
  const features = await db.query(
    `with roi as (select ST_GeomFromGeoJSON($1::jsonb) g),
 points as (select (ord-1)::integer n,ST_SetSRID(ST_Point((p->>0)::float,(p->>1)::float),4326) pt
 from jsonb_array_elements($4::jsonb) with ordinality as v(p,ord)),
 candidates as materialized (
 select kind,id,attr,case when ST_IsValid(geom) then ST_Intersection(geom,g) end clip,
 case when not ST_IsValid(geom) then ST_IsValidReason(geom) end issue
 from input_features,roi where parent=$2 and (kind='MARCO')=$3::boolean and geom && g)
 select kind,id,attr,issue,ST_Area(clip::geography) as area,
 case when issue is null then ST_AsGeoJSON(clip,15)::json end geometry,
 case when issue is null then array(select n from points where ST_Contains(clip,pt) order by n) end samples
 from candidates where issue is not null or not ST_IsEmpty(clip) order by kind,id`,
    args,
  );
  const area = (
    await db.query(
      'select ST_Area(ST_GeomFromGeoJSON($1::jsonb)::geography) as m2',
      [args[0]],
    )
  )[0].m2;
  for (const f of features) {
    if (f.issue) {
      assert.equal(f.area, null);
      assert.equal(f.samples, null);
    } else {
      assert.ok(Number.isFinite(f.area) && f.area >= 0);
      assert.ok(
        f.samples.every((n) => Number.isInteger(n) && n >= 0 && n < 9),
        'Invalid point index',
      );
    }
  }
  return { geometry, area, features };
}

export async function projected(db, item) {
  const [row] = await db.query(
    `
 select ST_X(p) x,ST_Y(p) y from
 (select ST_Transform(ST_SetSRID(ST_Point($1,$2),4326),32721) p) a`,
    item.center,
  );
  return [row.x, row.y];
}

export const cases = readJson(join(import.meta.dirname, 'cases.json'));
export async function prepare() {
  const db = await openSpatial();
  try {
    const result = await inspectPilot(db);
    const path = join(data, 'pilot-comparison.json');
    if (!existsSync(path)) save(path, result);
    else assert.deepEqual(readJson(path).windows, result.windows);
    const seeds = {};
    for (const item of cases) {
      if (item.seed)
        assert.deepEqual(
          result.windows[item.parent].find((r) => r.id === item.seed)?.point,
          item.center,
        );
      seeds[item.id] = await projected(db, item);
      const a = await measure(db, item, false),
        b = await measure(db, item, true);
      console.log(
        item.id,
        a.features.map((f) => [
          f.kind,
          f.attr.sourceAttributes.className,
          f.samples?.length ?? 'invalid',
        ]),
        b.features.length,
      );
    }
    const crs = join(data, 'utm21s.json');
    if (existsSync(crs)) assert.deepEqual(readJson(crs), seeds);
    else save(crs, seeds);
  } finally {
    await db.close();
  }
}
