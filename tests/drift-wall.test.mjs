import test from 'node:test';
import assert from 'node:assert/strict';
import { buildColumns, columnFactor, cycleOffset } from '../src/lib/drift-wall.js';

test('empty and single-note walls do not invent demonstration tiles', () => {
  assert.deepEqual(buildColumns([], 5), []);
  const note = { id: 'only', image: '/cover.webp' };
  assert.deepEqual(buildColumns([note], 5), [[{ item: note, index: 0 }]]);
});

test('all notes occur once in the logical columns, including shared covers', () => {
  const items = Array.from({ length: 21 }, (_, index) => ({ id: String(index), image: '/same.webp' }));
  const columns = buildColumns(items, 5);
  assert.equal(columns.length, 5);
  assert.deepEqual(columns.flat().map(slot => slot.index).sort((a, b) => a - b), items.map((_, i) => i));
  for (const column of columns) for (const slot of column) assert.equal(slot.item, items[slot.index]);
  assert.equal(buildColumns(items, 0).length, 1);
  assert.equal(buildColumns(items, 100).length, 12);
});

test('opposite drift directions wrap without negative offsets or resume jumps', () => {
  for (const velocity of [-400, -42, 0, 42, 400]) {
    let offset = 75;
    for (let i = 0; i < 1000; i++) {
      offset = cycleOffset(offset, velocity, .05, 150);
      assert.ok(offset >= 0 && offset < 150);
    }
    assert.equal(cycleOffset(offset, velocity, 0, 150), offset);
  }
  assert.equal(cycleOffset(0, 42, .05, 0), 0);
});

test('column speed variance remains bounded and never reverses its intended direction', () => {
  for (let i = 0; i < 12; i++) {
    assert.equal(columnFactor(i, 0), 1);
    const factor = columnFactor(i, .45);
    assert.ok(factor >= .55 && factor <= 1.45);
  }
});
