import test from 'node:test';
import assert from 'node:assert/strict';
import { openNote } from '../src/lib/note-navigation.js';

function browser() {
  const calls = [];
  return { calls, location: { assign: href => calls.push(['navigate', href]) }, open: (...args) => calls.push(['open', ...args]) };
}
test('ordinary cover activation opens the selected article immediately', () => {
  const target = browser();
  openNote('/notes/side-card/', { type: 'pointerup' }, target);
  assert.deepEqual(target.calls, [['navigate', '/notes/side-card/']]);
});
test('keyboard activation uses the same immediate navigation', () => {
  const target = browser();
  openNote('/notes/current/', { key: 'Enter' }, target);
  assert.deepEqual(target.calls, [['navigate', '/notes/current/']]);
});
test('modified activations preserve the original page', () => {
  for (const event of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    const target = browser();
    openNote('/notes/selected/', event, target);
    assert.deepEqual(target.calls, [['open', '/notes/selected/', '_blank', 'noopener']]);
  }
});
test('missing or stale selection does not navigate', () => {
  const target = browser();
  openNote(undefined, {}, target);
  openNote('', {}, target);
  assert.deepEqual(target.calls, []);
});
