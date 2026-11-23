/* =========================================================
 *  RSS 2.0 生成脚本
 *  ---------------------------------------------------------
 *  · 读 src/data/config.js + src/data/notes.generated.js
 *  · 生成 public/rss.xml（最新 30 篇笔记）
 *  · 未配置 config.site 时打印提示并退出码 0
 *  · 出错不阻断构建
 *
 *  直接运行：node tools/build-rss.mjs
 *  接入同步：在 package.json "sync" 链末尾加 && node tools/build-rss.mjs
 * ======================================================= */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function escXml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** 把 YYYY-MM-DD 转成 RFC-822 日期（RSS pubDate 要求格式） */
function toRfc822(dateStr) {
  if (!dateStr) return new Date().toUTCString();
  const d = new Date(String(dateStr) + 'T00:00:00Z');
  return isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

/** 把正文 Markdown 转成纯文本摘录（取前 240 字） */
function excerpt(content, limit) {
  limit = limit || 240;
  const plain = String(content || '')
    .replace(/```[\s\S]*?```/g, '')  // 去代码块
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_`~>\-=|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > limit ? plain.slice(0, limit) + '…' : plain;
}

export async function buildRss(options) {
  const opts = options || {};
  const quiet = !!opts.quiet;
  const log = quiet ? () => {} : (...a) => console.log(...a);

  try {
    const config = (await import('../src/data/config.js')).default;
    const site = String(config.site || '').trim().replace(/\/+$/, '');

    if (!site) {
      log('[rss] 未配置 config.site，跳过 rss.xml 生成');
      return { skipped: true };
    }

    const notesModule = await import('../src/data/notes.generated.js');
    const notes = (notesModule.default || []).slice().sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    ).slice(0, 30);

    const now = new Date().toUTCString();
    const feedUrl = site + '/rss.xml';
    const siteUrl = site + '/';
    const title = escXml(config.name || 'IRinsho');
    const desc = escXml(config.homeMotto || '');

    const items = notes.map((n) => {
      const link = site + '/notes/' + encodeURIComponent(n.id) + '/';
      return [
        '  <item>',
        `    <title>${escXml(n.title)}</title>`,
        `    <link>${escXml(link)}</link>`,
        `    <guid isPermaLink="true">${escXml(link)}</guid>`,
        `    <pubDate>${toRfc822(n.date)}</pubDate>`,
        n.category ? `    <category>${escXml(n.category)}</category>` : '',
        `    <description>${escXml(n.summary || excerpt(n.content))}</description>`,
        '  </item>',
      ].filter(Boolean).join('\n');
    }).join('\n');

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
      '<channel>',
      `  <title>${title}</title>`,
      `  <link>${escXml(siteUrl)}</link>`,
      `  <description>${desc}</description>`,
      '  <language>zh-CN</language>',
      `  <lastBuildDate>${now}</lastBuildDate>`,
      `  <atom:link href="${escXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
      items,
      '</channel>',
      '</rss>',
      '',
    ].join('\n');

    mkdirSync(join(root, 'public'), { recursive: true });
    writeFileSync(join(root, 'public', 'rss.xml'), xml, 'utf8');
    log(`[rss] 已生成 public/rss.xml（${notes.length} 篇笔记）`);
    return { count: notes.length };
  } catch (e) {
    console.warn('[rss] 生成失败（已跳过，不影响构建）:', e && e.message ? e.message : e);
    return { error: true };
  }
}

/* 直接运行 */
const invokedDirectly = process.argv[1] &&
  (await import('node:url')).pathToFileURL(
    (await import('node:path')).resolve(process.argv[1])
  ).href === import.meta.url;

if (invokedDirectly) {
  buildRss({}).then(r => {
    if (!r.error) process.exit(0);
    process.exit(0); // 失败也 0，不阻断构建链
  }).catch(() => process.exit(0));
}
