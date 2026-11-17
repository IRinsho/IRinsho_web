import test from 'node:test';
import assert from 'node:assert/strict';
import { filterNotes, noteFilterUrl, readNoteFilters } from '../src/lib/note-filters.js';

const categories = ['全部', 'C语言', 'AE插件'];
const items = [
  { id: 'one', image: '/same.webp', category: 'C语言', search: '数组 二维 C语言 tag:loop' },
  { id: 'two', image: '/same.webp', category: 'AE插件', search: 'AE 输入法 自动切换' }
];

test('deep links keep query case and discard an invalid category', () => {
  assert.deepEqual(readNoteFilters('?q=AE&cat=不存在&foo=bar', categories), { query: 'AE', category: '全部' });
});

test('removing URL filters clears both previously selected values', () => {
  assert.deepEqual(readNoteFilters('', categories), { query: '', category: '全部' });
});

test('filtering combines category and search without mutating note data', () => {
  assert.deepEqual(filterNotes(items, { query: ' ae ', category: 'AE插件' }).map(item => item.id), ['two']);
  assert.deepEqual(filterNotes(items, { query: 'AE', category: 'C语言' }), []);
  assert.equal(items[1].search, 'AE 输入法 自动切换');
});

test('zero results stays empty and resetting restores notes with shared covers', () => {
  assert.deepEqual(filterNotes(items, { query: 'no-match', category: '全部' }), []);
  assert.deepEqual(filterNotes([], { query: '', category: '全部' }), []);
  assert.deepEqual(filterNotes(items, { query: '', category: '全部' }).map(item => item.id), ['one', 'two']);
});

test('search and reset preserve unrelated parameters and anchor', () => {
  const next = noteFilterUrl('https://irinsho.top/notes/?foo=bar&theme=kisara#section', { query: 'AE 输入法', category: 'AE插件' });
  const url = new URL(next, 'https://irinsho.top');
  assert.equal(url.searchParams.get('q'), 'AE 输入法');
  assert.equal(url.searchParams.get('cat'), 'AE插件');
  assert.equal(url.searchParams.get('foo'), 'bar');
  assert.equal(url.searchParams.get('theme'), 'kisara');
  assert.equal(url.hash, '#section');
  assert.equal(noteFilterUrl(url.href, { query: '', category: '全部' }), '/notes/?foo=bar&theme=kisara#section');
});
