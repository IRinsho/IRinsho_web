import test from 'node:test';
import assert from 'node:assert/strict';
import { damp, driftStep, rowParallax, tileLayout, wrap } from '../src/lib/grid-motion.js';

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

test('each wrap contains whole image sequences with room on both sides', () => {
  for (const [width, height, rows] of [[390, 340, 3], [720, 560, 4], [1400, 600, 4]]) {
    const layout = tileLayout({ width, height, rows, sequenceLength: 5 });
    assert.equal(layout.count % 5, 0);
    assert.ok(layout.period > layout.planeWidth + layout.step);
    // Across either wrap point, image identities and their in-tile position agree.
    for (const offset of [-layout.period - .01, -.01, 0, .01, layout.period + .01]) {
      const x = -layout.period + wrap(offset, layout.period);
      assert.ok(x <= 0 && x >= -layout.period);
      assert.ok(x + layout.period * 3 > layout.planeWidth);
      assert.ok(Math.abs(wrap(offset + layout.period, layout.period) - wrap(offset, layout.period)) < 1e-8);
    }
  }
});

test('inertia settles equally at 30, 60 and 120 Hz without overshooting', () => {
  const settled = [30, 60, 120].map(fps => {
    let value = 0;
    for (let i = 0; i < fps; i++) {
      value = damp(value, 100, 1 / fps, .48);
      assert.ok(value >= 0 && value <= 100);
    }
    return value;
  });
  assert.ok(Math.max(...settled) - Math.min(...settled) < 1e-8);
  assert.equal(damp(40, 0, 0), 40);
  assert.equal(damp(40, 0, -1), 40);
  assert.equal(driftStep(40, 20, 'left', -1, 200), 40);
});
