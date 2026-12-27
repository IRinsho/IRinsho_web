/* 导出全站数据快照为 public/data/archive.json，供 Flutter 客户端离线内置或联网增量同步 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import config from '../src/data/config.js';
import rawPhotos from '../src/data/photos.generated.js';
import photoMeta from '../src/data/photo-meta.js';
import rawNotes from '../src/data/notes.generated.js';
import videos from '../src/data/videos.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'public', 'data', 'archive.json');

const stripExt = (p) => {
  const name = String(p || '').split('/').pop();
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

const posInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

const coverOf = (cover) => {
  const src = String(cover || '').trim();
  if (!src) return '';
  const m = src.match(/^media\/notes\/([^/]+)\.(png|jpe?g|webp)$/i);
  if (!m) return src;
  const thumb = `media/notes/thumbs/${m[1]}.webp`;
  return existsSync(join(root, 'public', thumb)) ? thumb : src;
};

const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));

const photos = rawPhotos
  .map((item) => {
    const m = photoMeta[item.file] || {};
    return {
      file: item.file || '',
      src: item.src,
      title: m.title || item.title || stripExt(item.file || item.src),
      desc: m.desc || item.desc || '',
      album: m.album || item.album || '未分类',
      tags: m.tags || item.tags || [],
      date: m.date || item.date || '',
      w: posInt(item.w),
      h: posInt(item.h),
    };
  })
  .sort(byDateDesc);

const notes = rawNotes
  .slice()
  .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
  .map((n) => ({
    id: n.id,
    title: n.title,
    category: n.category || '未分类',
    tags: n.tags || [],
    date: n.date || '',
    pinned: Boolean(n.pinned),
    isCanvas: Boolean(n.isCanvas),
    cover: coverOf(n.cover),
    summary: n.summary || '',
    content: n.content || '',
  }));

const payload = {
  version: 1,
  generatedAt: new Date().toISOString(),
  site: {
    name: config.name,
    homeTitle: config.homeTitle || config.name,
    homeMotto: config.homeMotto || '',
    baseUrl: 'https://irinsho.github.io/IRinsho_web/',
  },
  counts: {
    photos: photos.length,
    notes: notes.length,
    videos: videos.length,
  },
  photos,
  notes,
  videos: videos.map((v) => ({
    title: v.title || '',
    desc: v.desc || '',
    category: v.category || '未分类',
    tags: v.tags || [],
    date: v.date || '',
    duration: v.duration || '',
    ratio: v.ratio || '',
    poster: v.poster || '',
    src: v.src || '',
    douyin: v.douyin || '',
    embed: v.embed || '',
  })),
};

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
console.log(`exported archive.json -> ${outFile} (${photos.length} photos, ${notes.length} notes, ${videos.length} videos)`);
