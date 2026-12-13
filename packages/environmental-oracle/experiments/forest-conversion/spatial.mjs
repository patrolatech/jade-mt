import { Buffer } from 'node:buffer';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { URL } from 'node:url';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { createDatabasePool, PostgisGeometryRepository } from '@jade/database';
import { TerraBrasilisSource } from '../../dist/index.js';
import { hashPayload } from '../../../evidence/dist/index.js';
import { data, pilot, bbox, readJson } from './archive.mjs';

export function gpkgWkb(value) {
  const bytes = Buffer.from(value);
  assert.equal(bytes.toString('ascii', 0, 2), 'GP');
  assert.equal(bytes[2], 0);
  const flags = bytes[3];
  assert.equal(flags & 0xf0, 0, 'Empty or extended geometry');
  assert.equal(flags & 1 ? bytes.readInt32LE(4) : bytes.readInt32BE(4), 4674);
  const length = [0, 32, 48, 48, 64][(flags >> 1) & 7];
  assert.ok(length !== undefined && bytes.length > 8 + length);
  return bytes.subarray(8 + length);
}

async function events(id) {
  const folder = join(pilot, id);
  const input = readJson(join(folder, 'request.json'));
  const archived = readJson(join(folder, 'result.json'));
  const pages = archived.sources.flatMap((s) => s.pages);
  const source = new TerraBrasilisSource({
    fetch: async (url, opts) => {
      const page = pages.find(
        (p) =>
          p.requestUrl === String(url) &&
          p.method === opts.method &&
          p.requestBody === opts.body,
      );
      assert.ok(page, 'Unarchived WFS request');
      const bytes = readFileSync(join(folder, page.payloadHash + '.json'));
      assert.equal(hashPayload(bytes), page.payloadHash);
      return new globalThis.Response(bytes);
    },
  });
  const result = await source.fetchEvents({
    geometry: input.geometry,
    cutoffDate: new Date(input.cutoffDate),
  });
  assert.equal(result.events.length, archived.eventsFound);
  return { pages, events: result.events };
}

export async function openSpatial() {
  const url = process.env.DATABASE_URL;
  assert.ok(
    url && ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
    'Use local PostGIS',
  );
  const pool = createDatabasePool(url);
  const repo = new PostgisGeometryRepository(pool);
  const conn = await pool.connect();
  const query = async (sql, args = []) => (await conn.query(sql, args)).rows;
  const close = async () => {
    conn.release();
    await pool.end();
  };
  try {
    const versions = (await query('select postgis_full_version() version'))[0]
      .version;
    const pages = {},
      layers = {},
      times = {};
    await query(
      'create temp table input_features(parent text, kind text, id text, attr jsonb, geom geometry(Geometry,4326))',
    );
    const gpkg = new DatabaseSync(
      join(data, 'marco_biome_amazonia_v20261119.gpkg'),
      { readOnly: true },
    );
    try {
      const names = gpkg
        .prepare(
          "select table_name from gpkg_geometry_columns where srs_id=4674 and column_name='geom' order by table_name",
        )
        .all();
      assert.equal(names.length, 8);
      for (const [id, rect] of Object.entries(bbox)) {
        const t0 = performance.now();
        const archive = await events(id);
        pages[id] = archive.pages;
        await query(
          `insert into input_features select $1, x->>'dataset',x->>'id', x-'geometry', ST_GeomFromGeoJSON(x->'geometry') from jsonb_array_elements($2::jsonb) x`,
          [id, JSON.stringify(archive.events)],
        );
        const t1 = performance.now();
        layers[id] = {};
        const [native] = await query(
          `select ST_XMin(g) west,ST_YMin(g) south,ST_XMax(g) east,ST_YMax(g) north
   from (select ST_Transform(ST_MakeEnvelope($1,$2,$3,$4,4326),4674) g) s`,
          rect,
        );
        const extent = [native.west, native.south, native.east, native.north];
        for (const { table_name: table } of names) {
          assert.match(table, /^[a-z0-9_]+$/);
          const rows = gpkg
            .prepare(
              'select * from ' +
                table +
                ' where fid in (select id from rtree_' +
                table +
                '_geom where maxx>=? and maxy>=? and minx<=? and miny<=?) order by fid',
            )
            .all(...extent);
          layers[id][table] = rows.length;
          for (const { geom, ...attr } of rows) {
            await query(
              `insert into input_features values ($1,'MARCO',$2,$3::jsonb,ST_Transform(ST_GeomFromWKB($4,4674),4326))`,
              [id, table + ':' + attr.fid, JSON.stringify(attr), gpkgWkb(geom)],
            );
          }
        }
        times[id] = { wfsMs: t1 - t0, marcoMs: performance.now() - t1 };
      }
    } finally {
      gpkg.close();
    }
    await query('create index on input_features using gist (geom)');
    await query('analyze input_features');
    return { query, repo, versions, pages, layers, times, close };
  } catch (error) {
    await close();
    throw error;
  }
}

// Invalid shapes are reported individually, never repaired, clipped or assigned area zero.
export async function inspectPilot(db) {
  const output = { versions: db.versions, layers: db.layers, windows: {} };
  for (const [id, rect] of Object.entries(bbox)) {
    const args = [id, ...rect];
    const rows = await db.query(
      `with roi as (select ST_MakeEnvelope($2,$3,$4,$5,4326) g),
 candidates as materialized (
 select kind,id,attr,ST_IsValid(geom) valid,
 case when ST_IsValid(geom) then ST_Intersection(geom,roi.g) end g
 from input_features,roi where parent=$1),
 hits as materialized (
 select p.id, m.id mid, m.attr->>'def_prodes' flag,ST_Intersection(p.g,m.g) g
 from candidates p join candidates m on m.kind='MARCO' and p.g && m.g
 where p.kind='PRODES' and (p.attr->'sourceAttributes'->>'reportingYear')::int>2020)
 select kind,id,valid,attr->>'observedAt' obs,
 coalesce(attr->'sourceAttributes'->>'className',attr->>'class_name') label,
 (attr->'sourceAttributes'->>'reportingYear')::int as "year",attr->>'def_prodes' flag,
 ST_Area(c.g::geography) area,
 case when ST_Area(c.g)>0 then ST_AsGeoJSON(ST_PointOnSurface(c.g),9)::json->'coordinates' end point,
 (select json_agg(json_build_object('id',mid,'flag',h.flag,'area',ST_Area(h.g::geography),
 'point',ST_AsGeoJSON(ST_PointOnSurface(h.g),9)::json->'coordinates') order by mid)
 from hits h where h.id=c.id and ST_Area(h.g)>0) as "overlaps"
 from candidates c order by kind,id`,
      args,
    );
    output.windows[id] = rows;
  }
  return output;
}
