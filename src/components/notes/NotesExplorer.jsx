import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DriftWall from './DriftWall.jsx';
import { filterNotes, noteFilterUrl, readNoteFilters } from '../../lib/note-filters.js';
import './NotesExplorer.css';

const editable = target => target instanceof Element &&
  Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
const pad = value => String(value).padStart(2, '0');

export default function NotesExplorer({ items, categories }) {
  const [filters, setFilters] = useState({ query: '', category: '全部' });
  const [activeId, setActiveId] = useState(items[0]?.id);
  const [paused, setPaused] = useState(false);
  const inputRef = useRef(null);
  const filtered = useMemo(() => filterNotes(items, filters), [items, filters]);
  const current = filtered.find(item => item.id === activeId) || filtered[0];
  const isFiltered = Boolean(filters.query.trim() || filters.category !== '全部');
  const counts = useMemo(() => items.reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + 1;
    return result;
  }, {}), [items]);

  useEffect(() => {
    const restore = () => setFilters(readNoteFilters(location.search, categories));
    const shortcut = event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || editable(event.target)) return;
      if (event.key === '/') { event.preventDefault(); inputRef.current?.focus(); }
    };
    restore();
    window.addEventListener('popstate', restore);
    document.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('popstate', restore);
      document.removeEventListener('keydown', shortcut);
    };
  }, [categories]);

  const updateFilters = next => {
    setFilters(next);
    try { history.replaceState(history.state, '', noteFilterUrl(location.href, next)); }
    catch { /* Filtering remains usable without browser history. */ }
  };
  const reset = () => {
    updateFilters({ query: '', category: '全部' });
    inputRef.current?.focus();
  };
  const onActiveChange = useCallback(item => { if (item) setActiveId(item.id); }, []);

  return (
    <section className="notes-explorer" aria-labelledby="notebookTitle">
      <header className="notes-heading">
        <div className="notes-heading__copy">
          <p className="notes-kicker"><span aria-hidden="true" /> NOTEBOOK <span className="notes-kicker__number">/ 04</span></p>
          <h1 id="notebookTitle">笔记残片<span className="notes-heading__dot">.</span></h1>
          <p className="notes-heading__intro">把学过的知识、偶然的灵感，写成可以再次翻开的记录。</p>
        </div>
        <dl className="notes-totals" aria-label="笔记概况">
          <div><dt>篇笔记</dt><dd>{pad(items.length)}</dd></div>
          <div><dt>个分类</dt><dd>{pad(Math.max(0, categories.length - 1))}</dd></div>
        </dl>
      </header>
      <div className="notes-toolbar">
        <div className="notes-toolbar__top">
          <label className="notes-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
            <input id="notesSearch" ref={inputRef} type="search" autoComplete="off"
              placeholder="寻找一段记录，搜索标题、标签或摘要…" aria-label="搜索笔记" value={filters.query}
              onChange={event => updateFilters({ ...filters, query: event.target.value })}
              onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); updateFilters({ ...filters, query: '' }); } }} />
            <kbd aria-hidden="true">/</kbd>
          </label>
          <div className="notes-result">
            <span id="notesCount" className="notes-count" aria-live="polite" aria-atomic="true">{pad(filtered.length)} <span>篇记录</span></span>
            {isFiltered && <button type="button" className="notes-clear" onClick={reset}>清除筛选 <span aria-hidden="true">×</span></button>}
          </div>
        </div>
        <div className="notes-categories" role="group" aria-label="笔记分类">
          {categories.map(category => <button key={category} type="button" className={category === filters.category ? 'is-active' : ''}
            aria-pressed={category === filters.category} onClick={() => updateFilters({ ...filters, category })}>
            {category}<span>{pad(category === '全部' ? items.length : counts[category] || 0)}</span>
          </button>)}
        </div>
      </div>

      {filtered.length > 0 ? (
        <>
          <div className="notes-shelf">
            <div className="notes-section-label"><span>漂浮的记录</span><span>悬停停驻 · 滚轮滑动该列 · 点击封面阅读</span></div>
            <div className="notes-wall-stage">
              <DriftWall items={filtered} columns={5} tileWidth={200} tileHeight={132} gap={18}
                tilt={16} turn={-14} perspective={1200} depth={120} speed={42} direction="up"
                variance={0.45} parallax={0.6} lift={64} fade={0.6} dim={0.55}
                overlayColor="#060010" pauseOnHover paused={paused} onActiveChange={onActiveChange} />
            </div>
            <div className="notes-wall-footer">
              <p>每一张封面，都通往一段完整的记录。</p>
              <button type="button" className="notes-motion-toggle" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
                <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span>{paused ? '继续漂浮' : '暂停漂浮'}
              </button>
            </div>
          </div>
          {current && <article className="notes-current" aria-label="笔记速览">
            <div className="notes-current__aside">
              <span className="notes-current__eyebrow">{current.isCanvas ? '白板速览 · CANVAS' : '笔记速览'}</span>
              <span className="notes-current__number" aria-hidden="true">{pad(filtered.indexOf(current) + 1)}</span>
              <div className="notes-current__meta"><span>{current.category || '未分类'}</span><time dateTime={current.date}>{current.dateLabel}</time></div>
              {current.pinned && <span className="notes-pinned">置顶笔记</span>}
              {current.isCanvas && <span className="notes-pinned">白板</span>}
            </div>
            <div className="notes-current__body">
              <h2><a href={current.href}>{current.title}</a></h2>
              <p>{current.summary || '打开这篇笔记，继续阅读完整内容。'}</p>
              <div className="notes-current__bottom">
                <div className="notes-tags" aria-label="笔记标签">{(current.tags || []).slice(0, 4).map(tag => <button key={tag} type="button" onClick={() => updateFilters({ query: tag, category: '全部' })}>#{tag}</button>)}</div>
                <a className="notes-read" href={current.href}>{current.isCanvas ? '打开白板' : '阅读笔记'} <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </article>}
        </>
      ) : <div className="notes-empty" id="notesEmpty" role="status">
        <span className="notes-empty__mark" aria-hidden="true">∅</span>
        <h2>{items.length ? '还没找到这段记录' : '等待第一篇记录'}</h2>
        <p>{items.length ? '试试更短的关键词，或切换一个分类。' : '新的学习与灵感，会慢慢填满这里。'}</p>
        {items.length > 0 && <button type="button" className="notes-empty__reset" onClick={reset}>查看全部笔记 <span aria-hidden="true">↗</span></button>}
      </div>}
      <footer className="notes-endnote"><span>记录 · 回看 · 继续生长</span><span>IRinsho / Notebook</span></footer>
    </section>
  );
}
