import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FlexCarousel from './FlexCarousel.jsx';
import { filterNotes, noteFilterUrl, readNoteFilters } from '../../lib/note-filters.js';
import './NotesExplorer.css';

const editable = target => target instanceof Element &&
  Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));

export default function NotesExplorer({ items, categories }) {
  const [filters, setFilters] = useState({ query: '', category: '全部' });
  const [activeId, setActiveId] = useState(items[0]?.id);
  const inputRef = useRef(null);
  const carouselRef = useRef(null);
  const filtered = useMemo(() => filterNotes(items, filters), [items, filters]);
  const current = filtered.find(item => item.id === activeId) || filtered[0];

  // Astro mounts a fresh island on navigation and unmounts this effect on removal.
  // Do not retain a document-wide closure over a previous page's form.
  useEffect(() => {
    const restore = () => setFilters(readNoteFilters(location.search, categories));
    const shortcut = event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || editable(event.target)) return;
      if (event.key === '/') {
        event.preventDefault();
        inputRef.current?.focus();
      }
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
    carouselRef.current?.close();
    try {
      // Preserve Astro's routing state, unrelated parameters, and the hash.
      history.replaceState(history.state, '', noteFilterUrl(location.href, next));
    } catch { /* Filtering remains usable in embedded browsers without History API. */ }
  };
  const reset = () => {
    updateFilters({ query: '', category: '全部' });
    inputRef.current?.focus();
  };
  const onChange = useCallback((_index, item) => setActiveId(item?.id), []);

  return (
    <section className="notes-explorer" aria-label="笔记浏览">
      <div className="blog-bar">
        <label className="blog-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.6-3.6" /></svg>
          <input id="notesSearch" ref={inputRef} type="search" autoComplete="off"
            placeholder="搜索标题 / 标签 / 摘要" aria-label="搜索笔记"
            value={filters.query}
            onChange={event => updateFilters({ ...filters, query: event.target.value })}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                updateFilters({ ...filters, query: '' });
              }
            }} />
        </label>
        <div className="blog-filters" id="blogFilters" role="group" aria-label="笔记分类">
          {categories.map(category => (
            <button key={category} type="button" className={category === filters.category ? 'active' : ''}
              aria-pressed={category === filters.category}
              onClick={() => updateFilters({ ...filters, category })}>{category}</button>
          ))}
        </div>
        <span className="blog-count" id="notesCount" aria-live="polite" aria-atomic="true">
          {String(filtered.length).padStart(2, '0')} 篇笔记
        </span>
      </div>

      {filtered.length > 0 ? (
        <>
          <div className="notes-stage">
            <FlexCarousel ref={carouselRef} items={filtered} preset="liquid" intro="rise"
              fit="portrait" cardHeight={0.5} gap={12} radius={14} squeeze={0.2}
              focusOnClick captions captureWheel={false} autoplay={false} onChange={onChange} />
          </div>
          <div className="notes-controls" role="group" aria-label="轮播操作">
            <button type="button" className="notes-step" disabled={filtered.length < 2}
              aria-label="上一篇笔记" onClick={() => carouselRef.current?.previous()}>←</button>
            <span className="notes-hint">左右拖动浏览 · 点击封面放大</span>
            <button type="button" className="notes-step" disabled={filtered.length < 2}
              aria-label="下一篇笔记" onClick={() => carouselRef.current?.next()}>→</button>
          </div>
          {current && (
            <article className="notes-current" aria-label="当前笔记">
              <div className="notes-current__meta">
                <span>{current.category || '未分类'}</span><time dateTime={current.date}>{current.dateLabel}</time>
                {current.pinned && <span>置顶</span>}
              </div>
              <h2><a href={current.href}>{current.title}</a></h2>
              {current.summary && <p>{current.summary}</p>}
              <a className="notes-read" href={current.href}>阅读笔记 <span aria-hidden="true">↗</span></a>
            </article>
          )}
        </>
      ) : (
        <p className="empty" id="notesEmpty" role="status">
          {items.length ? '没有匹配的笔记。' : '还没有发布的笔记。'}
          {items.length > 0 && <button type="button" className="empty-reset" id="notesReset" onClick={reset}>清除筛选</button>}
        </p>
      )}
    </section>
  );
}
