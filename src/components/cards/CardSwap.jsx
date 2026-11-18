import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { dragIntent, orderAt, springStep, wrapIndex, stackBounds, shouldAnimate, shouldAutoplay } from './card-swap-motion.js';
import './CardSwap.css';

export const Card = forwardRef(function Card({ children, className = '', ...props }, ref) {
  return <article ref={ref} className={`card-swap__card ${className}`.trim()} {...props}>{children}</article>;
});
const EMPTY = [];
const finite = (value, fallback, min, max) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback));

const CardSwap = forwardRef(function CardSwap({
  items = EMPTY, width = 460, height = 340, cardDistance = 60, verticalDistance = 70,
  depth = 90, visibleCards = 4, delay = 4000, pauseOnHover = true, skewAmount = 6,
  speed = 1, bounce = .35, autoplay = true, paused = false, hoverSpread = .12,
  parallax = .5, dim = .5, cardRadius = 18,
  onChange, className = '', style
}, ref) {
  const rootRef = useRef(null), cardRefs = useRef([]), engine = useRef(null);
  const settings = useRef(null), callback = useRef(onChange);
  const [active, setActive] = useState(0), [enhanced, setEnhanced] = useState(false);
  const list = Array.isArray(items) ? items.filter(item => item && typeof item.href === 'string') : EMPTY;
  const key = JSON.stringify(list);
  callback.current = onChange;
  settings.current = {
    count: list.length, paused, autoplay, pauseOnHover,
    distance: finite(cardDistance, 60, 0, 140), vertical: finite(verticalDistance, 70, 0, 140),
    skew: finite(skewAmount, 6, -20, 20), spread: finite(hoverSpread, .12, 0, .6),
    depth: finite(depth, 90, 0, 250), visible: Math.round(finite(visibleCards, 4, 1, 10)),
    parallax: finite(parallax, .5, 0, 1), delay: finite(delay, 4000, 1500, 60000),
    omega: Math.PI * 2 * 1.7 * finite(speed, 1, .2, 3),
    dampingRatio: 1 - .72 * finite(bounce, .35, 0, 1)
  };
  useImperativeHandle(ref, () => ({ next: () => engine.current?.step(1), prev: () => engine.current?.step(-1) }), []);
  useEffect(() => { engine.current?.refresh(); });

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !list.length) { setActive(0); return undefined; }
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const ac = new AbortController();
    const listen = (target, type, handler, options = {}) => target.addEventListener(type, handler, { ...options, signal: ac.signal });
    let alive = true, visible = false, hovered = false, focused = false;
    let raf = 0, timer = 0, last = 0, index = 0, order = orderAt(0, list.length);
    let phase = 'idle', exiting = -1, exitX = 0, exitY = 0;
    let suppressClick = false, suppressTimer = 0, focusTimer = 0;
    const pointer = { id: -1, x: 0, y: 0, down: false, dragging: false, cancelled: false, dx: 0, dy: 0 };
    const look = { x: 0, y: 0 };
    const positions = list.map((_, i) => ({ x: i * settings.current.distance, y: -i * settings.current.vertical, z: -i * settings.current.depth, vx: 0, vy: 0, vz: 0 }));
    const state = () => ({ alive, visible, hidden: document.hidden, paused: settings.current.paused, reduced: media.matches,
      hovered: hovered && settings.current.pauseOnHover, focused, count: list.length, busy: phase !== 'idle' || pointer.down });
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; last = 0; };
    const clearAuto = () => { clearTimeout(timer); timer = 0; };
    const notify = () => {
      const moveFocus = focused;
      setActive(index); callback.current?.(index);
      clearTimeout(focusTimer);
      if (moveFocus) focusTimer = setTimeout(() => {
        if (alive && root.contains(document.activeElement)) cardRefs.current[index]?.querySelector('a')?.focus({ preventScroll: true });
      }, 0);
    };
    const targetFor = (itemIndex) => {
      const depth = order.indexOf(itemIndex), s = settings.current;
      if (itemIndex === exiting) return { x: exitX, y: exitY, z: 80 };
      const q = Math.min(depth, s.visible - 1), spread = hovered ? 1 + s.spread : 1;
      return { x: q * s.distance * spread, y: -q * s.vertical * spread, z: -q * s.depth };
    };
    const paint = () => cardRefs.current.forEach((card, i) => {
      if (!card || !positions[i]) return;
      const p = positions[i], depth = order.indexOf(i);
      const dx = pointer.dragging && i === index ? pointer.dx : 0;
      const dy = pointer.dragging && i === index ? pointer.dy : 0;
      card.style.transform = `translate3d(${p.x + dx}px,${p.y + dy}px,${p.z}px) skewY(${settings.current.skew}deg) rotateX(${-look.y}deg) rotateY(${look.x}deg)`;
      card.style.zIndex = String(i === exiting ? list.length + 1 : list.length - depth);
      card.style.opacity = depth >= settings.current.visible && i !== exiting ? '0' : '1';
      card.style.visibility = depth >= settings.current.visible && i !== exiting ? 'hidden' : 'visible';
      card.style.pointerEvents = i === index ? 'auto' : 'none';
      card.style.setProperty('--cs-shade', String(Math.min(1, depth / Math.max(1, settings.current.visible - 1)) * finite(dim, .5, 0, 1) * .62));
    });
    const auto = () => {
      clearAuto();
      if (settings.current.autoplay && shouldAutoplay(state())) timer = setTimeout(() => { timer = 0; step(1, false); }, settings.current.delay);
    };
    const wake = () => {
      if (!raf && shouldAnimate({ ...state(), paused: false })) { last = 0; raf = requestAnimationFrame(tick); }
    };
    const settleInstantly = () => {
      exiting = -1;
      positions.forEach((p, i) => Object.assign(p, targetFor(i), { vx: 0, vy: 0, vz: 0 }));
      phase = 'idle'; paint(); auto();
    };
    const tick = now => {
      raf = 0;
      if (!shouldAnimate({ ...state(), paused: false })) { last = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, .04) : 0; last = now;
      let moving = false;
      positions.forEach((p, i) => {
        const target = targetFor(i);
        for (const axis of ['x', 'y', 'z']) {
          const velocity = `v${axis}`;
          const omega = phase === 'exit' && i === exiting ? Math.PI * 2 * 1.9 : settings.current.omega;
          const damping = 2 * omega * (phase === 'exit' && i === exiting ? 1 : settings.current.dampingRatio);
          const next = springStep(p[axis], p[velocity], target[axis], dt, omega * omega, damping);
          p[axis] = next.value; p[velocity] = next.velocity;
          if (Math.abs(p[axis] - target[axis]) > .15 || Math.abs(p[velocity]) > .5) moving = true;
          else { p[axis] = target[axis]; p[velocity] = 0; }
        }
      });
      paint();
      if (exiting >= 0 && positions[exiting].y > (cardRefs.current[exiting]?.offsetHeight || 340) + 12) {
        const old = exiting;
        exiting = -1;
        const target = targetFor(old);
        Object.assign(positions[old], { x: target.x, y: target.y, z: target.z - 60, vx: 0, vy: 0, vz: 0 });
        phase = 'settle'; moving = true;
      }
      if (moving) raf = requestAnimationFrame(tick);
      else { phase = 'idle'; last = 0; auto(); }
    };
    const step = (direction, user = true) => {
      if (!alive || list.length < 2 || (!user && settings.current.paused) || document.hidden || !visible || exiting >= 0 || pointer.down) return;
      clearAuto();
      const previousIndex = index;
      index = wrapIndex(index + direction, list.length); order = orderAt(index, list.length);
      const cardHeight = cardRefs.current[index]?.offsetHeight || 340;
      if (direction > 0) {
        exiting = previousIndex;
        exitX = pointer.cancelled ? 0 : pointer.dx * 2;
        exitY = (cardHeight + 12) * 1.3 + Math.max(0, pointer.dy);
        phase = 'exit';
      } else {
        exiting = -1;
        Object.assign(positions[index], { x: 0, y: 1.3 * (cardHeight + 12), z: 0, vx: 0, vy: 0, vz: 0 });
        phase = 'settle';
      }
      pointer.dx = pointer.dy = 0;
      paint(); notify();
      if (media.matches) settleInstantly(); else wake();
    };
    const release = () => {
      const id = pointer.id;
      pointer.down = pointer.dragging = false; pointer.id = -1;
      root.removeAttribute('data-dragging');
      if (id >= 0 && root.hasPointerCapture?.(id)) root.releasePointerCapture(id);
    };
    const cancel = () => {
      const moved = pointer.dragging;
      release(); pointer.dx = pointer.dy = 0; pointer.cancelled = true;
      if (moved) suppress();
      paint(); auto();
    };
    const suppress = () => { suppressClick = true; clearTimeout(suppressTimer); suppressTimer = setTimeout(() => { suppressClick = false; }, 400); };
    listen(root, 'pointerdown', e => {
      if (e.isPrimary === false || pointer.down) { cancel(); return; }
      if (e.button !== 0 || !e.target.closest('[data-card-front="true"]') || exiting >= 0) return;
      clearAuto(); pointer.id = e.pointerId; pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.down = true; pointer.cancelled = false; pointer.dx = pointer.dy = 0;
    });
    listen(window, 'pointerdown', e => { if (pointer.down && e.pointerId !== pointer.id) cancel(); });
    listen(window, 'pointermove', e => {
      if (!pointer.down || pointer.id !== e.pointerId) return;
      const scale = Number.parseFloat(root.style.getPropertyValue('--cs-scale')) || 1;
      pointer.dx = (e.clientX - pointer.x) / scale; pointer.dy = (e.clientY - pointer.y) / scale;
      const intent = dragIntent(pointer.dx, pointer.dy, e.pointerType === 'touch');
      if (!pointer.dragging && intent === 'scroll') { suppress(); cancel(); return; }
      if (!pointer.dragging && intent === 'drag') {
        pointer.dragging = true; suppress();
        root.setAttribute('data-dragging', '');
        try { root.setPointerCapture(e.pointerId); } catch { /* window listeners still release */ }
      }
      if (pointer.dragging) { if (e.cancelable) e.preventDefault(); paint(); }
    }, { passive: false });
    listen(window, 'pointerup', e => {
      if (!pointer.down || pointer.id !== e.pointerId) return;
      const dragged = pointer.dragging;
      if (dragged) { positions[index].x += pointer.dx; positions[index].y += pointer.dy; }
      release();
      if (dragged) {
        suppress();
        if (Math.hypot(pointer.dx, pointer.dy) > 45 && list.length > 1) step(pointer.dx < -30 ? -1 : 1);
        else {
          pointer.dx = pointer.dy = 0;
          if (media.matches) settleInstantly();
          else { phase = 'settle'; paint(); wake(); }
        }
      } else auto();
    });
    listen(window, 'pointercancel', e => { if (pointer.down && e.pointerId === pointer.id) cancel(); });
    listen(window, 'blur', cancel);
    listen(root, 'lostpointercapture', e => { if (pointer.down && e.pointerId === pointer.id) cancel(); });
    listen(root, 'click', e => {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
    }, { capture: true });
    listen(root, 'dragstart', e => e.preventDefault());
    listen(root, 'pointerenter', e => {
      if (e.pointerType === 'touch') return;
      hovered = true; clearAuto();
      if (phase === 'exit') return;
      phase = 'settle'; if (media.matches) settleInstantly(); else wake();
    });
    listen(root, 'pointerleave', () => {
      hovered = false; look.x = look.y = 0;
      if (media.matches) { settleInstantly(); return; }
      if (phase === 'idle') phase = 'settle';
      paint(); wake();
    });
    listen(root, 'pointermove', e => {
      if (media.matches || e.pointerType === 'touch' || pointer.down) return;
      const rect = root.getBoundingClientRect();
      look.x = (e.clientX - rect.left - rect.width / 2) / rect.width * 10 * settings.current.parallax;
      look.y = (e.clientY - rect.top - rect.height / 2) / rect.height * 10 * settings.current.parallax;
      paint();
    });
    listen(root, 'focusin', () => { focused = true; clearAuto(); });
    listen(root, 'focusout', e => { if (!root.contains(e.relatedTarget)) { focused = false; auto(); wake(); } });
    listen(root, 'keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        e.preventDefault(); step(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
      }
      if (e.key === 'Escape' && pointer.down) cancel();
    });
    const refresh = () => {
      stop();
      if (!alive) return;
      if (document.hidden || !visible) { release(); return; }
      if (media.matches) { look.x = look.y = 0; settleInstantly(); return; }
      if (phase !== 'idle') wake(); else auto();
    };
    const resize = () => {
      const first = cardRefs.current[0];
      if (!first) return;
      const s = settings.current, spread = 1 + s.spread;
      const bounds = stackBounds(first.offsetWidth || 460, first.offsetHeight || 340,
        Math.min(list.length, s.visible), s.distance * spread, s.vertical * spread, s.depth, s.skew);
      root.style.setProperty('--cs-scale', String(Math.min(root.clientWidth / bounds.width, root.clientHeight / bounds.height, 1)));
      root.style.setProperty('--cs-center-x', `${-bounds.x}px`);
      root.style.setProperty('--cs-center-y', `${-bounds.y}px`);
    };
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(root);
    const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); refresh(); });
    observer.observe(root);
    listen(document, 'visibilitychange', refresh);
    listen(media, 'change', refresh);
    engine.current = { step, refresh };
    setEnhanced(true); notify(); paint();
    return () => { alive = false; stop(); clearTimeout(suppressTimer); clearTimeout(focusTimer); ac.abort(); observer.disconnect(); resizeObserver.disconnect(); release(); engine.current = null; };
  }, [key]);

  return <div ref={rootRef} className={`card-swap ${enhanced ? 'card-swap--ready' : ''} ${className}`.trim()}
    style={{ '--cs-radius': `${finite(cardRadius, 18, 0, 60)}px`, '--cs-dim': finite(dim, .5, 0, 1), '--cs-width': typeof width === 'number' ? `${width}px` : width, '--cs-height': typeof height === 'number' ? `${height}px` : height, ...style }}
    role="region" aria-roledescription="卡片组" aria-label="最近笔记">
    {list.length ? <div className="card-swap__stage">{list.map((item, i) => <Card key={item.id || item.href} ref={element => { cardRefs.current[i] = element; }}
      data-swap-index={i} data-card-front={i === active ? 'true' : 'false'} aria-hidden={enhanced && i !== active ? true : undefined}>
      <a data-card-swap-link="" href={item.href} tabIndex={enhanced && i !== active ? -1 : undefined} draggable={false} className="card-swap__link">
        <header className="card-swap__header"><span className="card-swap__dot" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6" /></svg></span><h3>{item.title || '未命名笔记'}</h3><span aria-hidden="true">↗</span></header>
        <div className="card-swap__image">{item.image && <img src={item.image} alt="" loading={i === 0 ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={e => { e.currentTarget.hidden = true; }} />}</div>
        <footer className="card-swap__meta"><span>{item.category || '未分类'}</span><time dateTime={item.date}>{item.dateLabel}</time></footer>
      </a>
    </Card>)}</div> : <p className="card-swap__empty">还没有发布的笔记。</p>}
    {enhanced && list.length > 0 && <span className="card-swap__live" aria-live="polite" aria-atomic="true">{list[active]?.title}，第 {active + 1} / {list.length} 篇</span>}
  </div>;
});
export default CardSwap;
