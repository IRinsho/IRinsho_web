import test from 'node:test';
import assert from 'node:assert/strict';
import canvases from '../src/data/canvases.generated.js';
import { buildCanvasIndex } from '../src/lib/canvases.js';
import { renderMarkdown } from '../shared/markdown.js';

test('generated canvases have unique ids and valid edge endpoints', () => {
  assert.ok(Array.isArray(canvases) && canvases.length >= 5);
  const ids = new Set();
  for (const c of canvases) {
    assert.ok(c.id && !ids.has(c.id), `duplicate canvas id: ${c.id}`);
    ids.add(c.id);
    const nodeIds = new Set(c.nodes.map((n) => n.id));
    assert.equal(nodeIds.size, c.nodes.length, `duplicate node id in ${c.id}`);
    for (const e of c.edges) {
      assert.ok(nodeIds.has(e.fromNode), `missing fromNode ${e.fromNode} in ${c.id}`);
      assert.ok(nodeIds.has(e.toNode), `missing toNode ${e.toNode} in ${c.id}`);
    }
    assert.ok(c.bounds.width > 0 && c.bounds.height > 0);
  }
});

test('markdown renders indented display math after list items and resolves canvas wikilinks', () => {
  const canvasIndex = buildCanvasIndex(canvases);
  const md = [
    '- matrix rule',
    '\t$$',
    '\t\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}',
    '\t$$',
    '',
    '见 [[lambert.canvas]]'
  ].join('\n');
  const html = renderMarkdown(md, {
    canvasIndex,
    canvasBase: '/canvas/',
    renderMath: (tex, display) => `<math-mock display="${display}">${tex.trim()}</math-mock>`
  });
  assert.match(html, /class="md-math-block"><math-mock display="true">\\begin\{pmatrix\}/);
  assert.match(html, /<a class="md-wikilink md-wikilink--canvas" href="\/canvas\/lambert\/">lambert\.canvas<\/a>/);
});
