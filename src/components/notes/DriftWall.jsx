'use client';

// React Bits DriftWall, adapted for notes and an accessible, unique-link fallback.
// https://reactbits.dev/components/drift-wall
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildColumns, columnFactor, cycleOffset } from '../../lib/drift-wall.js';
import './DriftWall.css';

const EMPTY = [];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value, fallback, min, max) => clamp(Number.isFinite(value) ? value : fallback, min, max);

export default function DriftWall({
  items = EMPTY, columns = 5, tileWidth = 200, tileHeight = 132, gap = 18, radius = 14,
  tilt = 16, turn = -14, roll = 0, perspective = 1200, depth = 120, speed = 42,
  direction = 'up', variance = .45, parallax = .6, pauseOnHover = false,
  lift = 64, fade = .6, dim = .55, grayscale = false, overlayColor = '#060010',
  paused = false, onActiveChange, className = '', style
}) {
  const rootRef = useRef(null), planeRef = useRef(null), tracksRef = useRef([]);
  const callbackRef = useRef(onActiveChange);
  callbackRef.current = onActiveChange;
  const engineRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, over: false, column: -1 });
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false), [small, setSmall] = useState(false);
  const [keyboard, setKeyboard] = useState(false), [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const activeRef = useRef(-1);
  const [height, setHeight] = useState(600);
  const list = Array.isArray(items) ? items.filter(item => item && typeof item.image === 'string') : EMPTY;
  const itemsKey = JSON.stringify(list);
  const count = Math.round(finite(columns, 5, 1, 12));
  const w = finite(tileWidth, 200, 50, 800), h = finite(tileHeight, 132, 40, 800), spacing = finite(gap, 18, 0, 100);
  const settingsRef = useRef(null);
  const staticView = !mounted || reduced || small || keyboard;
  settingsRef.current = {
    staticView, disabled: staticView || paused || focused, tilt: finite(tilt, 16, -80, 80), turn: finite(turn, -14, -80, 80),
    roll: finite(roll, 0, -180, 180), depth: finite(depth, 120, 0, 1000),
    speed: finite(speed, 42, 0, 400), variance: finite(variance, .45, 0, .95),
    parallax: finite(parallax, .6, 0, 3), direction, pauseOnHover
  };
  const columnItems = useMemo(() => buildColumns(list, count), [itemsKey, count]);
  const meta = useMemo(() => columnItems.map(column => {
    const copyHeight = column.length * (h + spacing);
    return { copyHeight, copies: Math.max(2, Math.ceil(height * 1.6 / copyHeight) + 1) };
  }), [columnItems, h, spacing, height]);
  const activate = index => {
    if (activeRef.current === index) return;
    activeRef.current = index;
    setActiveIndex(index);
    if (list[index]) callbackRef.current?.(list[index]);
  };
  const release = () => {
    pointerRef.current.column = -1;
    if (activeRef.current !== -1) { activeRef.current = -1; setActiveIndex(-1); }
  };
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 760px), (pointer: coarse)');
    const update = () => { setReduced(motion.matches); setSmall(narrow.matches); };
    update(); setMounted(true);
    motion.addEventListener('change', update); narrow.addEventListener('change', update);
    const ro = new ResizeObserver(([entry]) => setHeight(Math.max(1, Math.round(entry.contentRect.height || 600))));
    if (rootRef.current) ro.observe(rootRef.current);
    return () => { motion.removeEventListener('change', update); narrow.removeEventListener('change', update); ro.disconnect(); };
  }, []);
  useEffect(() => {
    activeRef.current = -1; setActiveIndex(-1);
    pointerRef.current = { x: 0, y: 0, over: false, column: -1 };
    if (list[0]) callbackRef.current?.(list[0]);
  }, [itemsKey]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !columnItems.length) return undefined;
    let raf = 0, last = null, visible = true, alive = true;
    const offsets = meta.map((m, i) => m.copyHeight * ((i * .37) % 1));
    const velocities = meta.map(() => 0);
    const manualPending = meta.map(() => 0);
    const damped = { x: 0, y: 0 };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; last = null; };
    const hasManual = () => manualPending.some(v => Math.abs(v) > .1);
    const allowed = () => alive && visible && !document.hidden && (!settingsRef.current.disabled || hasManual());
    const transform = () => {
      const s = settingsRef.current;
      if (planeRef.current) planeRef.current.style.transform = `translate(-50%, -50%) scale(1.18) rotateX(${s.tilt + damped.y}deg) rotateY(${s.turn + damped.x}deg) rotateZ(${s.roll}deg) translateZ(${-s.depth}px)`;
      tracksRef.current.forEach((track, c) => { if (track) track.style.transform = `translate3d(0, ${-offsets[c]}px, 0)`; });
    };
    const start = () => { if (!raf && allowed()) { last = null; raf = requestAnimationFrame(tick); } };
    const tick = ts => {
      raf = 0;
      if (!allowed()) { last = null; return; }
      const dt = last === null ? 0 : clamp((ts - last) / 1000, 0, .05); last = ts;
      const s = settingsRef.current, pointer = pointerRef.current;
      const targetX = s.disabled ? 0 : pointer.x * s.parallax * 8;
      const targetY = s.disabled ? 0 : -pointer.y * s.parallax * 8;
      const damp = 1 - Math.exp(-dt / .12);
      damped.x += (targetX - damped.x) * damp; damped.y += (targetY - damped.y) * damp;
      let moving = Math.abs(targetX - damped.x) + Math.abs(targetY - damped.y) > .002;
      const manualEase = 1 - Math.exp(-dt / .09);
      meta.forEach((m, c) => {
        if (Math.abs(manualPending[c]) > .1) {
          const step = manualPending[c] * manualEase;
          manualPending[c] -= step;
          offsets[c] = cycleOffset(offsets[c], step, 1, m.copyHeight);
          moving = true;
        } else {
          manualPending[c] = 0;
        }
        if (!s.disabled) {
          const halted = pointer.over && s.pauseOnHover || pointer.column === c;
          const target = halted ? 0 : s.speed * columnFactor(c, s.variance) * (s.direction === 'up' ? 1 : -1) * (c % 2 === 0 ? 1 : -1);
          velocities[c] += (target - velocities[c]) * (1 - Math.exp(-dt / (target === 0 ? .16 : .28)));
          if (Math.abs(velocities[c]) < .001) velocities[c] = 0;
          offsets[c] = cycleOffset(offsets[c], velocities[c], dt, m.copyHeight);
          moving ||= Math.abs(target) > .001 || velocities[c] !== 0;
        }
      });
      transform();
      if (moving) raf = requestAnimationFrame(tick);
      else last = null;
    };
    const refresh = () => {
      if (!allowed()) { stop(); damped.x = damped.y = 0; transform(); }
      else { transform(); start(); }
    };
    const onWheel = event => {
      if (settingsRef.current.staticView || event.ctrlKey || event.metaKey) return;
      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-dw-col]');
      const col = hit && root.contains(hit) ? Number(hit.dataset.dwCol) : pointerRef.current.column;
      if (col < 0 || col >= meta.length) return;
      const rawDelta = event.deltaMode === 1 ? event.deltaY * 28 : event.deltaMode === 2 ? event.deltaY * 240 : event.deltaY;
      if (!rawDelta) return;
      event.preventDefault();
      pointerRef.current.column = col;
      manualPending[col] = clamp(manualPending[col] + rawDelta, -1400, 1400);
      start();
      requestAnimationFrame(() => {
        const nextHit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-dw-index]');
        if (nextHit && root.contains(nextHit)) activate(Number(nextHit.dataset.dwIndex));
      });
    };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
    io.observe(root);
    document.addEventListener('visibilitychange', refresh);
    root.addEventListener('wheel', onWheel, { passive: false });
    engineRef.current = { refresh, wake: start };
    transform(); start();
    return () => {
      alive = false; stop(); io.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      root.removeEventListener('wheel', onWheel);
      engineRef.current = null;
    };
  }, [meta, columnItems]);
  // Re-evaluate scheduling after React has committed pause, motion or focus changes.
  useEffect(() => { engineRef.current?.refresh(); });

  const onPointerMove = event => {
    if (staticView || event.pointerType === 'touch') return;
    const root = rootRef.current, rect = root?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    pointerRef.current.x = clamp((event.clientX - rect.left) / rect.width - .5, -.5, .5);
    pointerRef.current.y = clamp((event.clientY - rect.top) / rect.height - .5, -.5, .5);
    const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-dw-index]');
    if (!hit || !root.contains(hit)) release();
    else { pointerRef.current.column = Number(hit.dataset.dwCol); activate(Number(hit.dataset.dwIndex)); }
    engineRef.current?.wake();
  };
  const leave = () => {
    pointerRef.current = { x: 0, y: 0, over: false, column: -1 };
    release(); engineRef.current?.wake();
  };
  const tile = (item, index, copy, column) => <a
    key={`${copy}-${item.id || item.href || index}-${index}`} href={item.href || undefined}
    className={`drift-wall__tile${activeIndex === index ? ' is-active' : ''}`}
    tabIndex={-1} data-dw-index={index} data-dw-col={column}
    onPointerEnter={() => { pointerRef.current.column = column; activate(index); engineRef.current?.wake(); }}
  ><span className="drift-wall__inner">
    <img src={item.image} alt="" loading="lazy" decoding="async" draggable={false} onError={e => { e.currentTarget.hidden = true; }} />
    <span className="drift-wall__overlay" /><span className="drift-wall__tile-title">{item.title}</span>
  </span></a>;
  return <div ref={rootRef} className={`drift-wall ${className}`.trim()} data-static={staticView ? '' : undefined}
    data-empty={!list.length ? '' : undefined}
    role="group" aria-label="笔记封面墙"
    style={{ '--dw-tile-w': `${w}px`, '--dw-tile-h': `${h}px`, '--dw-gap': `${spacing}px`, '--dw-radius': `${finite(radius, 14, 0, 100)}px`,
      '--dw-perspective': `${finite(perspective, 1200, 200, 4000)}px`, '--dw-lift': `${finite(lift, 64, 0, 200)}px`,
      '--dw-dim': finite(dim, .55, 0, 1), '--dw-gray': grayscale ? 1 : 0, '--dw-overlay': overlayColor,
      '--dw-edge': `${(1 - finite(fade, .6, 0, 1)) * 100}%`, ...style }}
    onPointerMove={onPointerMove} onPointerEnter={() => { pointerRef.current.over = true; engineRef.current?.wake(); }} onPointerLeave={leave}
    onFocusCapture={e => { setFocused(true); if (e.target.closest('[data-dw-unique]')) setKeyboard(true); }}
    onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) { setFocused(false); setKeyboard(false); release(); } }}>
    {mounted && !!list.length && <div className="drift-wall__visual" aria-hidden="true">
      <div className="drift-wall__plane" ref={planeRef}>
        {columnItems.map((column, c) => <div className="drift-wall__col" key={c}>
          <div className="drift-wall__track" ref={el => { tracksRef.current[c] = el; }}>
            {Array.from({ length: meta[c].copies }, (_, copy) => column.map(({ item, index }) => tile(item, index, copy, c)))}
          </div>
        </div>)}
      </div>
    </div>}
    <ul className="drift-wall__list" data-dw-unique="">
      {list.map((item, index) => <li key={`${item.id || item.href || index}-${index}`}><a href={item.href || undefined} onFocus={() => activate(index)} onPointerEnter={() => activate(index)}>
        <span className="drift-wall__cover"><img src={item.image} alt="" loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} /></span>
        <span className="drift-wall__label">{item.title || '未命名笔记'}{item.category && <small>{item.category}</small>}</span>
      </a></li>)}
    </ul>
  </div>;
}
