import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as math from '../src/components/cards/card-swap-motion.js';

const source = readFileSync(new URL('../src/components/cards/CardSwap.jsx', import.meta.url), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { jsx:ts.JsxEmit.ReactJSX, module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022 } }).outputText;
function fixture({ reduced = false, paused = false } = {}) {
  const effects = [], frames = new Map(), timers = new Map(), changed = [];
  let next = 0, intersection;
  const media = new EventTarget(); media.matches = reduced;
  class Node extends EventTarget {
    constructor(props = {}) {
      super(); this.props = props; this.dataset = {}; this.values = {};
      this.style = { setProperty:(key, value) => { this.values[key] = value; }, getPropertyValue:key => this.values[key] || '' };
      this.clientWidth = 700; this.clientHeight = 520; this.offsetWidth = 460; this.offsetHeight = 340;
    }
    setAttribute() {} removeAttribute() {} hasPointerCapture() { return false; }
    querySelector() { return null; }
  }
  const document = new Node(), window = new Node(); document.hidden = false;
  const react = {
    forwardRef:fn => fn, useRef:value => ({ current:value }),
    useState:value => [value, () => {}], useEffect:fn => effects.push(fn),
    useImperativeHandle:(ref, fn) => { ref.current = fn(); }
  };
  const jsx = (type, props) => ({ type, props });
  const module = { exports:{} };
  vm.runInNewContext(code, {
    exports:module.exports, require:name => name === 'react' ? react : name === 'react/jsx-runtime' ? { jsx, jsxs:jsx } : name.endsWith('.css') ? {} : math,
    AbortController, document, window, matchMedia:() => media,
    requestAnimationFrame:fn => { frames.set(++next, fn); return next; }, cancelAnimationFrame:id => frames.delete(id),
    setTimeout:fn => { timers.set(++next, fn); return next; }, clearTimeout:id => timers.delete(id),
    ResizeObserver:class { constructor(fn) { this.fn = fn; } observe() { this.fn(); } disconnect() {} },
    IntersectionObserver:class { constructor(fn) { intersection = fn; } observe() {} disconnect() {} }
  });
  const api = { current:null }, nodes = [];
  const tree = module.exports.default({ items:Array.from({ length:4 }, (_, i) => ({ href:`/notes/${i}/`, title:`Note ${i}` })), paused, onChange:i => changed.push(i) }, api);
  const mount = tree => {
    if (!tree || typeof tree !== 'object') return;
    if (Array.isArray(tree)) return tree.forEach(mount);
    if (typeof tree.type === 'function') return mount(tree.type(tree.props, tree.props.ref));
    const node = new Node(tree.props); nodes.push(node);
    if (typeof tree.props.ref === 'function') tree.props.ref(node);
    else if (tree.props.ref) tree.props.ref.current = node;
    mount(tree.props.children);
  };
  mount(tree);
  const cleanups = effects.map(fn => fn());
  const root = nodes[0], cards = nodes.filter(node => node.props['data-swap-index'] !== undefined);
  intersection([{ isIntersecting:true }]);
  let time = 0;
  const advance = (count = 180) => {
    for (let i = 0; i < count; i++) {
      time += 1000 / 60;
      const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn(time));
    }
  };
  return { api:api.current, root, cards, changed, frames, timers, media, advance,
    close:() => cleanups.forEach(fn => fn?.()) };
}

test('swapping immediately advances the note and lifts the remaining deck', () => {
  const f = fixture(); f.advance();
  f.api.next(); assert.equal(f.changed.at(-1), 1);
  f.advance(8);
  assert.notEqual(f.cards[1].style.transform, 'translate3d(60px,-70px,-90px) skewY(6deg) rotateX(0deg) rotateY(0deg)');
  f.advance(); assert.equal(f.frames.size, 0);
  f.api.prev(); assert.equal(f.changed.at(-1), 0);
  f.advance(); assert.equal(f.frames.size, 0);
  f.close(); assert.equal(f.timers.size, 0);
});

test('hover during an automatic swap finishes the animation and pauses the next timer', () => {
  const f = fixture(); f.advance();
  const automatic = [...f.timers.values()][0]; f.timers.clear(); automatic();
  f.advance(3); f.root.dispatchEvent(new Event('pointerenter'));
  f.advance();
  assert.equal(f.changed.at(-1), 1);
  assert.equal(f.frames.size, 0);
  assert.equal(f.timers.size, 0);
  assert.match(f.cards[1].style.transform, /^translate3d\(0px,0px,0px\)/);
  f.close();
});

test('paused rotation still allows swapping; the outgoing card never owns the next link hit', () => {
  const f = fixture({ paused:true });
  assert.equal(f.frames.size, 0);
  assert.equal(f.timers.size, 0);
  f.api.next();
  assert.equal(f.changed.at(-1), 1);
  assert.deepEqual(f.cards.map(card => card.style.pointerEvents), ['none', 'auto', 'none', 'none']);
  f.advance(8);
  assert.equal(f.cards[0].style.zIndex, '5');
  f.advance();
  assert.equal(f.cards[0].style.zIndex, '1');
  assert.equal(f.timers.size, 0);
  f.close();
});

test('reduced motion keeps manual navigation without scheduling animation', () => {
  const f = fixture({ reduced:true });
  f.api.next(); assert.equal(f.changed.at(-1), 1);
  const left = Object.assign(new Event('keydown', { cancelable:true }), { key:'ArrowLeft' });
  f.root.closest = () => null;
  f.root.dispatchEvent(left);
  assert.equal(left.defaultPrevented, true);
  assert.equal(f.changed.at(-1), 0);
  assert.equal(f.frames.size, 0); assert.equal(f.timers.size, 0);
  f.close();
});
