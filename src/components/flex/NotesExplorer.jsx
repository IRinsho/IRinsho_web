import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FlexCarousel from './FlexCarousel.jsx';
import { filterNotes, noteFilterUrl, readNoteFilters } from '../../lib/note-filters.js';
import { openNote } from '../../lib/note-navigation.js';
import './NotesExplorer.css';

const editable = target => target instanceof Element &&
  Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
const pad = value => String(value).padStart(2, '0');

export default function NotesExplorer({ items, categories }) {
  const [filters, setFilters] = useState({ query: '', category: '全部' });
  const [activeId, setActiveId] = useState(items[0]?.id);
  const inputRef = useRef(null);
  const carouselRef = useRef(null);
  const filtered = useMemo(() => filterNotes(items, filters), [items, filters]);
  const current = filtered.find(item => item.id === activeId) || filtered[0];
  const currentNumber = current ? filtered.indexOf(current) + 1 : 0;
  const isFiltered = Boolean(filters.query.trim() || filters.category !== '全部');
  const counts = useMemo(() => items.reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + 1;
    return result;
  }, {}), [items]);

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
    try {
      history.replaceState(history.state, '', noteFilterUrl(location.href, next));
    } catch { /* Filtering also works without access to browser history. */ }
  };
  const reset = () => {
    updateFilters({ query: '', category: '全部' });
    inputRef.current?.focus();
  };
  const onChange = useCallback((_index, item) => setActiveId(item?.id), []);
  const onSelect = useCallback((_index, item, event) => openNote(item?.href, event), []);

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
              placeholder="寻找一段记录，搜索标题、标签或摘要…" aria-label="搜索笔记"
              value={filters.query}
              onChange={event => updateFilters({ ...filters, query: event.target.value })}
              onKeyDown={event => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  updateFilters({ ...filters, query: '' });
                }
              }} />
            <kbd aria-hidden="true">/</kbd>
          </label>
          <div className="notes-result">
            <span id="notesCount" className="notes-count" aria-live="polite" aria-atomic="true">{pad(filtered.length)} <span>篇记录</span></span>
            {isFiltered && <button type="button" className="notes-clear" onClick={reset}>清除筛选 <span aria-hidden="true">×</span></button>}
          </div>
        </div>
        <div className="notes-categories" id="blogFilters" role="group" aria-label="笔记分类">
          {categories.map(category => (
            <button key={category} type="button" className={category === filters.category ? 'is-active' : ''}
              aria-pressed={category === filters.category}
              onClick={() => updateFilters({ ...filters, category })}>
              {category}<span>{pad(category === '全部' ? items.length : counts[category] || 0)}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <>
          <div className="notes-shelf">
            <div className="notes-section-label"><span>翻阅笔记</span><span>左右拖动 · 点击封面直接阅读</span></div>
            <div className="notes-stage">
              <FlexCarousel ref={carouselRef} items={filtered} preset="liquid" intro="rise"
                fit="portrait" cardHeight={0.5} gap={12} radius={14} squeeze={0.2}
                captions captureWheel={false} autoplay={false} onChange={onChange} onSelect={onSelect} />
            </div>
            <div className="notes-controls" role="group" aria-label="轮播操作">
              <span className="notes-position"><strong>{pad(currentNumber)}</strong><span>/ {pad(filtered.length)}</span></span>
              <span className="notes-hint">← → 切换 · Enter 阅读</span>
              <div className="notes-controls__buttons">
                <button type="button" className="notes-step" disabled={filtered.length < 2}
                  aria-label="上一篇笔记" onClick={() => carouselRef.current?.previous()}>←</button>
                <button type="button" className="notes-step" disabled={filtered.length < 2}
                  aria-label="下一篇笔记" onClick={() => carouselRef.current?.next()}>→</button>
              </div>
            </div>
          </div>
          {current && (
            <article className="notes-current" aria-label="当前笔记">
              <div className="notes-current__aside">
                <span className="notes-current__eyebrow">正在翻阅</span>
                <span className="notes-current__number" aria-hidden="true">{pad(currentNumber)}</span>
                <div className="notes-current__meta"><span>{current.category || '未分类'}</span><time dateTime={current.date}>{current.dateLabel}</time></div>
                {current.pinned && <span className="notes-pinned">置顶笔记</span>}
              </div>
              <div className="notes-current__body">
                <h2><a href={current.href}>{current.title}</a></h2>
                <p>{current.summary || '打开这篇笔记，继续阅读完整内容。'}</p>
                <div className="notes-current__bottom">
                  <div className="notes-tags" aria-label="笔记标签">{(current.tags || []).slice(0, 4).map(tag => <button key={tag} type="button" onClick={() => updateFilters({ query: tag, category: '全部' })}>#{tag}</button>)}</div>
                  <a className="notes-read" href={current.href}>阅读笔记 <span aria-hidden="true">↗</span></a>
                </div>
              </div>
            </article>
          )}
        </>
      ) : (
        <div className="notes-empty" id="notesEmpty" role="status">
          <span className="notes-empty__mark" aria-hidden="true">∅</span>
          <h2>{items.length ? '还没找到这段记录' : '等待第一篇记录'}</h2>
          <p>{items.length ? '试试更短的关键词，或切换一个分类。' : '新的学习与灵感，会慢慢填满这里。'}</p>
          {items.length > 0 && <button type="button" className="notes-empty__reset" id="notesReset" onClick={reset}>查看全部笔记 <span aria-hidden="true">↗</span></button>}
        </div>
      )}
      <footer className="notes-endnote"><span>记录 · 回看 · 继续生长</span><span>IRinsho / Notebook</span></footer>
    </section>
  );
}
