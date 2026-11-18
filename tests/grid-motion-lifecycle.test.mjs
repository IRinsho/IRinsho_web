import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as math from '../src/lib/grid-motion.js';

const source = readFileSync(new URL('../src/components/GridMotion.astro', import.meta.url), 'utf8');
const script = source.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/import[^;]+;/, '');
const code = ts.transpileModule(script, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
function fixture() {
  const frames = new Map(), spotWrites = [];
  let next = 0, defined, intersection;
  class Node extends EventTarget {
    constructor(children = []) { super(); this.children = children; this.style = { setProperty: (key, value) => { if (key === '--spot') spotWrites.push({ node: this, value: Number(value) }); }, removeProperty() {} }; this.dataset = {}; this.hidden = false; this.classList = { toggle() {} }; }
    cloneNode() { return new Node(); }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return null; }
    setAttribute() {}
  }
  const rows = Array.from({ length: 4 }, () => new Node(Array.from({ length: 6 }, () => new Node())));
  const plane = new Node(); plane.querySelectorAll = () => rows;
  const button = new Node();
  class Root extends Node {
    clientWidth = 700; clientHeight = 620; isConnected = true;
    querySelector(selector) { return selector === 'button' ? button : plane; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 700, height: 620 }; }
  }
  const motion = new Node(), compact = new Node(); motion.matches = compact.matches = false;
  const document = new Node(); document.hidden = false;
  vm.runInNewContext(code, {
    ...math, HTMLElement: Root, AbortController, document, window: new Node(),
    matchMedia: query => query.includes('reduced') ? motion : compact,
    requestAnimationFrame: callback => { frames.set(++next, callback); return next; },
    cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { constructor(callback) { intersection = callback; } observe() {} disconnect() {} },
    customElements: { get() {}, define(_name, ctor) { defined = ctor; } }
  });
  const root = new defined(); root.connectedCallback();
  return { root, button, frames, document, motion, compact, spotWrites, visible: value => intersection([{ isIntersecting: value }]), advance: now => {
    const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(now));
  } };
}

test('grid stops offscreen, hidden, paused and in reduced-motion mode', () => {
  const f = fixture();
  assert.equal(f.frames.size, 0);
  f.visible(true); assert.equal(f.frames.size, 1);
  f.button.dispatchEvent(new Event('click')); assert.equal(f.frames.size, 0);
  f.button.dispatchEvent(new Event('click')); assert.equal(f.frames.size, 1);
  f.document.hidden = true; f.document.dispatchEvent(new Event('visibilitychange')); assert.equal(f.frames.size, 0);
  f.document.hidden = false; f.document.dispatchEvent(new Event('visibilitychange')); assert.equal(f.frames.size, 1);
  f.motion.matches = true; f.motion.dispatchEvent(new Event('change')); assert.equal(f.frames.size, 0);
  f.motion.matches = false; f.motion.dispatchEvent(new Event('change')); assert.equal(f.frames.size, 1);
  f.compact.matches = true; f.compact.dispatchEvent(new Event('change')); assert.equal(f.frames.size, 0);
  f.root.disconnectedCallback();
});

test('grid detaches observers/listeners and reconnects without duplicate schedules', () => {
  const f = fixture();
  f.visible(true); assert.equal(f.frames.size, 1);
  f.root.disconnectedCallback(); assert.equal(f.frames.size, 0);
  f.document.dispatchEvent(new Event('visibilitychange')); assert.equal(f.frames.size, 0);
  f.root.connectedCallback(); f.visible(true); assert.equal(f.frames.size, 1);
  f.root.disconnectedCallback(); assert.equal(f.frames.size, 0);
});

test('spotlight damps, thresholds writes and stays idle without a pointer', () => {
  const f = fixture();
  f.visible(true);
  for (let i = 1; i <= 5; i++) f.advance(i * 16);
  assert.equal(f.spotWrites.length, 0);
  f.root.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 350, clientY: 310, pointerType: 'mouse' }));
  f.advance(96);
  assert.ok(f.spotWrites.length > 0);
  assert.ok(f.spotWrites.every(write => write.value > 0 && write.value < .1));
  for (let i = 7; i <= 30; i++) f.advance(i * 16);
  const previous = new Map();
  for (const write of f.spotWrites) {
    assert.ok(Math.abs(write.value - (previous.get(write.node) || 0)) > .0039);
    previous.set(write.node, write.value);
  }
  f.root.dispatchEvent(new Event('pointerleave'));
  const resetCount = f.spotWrites.length;
  assert.ok([...previous.keys()].every(node => f.spotWrites.findLast(write => write.node === node).value === 0));
  for (let i = 31; i <= 40; i++) f.advance(i * 16);
  assert.equal(f.spotWrites.length, resetCount);
  f.visible(false);
  assert.equal(f.frames.size, 0);
  f.root.disconnectedCallback();
});
