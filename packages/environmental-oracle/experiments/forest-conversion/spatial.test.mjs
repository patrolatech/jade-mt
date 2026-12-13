import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { gpkgWkb } from './spatial.mjs';
import { cell } from './sentinel.mjs';
import { region } from './regions.mjs';
import { points } from './series.mjs';

test('preserves WKB bytes after headers of different lengths', () => {
  for (const [type, length] of [
    [0, 0],
    [1, 32],
    [2, 48],
    [3, 48],
    [4, 64],
  ]) {
    const bytes = Buffer.alloc(8 + length + 5);
    bytes.write('GP');
    bytes[3] = 1 + (type << 1);
    bytes.writeInt32LE(4674, 4);
    bytes[8 + length] = 1;
    assert.deepEqual([...gpkgWkb(bytes)], [1, 0, 0, 0, 0]);
    bytes.writeInt32LE(4326, 4);
    assert.throws(() => gpkgWkb(bytes));
    bytes.writeInt32LE(4674, 4);
    bytes[3] = 0x11;
    assert.throws(() => gpkgWkb(bytes));
  }
});
test('nine fixed sample sites remain inside the 12 by 12 cell window', () => {
  const center = [-55.50002, -11.90001];
  const grid = points(center);
  const [[w, s], , [e, n]] = region(center).coordinates[0];
  assert.deepEqual(grid[4], center);
  assert.ok(grid[0][1] > grid[8][1] && grid[0][0] < grid[8][0]);
  assert.ok(grid.every(([x, y]) => x > w && x < e && y > s && y < n));
});
test('UTM pixel indexes follow the grid of each band', () => {
  for (const size of [10, 20]) {
    const asset = { 'proj:transform': [size, 0, 600000, 0, -size, 8800000] };
    assert.deepEqual(
      cell(asset, [600035, 8799989]),
      size === 10 ? [3, 1] : [1, 0],
    );
  }
});
