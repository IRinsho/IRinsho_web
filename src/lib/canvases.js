/* 白板数据：读取 tools/build-canvas.mjs 从 blog/**\/*.canvas 生成的 canvases.generated.js */
import raw from '../data/canvases.generated.js';

export const canvases = Array.isArray(raw) ? raw : [];

export function findCanvas(id) {
  return canvases.find((c) => c.id === id);
}

function normalKey(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\.canvas$/i, '')
    .replace(/\\/g, '/')
    .replace(/\s+/g, ' ')
    .replace(/[-_]+/g, ' ');
}

export function buildCanvasIndex(list = canvases) {
  const index = {};
  for (const c of list || []) {
    const relNoExt = String(c.rel || '').replace(/\.canvas$/i, '');
    const keys = [c.title, c.id, c.rel, relNoExt];
    for (const k of keys) {
      const key = normalKey(k);
      if (key && !index[key]) index[key] = c;
    }
  }
  return index;
}
