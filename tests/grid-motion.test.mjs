import test from 'node:test';
import assert from 'node:assert/strict';
import { driftStep, rowParallax, tileLayout, wrap } from '../src/lib/grid-motion.js';

test('layout covers a tilted viewport with four rows', () => {
  const layout = tileLayout({ width: 720, height: 560 });
  assert.equal(layout.rows, 4);
  assert.ok(layout.planeWidth > 720);
  assert.ok(layout.planeHeight > 560);
  assert.ok(layout.count >= 2);
  assert.equal(layout.period, layout.count * layout.step);
});

test('drift wraps both directions without negative values', () => {
  for (const direction of ['left', 'right']) {
    let offset = 0;
    for (let i = 0; i < 500; i++) {
      offset = driftStep(offset, 20, direction, .05, 420);
      assert.ok(offset >= 0 && offset < 420);
    }
  }
  assert.equal(wrap(0, 0), 0);
});

test('adjacent rows receive opposing pointer parallax', () => {
  assert.ok(rowParallax(0, .5, .4, 200) > 0);
  assert.ok(rowParallax(1, .5, .4, 200) < 0);
  assert.equal(rowParallax(0, 0, .4, 200), 0);
});
