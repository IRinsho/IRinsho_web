import test from 'node:test';
import assert from 'node:assert/strict';
import { atBoundary, createIntentGate, wheelDistance, blocksJourney, mountJourney } from '../src/lib/home-journey.js';

const wheel = (deltaY, extra = {}) => ({ deltaY, deltaX: 0, deltaMode: 0, ...extra });
test('wheel normalization rejects zoom, horizontal motion and dragging', () => {
  assert.equal(wheelDistance(wheel(70), 800), 70);
  assert.equal(wheelDistance(wheel(4, { deltaMode: 1 }), 800), 64);
  for (const extra of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { buttons: 1 }, { deltaX: 80 }]) assert.equal(wheelDistance(wheel(70, extra), 800), 0);
});
test('tall pages only transfer at the actual bottom or top', () => {
  assert.equal(atBoundary(1, 1000, 800, 3000), false);
  assert.equal(atBoundary(1, 2200, 800, 3000), true);
  assert.equal(atBoundary(-1, 30, 800, 3000), false);
  assert.equal(atBoundary(-1, 0, 800, 3000), true);
});
test('settle and accumulated intent require a fresh gesture after inertia', () => {
  const gate = createIntentGate(0);
  for (const time of [10, 100, 400, 650, 750, 850]) assert.equal(gate.wheel(100, true, time), false);
  assert.equal(gate.wheel(100, true, 1100), false);
  assert.equal(gate.wheel(100, true, 1150), false);
  assert.equal(gate.wheel(100, true, 1200), true);
  for (const time of [1250, 1400, 2000, 2500, 2600, 2700]) assert.equal(gate.wheel(100, true, time), false);
  assert.equal(gate.wheel(100, true, 3000), false);
  assert.equal(gate.wheel(100, true, 3050), false);
  assert.equal(gate.wheel(100, true, 3100), true);
});
test('regular scrolling and changing directions reset accumulated edge intent', () => {
  const gate = createIntentGate(0);
  gate.wheel(100, true, 900); gate.wheel(100, false, 950);
  assert.equal(gate.wheel(100, true, 1000), false);
  assert.equal(gate.wheel(-100, true, 1050), false);
  assert.equal(gate.wheel(-100, true, 1100), false);
  assert.equal(gate.wheel(-100, true, 1150), true);
});
test('interactive and nested scrollable targets own their gestures', () => {
  const main = {}, view = { document: { body: {} }, getComputedStyle: () => ({ overflowY: 'auto', overflowX: 'visible' }) };
  assert.equal(blocksJourney({ closest: () => ({}) }, main, view), true);
  assert.equal(blocksJourney({ closest: () => null, scrollHeight: 600, clientHeight: 200, parentElement: main }, main, view), true);
});

class Element extends EventTarget {
  constructor() { super(); this.values = new Set(); this.classList = { add: (...values) => values.forEach(v => this.values.add(v)), remove: (...values) => values.forEach(v => this.values.delete(v)) }; }
  closest() { return null; }
}
function fixture(navigate = async () => {}) {
  const main = new Element(), root = new Element(), link = new Element(), doc = new Element(), view = new Element();
  link.getAttribute = () => '/recent/'; link.closest = () => link;
  root.closest = () => main; root.contains = () => false; main.contains = el => el === link; root.querySelector = selector => selector.includes('next') ? link : null;
  doc.querySelector = () => main; doc.scrollingElement = { scrollHeight: 800, scrollTop: 0 }; doc.hidden = false;
  const timers = new Map(); let id = 0;
  Object.assign(view, { document: doc, innerHeight: 800, scrollY: 0, location: { href: 'https://irinsho.top/', origin: 'https://irinsho.top' },
    sessionStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: true }), getComputedStyle: () => ({ overflowX: 'visible', overflowY: 'visible' }),
    setTimeout: fn => { timers.set(++id, fn); return id; }, clearTimeout: key => timers.delete(key) });
  const cleanup = mountJourney(root, navigate, view);
  const click = extra => { const event = new Event('click', { cancelable: true }); Object.defineProperties(event, { target: { value: link }, button: { value: 0 }, ...Object.fromEntries(Object.entries(extra || {}).map(([k,v]) => [k,{value:v}])) }); main.dispatchEvent(event); return event; };
  return { main, root, link, doc, view, timers, cleanup, click };
}
test('native modified links remain native; ordinary clicks navigate in the same tab', async () => {
  const destinations = []; const f = fixture(async href => destinations.push(href));
  assert.equal(f.click({ ctrlKey: true }).defaultPrevented, false);
  assert.equal(destinations.length, 0);
  assert.equal(f.click().defaultPrevented, true);
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(destinations, ['/recent/']); f.cleanup();
  assert.equal(f.timers.size, 0);
  assert.equal(f.click().defaultPrevented, false);
});
test('failed navigation restores content and disposal removes event ownership', async () => {
  const f = fixture(async () => { throw new Error('offline'); });
  f.main.classList.add('hj-leaving'); f.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.main.values.has('hj-leaving'), false);
  f.cleanup(); assert.equal(f.timers.size, 0);
});
