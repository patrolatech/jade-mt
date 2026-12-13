import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goodLandsat, inside, ratio, median } from './evidence.mjs';
test('masks fill, dilated cloud, cirrus, cloud, shadow, snow and saturation', () => {
  for (let bit = 0; bit < 6; bit++)
    assert.equal(goodLandsat(1 << bit, 0), false);
  assert.equal(goodLandsat(64, 1), false);
  assert.equal(goodLandsat(64, 0), true);
  assert.equal(goodLandsat(undefined, 0), false);
});
test('missing evidence never becomes a zero index', () => {
  assert.equal(median([undefined, null, NaN]), null);
  assert.equal(median([1, 3, 2, 4]), 2.5);
  assert.equal(ratio(0, 0), null);
  assert.equal(ratio(-1, 2), null);
  assert.equal(ratio(3, 1), 0.5);
});
test('select centers in the real quadrilateral instead of all cells in its envelope', () => {
  const roi = [
    [2, 0],
    [4, 2],
    [2, 4],
    [0, 2],
    [2, 0],
  ];
  assert.equal(inside([1.5, 2.5], roi), true);
  assert.equal(inside([0.5, 0.5], roi), false);
});
