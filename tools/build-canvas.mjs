/* =========================================================
 *  JSON Canvas 白板构建脚本
 *  ---------------------------------------------------------
 *  职责：扫描 blog/ 文件夹里的 .canvas 文件（JSON Canvas 1.0），
 *        校验节点与连线后生成 src/data/canvases.generated.js。
 *
 *  说明：
 *    · blog/ 的子文件夹名 = 分类（如 blog/渲染/Unity_Shader.canvas → 分类「渲染」）
 *    · 以 _ 开头的文件 / 文件夹以及 .obsidian 等隐藏目录自动跳过
 *    · .canvuspp 等第三方专有格式暂不解析，仅打印提示跳过
 *    · 节点内的 Markdown / 代码 / KaTeX 公式在 Astro 构建页面时预渲染
 *
 *  直接运行： node tools/build-canvas.mjs
 *  被复用：   integrations/auto-sync.mjs 在 dev 时自动调用 buildCanvas()
 * ======================================================= */
import {
  readdirSync, statSync, mkdirSync, writeFileSync, readFileSync
} from 'node:fs';
import { join, extname, basename, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const BLOG = 'blog';
const OUT = 'src/data/canvases.generated.js';
const DEFAULT_CAT = '未分类';

const posix = p => p.split(sep).join('/');

function slugify(s) {
  return String(s)
    .replace(/^\d{4}-\d{2}-\d{2}[-_ ]*/, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'canvas';
}

function dateOf(ms) {
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function walk(dir, root, acc) {
  let entries;
  try { entries = readdirSync(dir).sort(); } catch { return acc; }
  for (const name of entries) {
    const abs = join(dir, name);
    let st;
    try { st = statSync(abs); } catch { continue; }
    if (st.isDirectory()) {
      if (name.startsWith('.') || name.startsWith('_')) continue;
      walk(abs, root, acc);
    } else if (!name.startsWith('_')) {
      acc.push({ abs, rel: posix(relative(root, abs)), mtimeMs: st.mtimeMs });
    }
  }
  return acc;
}

function plainExcerpt(text, limit = 120) {
  const s = String(text || '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`~>|[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > limit ? s.slice(0, limit) + '…' : s;
}

function computeBounds(nodes) {
  if (!nodes.length) return { minX: 0, minY: 0, maxX: 800, maxY: 600, width: 800, height: 600 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    const x = Number(n.x) || 0;
    const y = Number(n.y) || 0;
    const w = Math.max(0, Number(n.width) || 200);
    const h = Math.max(0, Number(n.height) || 80);
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + w > maxX) maxX = x + w;
    if (y + h > maxY) maxY = y + h;
  }
  return {
    minX: Math.round(minX),
    minY: Math.round(minY),
    maxX: Math.round(maxX),
    maxY: Math.round(maxY),
    width: Math.max(1, Math.round(maxX - minX)),
    height: Math.max(1, Math.round(maxY - minY))
  };
}

function sanitizeNode(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id || !raw.type) return null;
  const type = ['text', 'file', 'link', 'group'].includes(raw.type) ? raw.type : 'text';
  const node = {
    id: String(raw.id),
    type,
    x: Number.isFinite(Number(raw.x)) ? Number(raw.x) : 0,
    y: Number.isFinite(Number(raw.y)) ? Number(raw.y) : 0,
    width: Math.max(40, Number.isFinite(Number(raw.width)) ? Number(raw.width) : 240),
    height: Math.max(36, Number.isFinite(Number(raw.height)) ? Number(raw.height) : 80)
  };
  if (raw.color != null && raw.color !== '') node.color = String(raw.color);
  if (type === 'text') node.text = String(raw.text || '');
  if (type === 'file') {
    node.file = String(raw.file || '');
    if (raw.subpath) node.subpath = String(raw.subpath);
  }
  if (type === 'link') node.url = String(raw.url || '');
  if (type === 'group') {
    if (raw.label != null && String(raw.label).trim()) node.label = String(raw.label).trim();
  }
  if (raw.styleAttributes && typeof raw.styleAttributes === 'object') {
    const sa = {};
    if (raw.styleAttributes.cardDropshadow) sa.cardDropshadow = String(raw.styleAttributes.cardDropshadow);
    if (Object.keys(sa).length) node.styleAttributes = sa;
  }
  return node;
}

function sanitizeEdge(raw, nodeIds) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const fromNode = String(raw.fromNode || '');
  const toNode = String(raw.toNode || '');
  if (!nodeIds.has(fromNode) || !nodeIds.has(toNode)) return null;
  const sides = new Set(['top', 'right', 'bottom', 'left']);
  const ends = new Set(['none', 'arrow']);
  const edge = {
    id: String(raw.id),
    fromNode,
    toNode,
    fromEnd: ends.has(raw.fromEnd) ? raw.fromEnd : 'none',
    toEnd: ends.has(raw.toEnd) ? raw.toEnd : 'arrow'
  };
  if (sides.has(raw.fromSide)) edge.fromSide = raw.fromSide;
  if (sides.has(raw.toSide)) edge.toSide = raw.toSide;
  if (raw.color != null && raw.color !== '') edge.color = String(raw.color);
  if (raw.label != null && String(raw.label).trim()) edge.label = String(raw.label).trim();
  if (raw.styleAttributes && typeof raw.styleAttributes === 'object') {
    const sa = {};
    if (raw.styleAttributes.path) sa.path = String(raw.styleAttributes.path);
    if (raw.styleAttributes.pathfindingMethod) sa.pathfindingMethod = String(raw.styleAttributes.pathfindingMethod);
    if ('arrow' in raw.styleAttributes) sa.arrow = raw.styleAttributes.arrow === null ? 'none' : String(raw.styleAttributes.arrow);
    if (Object.keys(sa).length) edge.styleAttributes = sa;
  }
  return edge;
}

export function buildCanvas(options = {}) {
  const root = options.root || ROOT;
  const quiet = !!options.quiet;
  const log = quiet ? () => {} : (...a) => console.log(...a);

  const blogDir = join(root, BLOG);
  const allFiles = walk(blogDir, blogDir, []);

  const unsupported = allFiles.filter(f => extname(f.abs).toLowerCase() === '.canvuspp');
  if (unsupported.length) {
    unsupported.forEach(f => log(`  - 跳过非 JSON Canvas 格式：${f.rel}`));
  }

  const canvasFiles = allFiles.filter(f => extname(f.abs).toLowerCase() === '.canvas');
  const usedIds = new Set();
  const canvases = [];

  for (const f of canvasFiles) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(f.abs, 'utf8'));
    } catch (e) {
      log(`  ! 解析白板失败：${f.rel} (${e.message})`);
      continue;
    }

    const relDir = posix(dirname(f.rel));
    const category = relDir === '.' ? DEFAULT_CAT : relDir;
    const title = basename(f.abs, '.canvas');
    const date = dateOf(f.mtimeMs);

    let id = slugify(title);
    if (usedIds.has(id)) {
      let i = 2;
      while (usedIds.has(`${id}-${i}`)) i++;
      id = `${id}-${i}`;
    }
    usedIds.add(id);

    const nodes = [];
    const nodeIds = new Set();
    for (const rawNode of Array.isArray(parsed.nodes) ? parsed.nodes : []) {
      const node = sanitizeNode(rawNode);
      if (!node || nodeIds.has(node.id)) continue;
      nodeIds.add(node.id);
      nodes.push(node);
    }

    const edges = [];
    const edgeIds = new Set();
    for (const rawEdge of Array.isArray(parsed.edges) ? parsed.edges : []) {
      const edge = sanitizeEdge(rawEdge, nodeIds);
      if (!edge || edgeIds.has(edge.id)) continue;
      edgeIds.add(edge.id);
      edges.push(edge);
    }

    const groups = nodes
      .filter(n => n.type === 'group' && n.label)
      .map(n => ({ id: n.id, label: n.label, x: n.x, y: n.y, width: n.width, height: n.height }));

    const textCount = nodes.filter(n => n.type === 'text').length;
    const fileCount = nodes.filter(n => n.type === 'file').length;
    const groupCount = nodes.filter(n => n.type === 'group').length;
    const sampleLabels = groups.slice(0, 4).map(g => g.label).join(' · ');
    const firstText = nodes.find(n => n.type === 'text' && n.text.trim())?.text || '';
    const summary = sampleLabels
      ? `${groupCount} 个分组 · ${textCount} 个卡片 · ${edges.length} 条连线 — ${sampleLabels}`
      : plainExcerpt(firstText) || `${nodes.length} 个节点 · ${edges.length} 条连线`;

    canvases.push({
      id,
      title,
      category,
      date,
      rel: f.rel,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      groupCount,
      fileCount,
      summary,
      bounds: computeBounds(nodes),
      groups,
      nodes,
      edges
    });
  }

  canvases.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title, 'zh'));

  const esc = s => JSON.stringify(s).replace(/<\//g, '<\\/');
  const out = [
    '/* =========================================================',
    ' *  ⚠ 本文件由 tools/build-canvas.mjs 从 blog/ 下的 .canvas 文件自动生成！',
    ' *',
    ` *  共 ${canvases.length} 份白板`,
    ' * ======================================================= */',
    `export default ${esc(canvases)};`,
    ''
  ].join('\n');

  mkdirSync(dirname(join(root, OUT)), { recursive: true });
  writeFileSync(join(root, OUT), out, 'utf8');

  if (!quiet) {
    log('');
    canvases.forEach(c => log(`  ✓ ${c.category} / ${c.title}   [${c.nodeCount} nodes, ${c.edgeCount} edges]`));
    log(`\nblog/ 共 ${canvasFiles.length} 个 .canvas → 输出 ${OUT}\n`);
  }
  return { total: canvases.length, skipped: unsupported.length };
}

const invokedDirectly = process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invokedDirectly) {
  console.log('\n扫描 blog/ 白板文件…');
  try {
    buildCanvas({});
  } catch (e) {
    console.error('\n! 白板构建出错（不影响网站启动，已跳过）：' + e.message);
    process.exit(0);
  }
}
