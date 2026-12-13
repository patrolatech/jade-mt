import { join } from 'node:path';
import assert from 'node:assert/strict';
import console from 'node:console';
import { openSpatial, inspectPilot } from '../spatial.mjs';
import { data, readJson, bbox } from '../archive.mjs';
import { dir, original, items, csv, persist } from './data.mjs';

const db = await openSpatial();
const events = [],
  pairs = [],
  rejected = [],
  grids = {},
  sampling = [],
  polygons = {};
const old = readJson(join(data, 'pilot-comparison.json'));
try {
  assert.deepEqual((await inspectPilot(db)).windows, old.windows);
  for (const [parent, extent] of Object.entries(bbox)) {
    const sql = `with windowed as materialized (
  select kind,id,attr,ST_IsValid(geom) valid,ST_IsValidReason(geom) reason,
  case when ST_IsValid(geom) then ST_Intersection(geom,ST_MakeEnvelope($2,$3,$4,$5,4326)) end g
  from input_features where parent=$1),
  p as materialized (select * from windowed where kind='PRODES' and (attr->'sourceAttributes'->>'reportingYear')::int>2020),
  m as materialized (select * from windowed where kind='MARCO')
  select p.id,p.attr,p.valid,p.reason,ST_Area(p.g::geography) area,ST_AsGeoJSON(p.g,15)::json shape,
   (select count(*) from m where not valid) bad,
   (select json_agg(json_build_object('id',m.id,'attr',m.attr,
      'area',ST_Area(m.g::geography),'intersection',ST_Area(ST_Intersection(p.g,m.g)::geography),
      'geometry',ST_AsGeoJSON(m.g,15)::json) order by m.id)
    from m where m.g && p.g and ST_Intersects(p.g,m.g) and ST_Area(ST_Intersection(p.g,m.g))>0) hits,
    (select json_agg(json_build_object('scope',scope,'m2',ST_Area(ST_Intersection(p.g,mask)::geography),
     'covers',ST_Covers(mask,p.g),'remaining',ST_Area(ST_Difference(p.g,mask)::geography)) order by scope)
     from (select scope,ST_UnaryUnion(ST_Collect(m.g order by m.id)) mask
       from m cross join (values('complement'),('all')) n(scope)
       where m.g && p.g and (scope='all' or m.attr->>'class_name'='m2020')
       group by scope) v where ST_Intersects(p.g,mask)) masks
   from p order by p.id`;
    const rows = await db.query(sql, [parent, ...extent]);
    polygons[parent] = rows;
    for (const r of rows) {
      assert.equal(+r.bad, 0, 'Invalid reference geometry, review the mask');
      const a = r.attr.sourceAttributes;
      if (!r.valid) {
        assert.equal(r.area, null);
        rejected.push({ parent, id: r.id, reason: r.reason, area: null });
        continue;
      }
      const v1 = old.windows[parent].find((w) => w.id === r.id);
      assert.equal(v1.area, r.area);
      assert.deepEqual(
        (r.hits ?? []).map((x) => [x.id, x.intersection]),
        (v1.overlaps ?? []).map((x) => [x.id, x.area]),
      );
      const event = {
        parent,
        id: r.id,
        year: a.reportingYear,
        observed: r.attr.observedAt,
        areaM2: r.area,
      };
      for (const hit of r.hits ?? []) {
        pairs.push({
          ...event,
          mask: hit.id,
          maskClass: hit.attr.class_name,
          reference: hit.attr.year,
          sceneField: hit.attr.image_date,
          defProdes: hit.attr.def_prodes,
          maskAreaM2: hit.area,
          intersectionM2: hit.intersection,
          pct: (hit.intersection / r.area) * 100,
        });
      }
      for (const scope of ['complement', 'all']) {
        const m = r.masks?.find((v) => v.scope === scope);
        const area = m?.m2 ?? 0;
        event[scope + 'M2'] = area;
        event[scope + 'Pct'] = (area / r.area) * 100;
        event[scope + 'Relation'] = m?.covers
          ? 'integral'
          : area > 0
            ? 'parcial'
            : 'sem área comum';
        event[scope + 'OutsideM2'] = m?.remaining ?? r.area;
      }
      event.reference = 'até 2020-12-31';
      event.inference =
        event.complementM2 > 0
          ? 'rever cronologia na parte coincidente'
          : event.allM2 > 0
            ? 'rever outra camada histórica'
            : 'sem coincidência observada';
      event.limits =
        'recorte do piloto, sem data de conversão ou correção posicional';
      events.push(event);
    }
  }
  for (const { id, center } of items) {
    const d = original(id);
    const [west, south] = d.vectors.geometry.coordinates[0][0];
    const [east, north] = d.vectors.geometry.coordinates[0][2];
    const [roi] = await db.query(
      `select ST_AsGeoJSON(ST_Transform(ST_GeomFromGeoJSON($1::jsonb),32721),8)::json shape,
  ST_AsGeoJSON(ST_Transform(ST_SetSRID(ST_Point($2,$3),4326),32621),8)::json center`,
      [JSON.stringify(d.vectors.geometry), ...center],
    );
    const xy = readJson(join(data, 'utm21s.json'))[id];
    assert.ok(Math.abs(roi.center.coordinates[1] + 10000000 - xy[1]) < 1e-5);
    const cells = await db.query(
      `with cells as (
    select 12*j+i idx,ST_MakeEnvelope($1::float8+i/12000.0,$2::float8-(j+1)/12000.0,$1::float8+(i+1)/12000.0,$2::float8-j/12000.0,4326) g
    from generate_series(0,11)i,generate_series(0,11)j),
    samples as (select ST_SetSRID(ST_Point((pt->>0)::float,(pt->>1)::float),4326) s from jsonb_array_elements($3::jsonb) pt)
    select idx,ST_Area(g::geography) area,exists(select from samples where ST_Covers(g,s)) hit
    from cells order by idx`,
      [west, north, JSON.stringify(d.annual.map((a) => a.point))],
    );
    assert.equal(cells.length, 144);
    const at = (i, j) => d.forest.grid[(j + 54) * 120 + i + 54];
    const cover = cells.map((c) => at(c.idx % 12, Math.floor(c.idx / 12)));
    assert.equal(
      cover.filter((x) => x === 1).length,
      d.summary.at(-1).forestPixels,
    );
    const shifted = [];
    for (const [sx, sy] of [
      [0, 0],
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const values = d.annual.map(({ point: [x, y] }) =>
        at(
          Math.floor((x - west) * 12000) + sx,
          Math.floor((north - y) * 12000) + sy,
        ),
      );
      if (!sx && !sy) assert.deepEqual(values, d.forest.samples);
      const qualifying = d.summary
        .at(-1)
        .sites.filter(
          (site, i) =>
            values[i] === 1 &&
            site.shifts.some((s) => s.lastForestMap > 2020) &&
            !site.marco.length &&
            site.events.some((e) => e.startsWith('yearly_deforestation.')),
        ).length;
      shifted.push({
        sx,
        sy,
        forest: values.filter(Boolean).length,
        qualifying,
      });
    }
    const prodes = d.vectors.features.filter(
      (f) => f.kind === 'PRODES' && f.area > 0,
    );
    grids[id] = { roi, xy, cover, shifted, west, south, east, north };
    // One cell per sample, using the half-open indexing in the frozen reader.
    // ST_Covers also counts neighbours when the point is on a grid edge.
    const assigned = new Set(
      d.annual.map(
        ({ point: [x, y] }) =>
          (Math.floor((d.forest.meta.north - y) * 12000) -
            Math.round((d.forest.meta.north - north) * 12000)) *
            12 +
          Math.floor((x - d.forest.meta.west) * 12000) -
          Math.round((west - d.forest.meta.west) * 12000),
      ),
    );
    assert.equal(assigned.size, 9);
    assert.deepEqual(
      [...assigned].map((i) => cover[i]),
      d.forest.samples,
    );
    sampling.push({
      id,
      areaM2: d.vectors.area,
      distinctCells: assigned.size,
      closedCellsTouched: cells.filter((c) => c.hit).length,
      forestCells: cover.filter(Boolean).length,
      forestCellsWithoutPoint: cells.filter(
        (c) => !assigned.has(c.idx) && cover[c.idx],
      ).length,
      forestSamples: shifted[0].forest,
      minForest: Math.min(...shifted.map((s) => s.forest)),
      maxForest: Math.max(...shifted.map((s) => s.forest)),
      pattern: shifted[0].qualifying,
      minPattern: Math.min(...shifted.map((s) => s.qualifying)),
      maxPattern: Math.max(...shifted.map((s) => s.qualifying)),
      distinctProdes: prodes.length,
      signalAreaIfOne: prodes.length === 1 ? prodes[0].area : null,
    });
  }
} finally {
  await db.close();
}
assert.equal(events.length, 23);
assert.equal(rejected.length, 7);
assert.equal(events.filter((e) => e.complementM2 > 0).length, 18);
persist(join(dir, 'geometries.json'), polygons);
persist(join(dir, 'grids.json'), grids);
for (const [file, rows] of Object.entries({
  events,
  pairs,
  rejected,
  sampling,
}))
  csv(join(dir, file + '.csv'), rows);
console.log(events.length, pairs.length, sampling.length);
