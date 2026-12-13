import { readJson } from '../archive.mjs';
import { dir, original, items } from './data.mjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
let geo;
export function inside([x, y], ring) {
  let flag = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1],
      [c, d] = ring[i];
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) flag = !flag;
  }
  return flag;
}

export function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
}
export const goodLandsat = (qa, saturation) =>
  Number.isInteger(qa) && qa >= 0 && (qa & 63) === 0 && saturation === 0;
export function ratio(a, b) {
  if (!(a >= 0 && b >= 0 && a + b > 0)) return null;
  return (a - b) / (a + b);
}

function frame(id, source, date, transform, window, n, epsg) {
  geo ??= readJson(join(dir, 'grids.json'));
  const [dx, , x, , , y] = transform;
  const west = x + dx * window[0],
    north = y - dx * window[1] + (epsg === 32621 ? 10000000 : 0);
  const ring = geo[id].roi.shape.coordinates[0].map(([u, v]) => [
    (u - west) / dx,
    (north - v) / dx,
  ]);
  const indices = Array.from({ length: n * n }, (_, i) => i).filter((i) =>
    inside([(i % n) + 0.5, Math.floor(i / n) + 0.5], ring),
  );
  return { source, date: date.slice(0, 10), n, dx, ring, indices };
}

export function landsat(id, f) {
  const a = frame(id, 'L8/9', f.datetime, f.transform, f.window, 31, f.epsg);
  const {
    red,
    nir08: nir,
    swir22: swir,
    qa_pixel: qa,
    qa_radsat: sat,
  } = f.bands;
  const sr = (b, i) => b.dn[i] * b.band.scale + b.band.offset;
  const ndvi = [],
    nbr = [];
  a.pixels = red.dn.map((_, i) => {
    if (
      !goodLandsat(qa.dn[i], sat.dn[i]) ||
      [red, nir, swir].some((b) => b.dn[i] === b.band.nodata)
    )
      return null;
    const v = [sr(swir, i), sr(nir, i), sr(red, i)];
    if (v.some((x) => !Number.isFinite(x) || x < 0 || x > 1)) return null;
    if (a.indices.includes(i)) {
      ndvi.push(ratio(v[1], v[2]));
      nbr.push(ratio(v[1], v[0]));
    }
    return v.map((x) => +x.toFixed(6));
  });
  return { ...a, ndvi: median(ndvi), nbr: median(nbr) };
}

export function radar(id, f) {
  const { window, values } = f.crops[id];
  const a = frame(id, 'S1 VH', f.datetime, f.transform, window, 41, 32721);
  a.pixels = values.map((x) => (x !== f.band.nodata && x > 0 ? [x] : null));
  return { ...a, vh: median(a.indices.map((i) => a.pixels[i]?.[0])) };
}

export function optical(id, f, extra) {
  const { red, nir, scl, swir22: swir } = extra ? f.bands : f;
  const n = red.window[2] - red.window[0];
  const a = frame(id, 'S2', f.datetime, red.transform, red.window, n, 32721);
  const classes = [];
  a.pixels = red.pixels.map((r, i) => {
    const u = red.window[0] + (i % n),
      v = red.window[1] + Math.floor(i / n);
    const x = red.transform[2] + (u + 0.5) * 10,
      y = red.transform[5] - (v + 0.5) * 10;
    const at20 = (b) => {
      const col = Math.floor((x - b.transform[2]) / 20) - b.window[0];
      const row = Math.floor((b.transform[5] - y) / 20) - b.window[1];
      const width = b.window[2] - b.window[0];
      return col >= 0 &&
        row >= 0 &&
        col < width &&
        row < b.window[3] - b.window[1]
        ? b.pixels[row * width + col]
        : null;
    };
    const label = at20(scl);
    if (a.indices.includes(i)) classes.push(label);
    if (![4, 5, 6].includes(label) || !r || !nir.pixels[i]) return null;
    return extra ? [at20(swir), nir.pixels[i], r] : [nir.pixels[i], r];
  });
  return {
    ...a,
    extra,
    vegetated: classes.filter((v) => v === 4).length,
    notVegetated: classes.filter((v) => v === 5).length,
    water: classes.filter((v) => v === 6).length,
  };
}
export function views(id, extra = false) {
  const parent = items.find((x) => x.id === id).parent;
  const frames = [];
  const get = (name) => readJson(join(dir, name + '.json'));
  for (const series of ['early', 'frames'])
    for (const scene of get(series)[id])
      frames.push(landsat(id, get(id + '-' + scene)));
  for (const scene of get('radar')[parent])
    frames.push(radar(id, get(parent + '-' + scene)));
  for (const f of original(id).images) frames.push(optical(id, f, false));
  if (extra && existsSync(join(dir, 'extra.json')))
    for (const scene of get('extra')[id] ?? [])
      frames.push(optical(id, get(id + '-' + scene), true));
  return frames.sort(
    (a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source),
  );
}
