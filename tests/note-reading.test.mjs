import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { setImmediate as nextTurn } from 'node:timers/promises';

const source = readFileSync(new URL('../src/components/notes/reading.js', import.meta.url), 'utf8');
function root() {
  const copy = new EventTarget();
  const toast = { hidden: true, textContent: '' };
  return {
    copy, toast, isConnected: true, dataset: { math: 'false', mermaid: 'false' },
    querySelector: selector => selector === '[data-note-copy]' ? copy : toast
  };
}
function harness(writeText = async () => {}) {
  let roots = [root()];
  const document = new EventTarget();
  document.readyState = 'complete';
  document.querySelectorAll = () => roots;
  const timers = new Map();
  let id = 0;
  const location = { href: 'https://irinsho.top/notes/one/' };
  vm.runInNewContext(source, {
    document, window: {}, location, AbortController,
    navigator: { clipboard: { writeText } },
    setTimeout: fn => { timers.set(++id, fn); return id; }, clearTimeout: timer => timers.delete(timer)
  });
  return { document, location, timers, current: () => roots[0], replace: value => { roots = [value]; } };
}

test('repeated page-load does not duplicate copy handlers', async () => {
  let copies = 0;
  const env = harness(async () => { copies++; });
  env.document.dispatchEvent(new Event('astro:page-load'));
  env.document.dispatchEvent(new Event('astro:page-load'));
  env.current().copy.dispatchEvent(new Event('click'));
  await nextTurn();
  assert.equal(copies, 1);
  assert.equal(env.current().toast.textContent, '链接已复制');
  env.document.dispatchEvent(new Event('astro:before-swap'));
  assert.equal(env.timers.size, 0);
  env.current().copy.dispatchEvent(new Event('click'));
  assert.equal(copies, 1);
});

test('returning to an article binds the new DOM and current address', async () => {
  const links = [];
  const env = harness(async value => { links.push(value); });
  env.document.dispatchEvent(new Event('astro:before-swap'));
  env.current().isConnected = false;
  const next = root();
  env.replace(next);
  env.location.href = 'https://irinsho.top/notes/two/';
  env.document.dispatchEvent(new Event('astro:page-load'));
  next.copy.dispatchEvent(new Event('click'));
  await nextTurn();
  assert.deepEqual(links, ['https://irinsho.top/notes/two/']);
  env.document.dispatchEvent(new Event('astro:before-swap'));
});

test('a clipboard response after navigation cannot revive an old toast', async () => {
  let resolve;
  const env = harness(() => new Promise(done => { resolve = done; }));
  const previous = env.current();
  previous.copy.dispatchEvent(new Event('click'));
  env.document.dispatchEvent(new Event('astro:before-swap'));
  previous.isConnected = false;
  resolve();
  await nextTurn();
  assert.equal(previous.toast.hidden, true);
  assert.equal(env.timers.size, 0);
});
