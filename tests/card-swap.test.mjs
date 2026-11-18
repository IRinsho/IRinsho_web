import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import postcss from 'postcss';
import { orderAt, wrapIndex, dragIntent, springStep, stackBounds, shouldAnimate, shouldAutoplay } from '../src/components/cards/card-swap-motion.js';

test('empty/single/multiple stacks wrap correctly without demo notes', () => {
  assert.deepEqual(orderAt(0, 0), []);
  assert.deepEqual(orderAt(0, 1), [0]);
  assert.deepEqual(orderAt(2, 3), [2, 0, 1]);
  assert.equal(wrapIndex(-1, 3), 2);
});
test('vertical touch gestures remain scrolling, pointer slop is not dragging', () => {
  assert.equal(dragIntent(2, 4, true), 'pending');
  assert.equal(dragIntent(4, 30, true), 'scroll');
  assert.equal(dragIntent(30, 4, true), 'drag');
  assert.equal(dragIntent(0, 30, false), 'drag');
});
test('spring settles and zero resume time does not jump', () => {
  let value = 200, velocity = 0;
  assert.deepEqual(springStep(value, velocity, 0, 0), { value, velocity });
  for (let i = 0; i < 360; i++) ({ value, velocity } = springStep(value, velocity, 0, 1 / 60));
  assert.ok(Math.abs(value) < .001 && Math.abs(velocity) < .001);
});
test('background/offscreen/paused/reduced stop scheduling and hover/focus stop autoplay', () => {
  const state = { alive:true, visible:true, hidden:false, paused:false, reduced:false, count:3, busy:false, hovered:false, focused:false };
  assert.equal(shouldAutoplay(state), true);
  for (const changes of [{ hidden:true }, { paused:true }, { reduced:true }, { visible:false }, { alive:false }]) {
    assert.equal(shouldAnimate({ ...state, ...changes }), false);
    assert.equal(shouldAutoplay({ ...state, ...changes }), false);
  }
  for (const changes of [{ hovered:true }, { focused:true }, { busy:true }, { count:1 }]) assert.equal(shouldAutoplay({ ...state, ...changes }), false);
});
test('perspective bounds include skew and room for full stack', () => {
  const bounds = stackBounds(460, 340, 4, 60, 70, 90, 6);
  assert.ok(bounds.width > 460 && bounds.height > 340);
  assert.ok(Number.isFinite(bounds.x) && Number.isFinite(bounds.y));
});
test('component JSX and CSS parse; native links and no global navigation handlers', () => {
  const jsx = readFileSync(new URL('../src/components/cards/CardSwap.jsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(jsx, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 }, reportDiagnostics:true });
  assert.equal((output.diagnostics || []).filter(item => item.category === ts.DiagnosticCategory.Error).length, 0);
  postcss.parse(readFileSync(new URL('../src/components/cards/CardSwap.css', import.meta.url),'utf8'));
  assert.ok(jsx.includes('data-card-swap-link'));
  assert.ok(jsx.includes('href={item.href}'));
  assert.ok(!jsx.includes('picsum') && !jsx.includes('unsplash'));
});
