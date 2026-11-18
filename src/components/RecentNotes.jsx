import { useCallback, useRef, useState } from 'react';
import CardSwap from './cards/CardSwap.jsx';
import './RecentNotes.css';

export default function RecentNotes({ items, allHref }) {
  const stack = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const changed = useCallback(value => setIndex(value), []);
  const current = items[index] || items[0];
  return <section className="recent-notes" aria-labelledby="recentTitle">
    <div className="recent-notes__intro">
      <p className="recent-notes__eyebrow">02 / RECENT NOTES</p>
      <h1 id="recentTitle">最近笔记<span>.</span></h1>
      <p className="recent-notes__lead">新写下的想法，<br />换一张，继续翻阅。</p>
      {current && <div className="recent-notes__detail">
        <p className="recent-notes__meta"><span>{current.category || '未分类'}</span><time dateTime={current.date}>{current.dateLabel}</time></p>
        <h2><a href={current.href}>{current.title}</a></h2>
        {current.summary && <p>{current.summary}</p>}
        <a className="recent-notes__read" href={current.href}>阅读这篇笔记 <span aria-hidden="true">↗</span></a>
      </div>}
      <a className="recent-notes__all" href={allHref}>查看全部笔记 →</a>
    </div>
    <div className="recent-notes__showcase">
      {items.length ? <>
        <div className="recent-notes__stack">
          <CardSwap ref={stack} items={items} width={460} height={340} cardDistance={60} verticalDistance={70}
            depth={90} skewAmount={6} visibleCards={4} delay={4000} theme="light" paused={paused} onChange={changed} />
        </div>
        <div className="recent-notes__controls" role="group" aria-label="笔记卡组控制">
          <span className="recent-notes__count" aria-live="polite">{String(index + 1).padStart(2, '0')} <span>/ {String(items.length).padStart(2, '0')}</span></span>
          <button type="button" disabled={items.length < 2} onClick={() => stack.current?.prev()} aria-label="上一张笔记">←</button>
          <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? '继续轮换' : '暂停轮换'}</button>
          <button type="button" disabled={items.length < 2} onClick={() => stack.current?.next()} aria-label="下一张笔记">→</button>
        </div>
        <p className="recent-notes__hint">拖动切换卡片 · 点击标题或封面阅读</p>
      </> : <p className="recent-notes__empty">还没有发布的笔记。</p>}
    </div>
  </section>;
}
