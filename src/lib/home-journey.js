export const SETTLE_MS = 700;
export const ROUTE_COOLDOWN_MS = 1400;
const QUIET_MS = 180;
const COOLDOWN_KEY = 'irinsho:journey-until';

export function wheelDistance(event, viewportHeight) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.buttons || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return 0;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewportHeight : 1;
  return Math.sign(event.deltaY) * Math.min(100, Math.abs(event.deltaY * unit));
}

export function atBoundary(direction, top, viewport, total, tolerance = 4) {
  return direction < 0 ? top <= tolerance : top + viewport >= Math.max(viewport, total) - tolerance;
}

export function createIntentGate(now, cooldownUntil = 0) {
  let until = Math.max(now + SETTLE_MS, cooldownUntil), last = -Infinity, direction = 0, distance = 0, count = 0, quietRequired = true;
  return {
    reset(time, cooldown = 0) { until = Math.max(time + SETTLE_MS, cooldown); last = -Infinity; distance = count = direction = 0; quietRequired = true; },
    ready(time) { return time >= until; },
    wheel(delta, boundary, time) {
      const gap = time - last; last = time;
      if (time < until) { quietRequired = true; distance = count = 0; return false; }
      if (quietRequired) {
        if (gap < QUIET_MS) return false;
        quietRequired = false;
      }
      if (!delta || !boundary) { distance = count = direction = 0; return false; }
      const next = Math.sign(delta);
      if (gap > 320 || next !== direction) { distance = count = 0; }
      direction = next; distance += Math.abs(delta); count++;
      if (distance < 220 || count < 3) return false;
      distance = count = 0; quietRequired = true; until = time + ROUTE_COOLDOWN_MS;
      return true;
    }
  };
}

export function blocksJourney(target, root, view, keyboard = false) {
  if (!target || typeof target.closest !== 'function') return false;
  if (target.closest(keyboard
    ? 'a,button,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="dialog"]'
    : 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="dialog"]')) return true;
  // Nested scrollers own their gestures even at their own edge.
  for (let element = target; element && element !== root && element !== view.document.body; element = element.parentElement) {
    const style = view.getComputedStyle(element);
    if ((/(auto|scroll|overlay)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 2) ||
        (/(auto|scroll|overlay)/.test(style.overflowX) && element.scrollWidth > element.clientWidth + 2)) return true;
  }
  return false;
}

export function mountJourney(root, navigate, view = window) {
  const doc = view.document, main = root.closest('main') || doc.querySelector('main');
  const controller = new AbortController();
  const signal = controller.signal;
  const now = () => Date.now();
  const storedCooldown = () => { try { return Math.min(Number(view.sessionStorage.getItem(COOLDOWN_KEY)) || 0, now() + ROUTE_COOLDOWN_MS); } catch { return 0; } };
  const gate = createIntentGate(now(), storedCooldown());
  const timers = new Map();
  let disposed = false, navigating = false, generation = 0;
  const reduced = () => view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const restore = () => main?.classList.remove('hj-leaving', 'hj-entering');
  const delay = ms => new Promise(resolve => {
    const id = view.setTimeout(() => { timers.delete(id); resolve(); }, ms);
    timers.set(id, resolve);
  });
  const enter = () => {
    restore();
    if (!reduced()) { main?.classList.add('hj-entering'); delay(260).then(() => { if (!disposed) main?.classList.remove('hj-entering'); }); }
  };
  const linkFor = direction => root.querySelector(direction > 0 ? '[data-journey-next]' : '[data-journey-previous]');
  const boundary = direction => {
    const scrolling = doc.scrollingElement || doc.documentElement;
    return atBoundary(direction, view.scrollY ?? scrolling.scrollTop, view.innerHeight, scrolling.scrollHeight);
  };
  async function go(link) {
    if (!link || navigating || disposed || doc.hidden) return;
    navigating = true;
    const attempt = ++generation;
    const href = link.getAttribute('href');
    try {
      const destination = new URL(href, view.location.href);
      if (destination.origin !== view.location.origin) throw new Error('Journey routes must share an origin');
      try { view.sessionStorage.setItem(COOLDOWN_KEY, String(now() + ROUTE_COOLDOWN_MS)); } catch { /* Navigation still works without storage. */ }
      main?.classList.remove('hj-entering');
      if (!reduced()) { main?.classList.add('hj-leaving'); await delay(180); }
      if (disposed || attempt !== generation || doc.hidden) return;
      // A stalled navigation cannot leave the main content permanently transparent.
      await Promise.race([Promise.resolve(navigate(destination.pathname + destination.search + destination.hash)), delay(8000).then(() => { throw new Error('Navigation timed out'); })]);
    } catch {
      // Keep the native link available so the reader can retry or open it normally.
    } finally {
      if (!disposed && attempt === generation) { navigating = false; restore(); gate.reset(now()); }
    }
  }
  const onWheel = event => {
    if (navigating || disposed || doc.hidden || event.defaultPrevented || blocksJourney(event.target, main, view)) return;
    const delta = wheelDistance(event, view.innerHeight);
    if (!delta) return;
    const direction = Math.sign(delta), link = linkFor(direction);
    if (gate.wheel(delta, Boolean(link) && boundary(direction), now())) {
      event.preventDefault(); void go(link);
    }
  };
  const onKey = event => {
    if (disposed || doc.hidden || event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || blocksJourney(event.target, main, view, true)) return;
    const direction = event.key === 'PageDown' ? 1 : event.key === 'PageUp' ? -1 : 0;
    const link = direction && linkFor(direction);
    if (link && gate.ready(now()) && boundary(direction) && !navigating) { event.preventDefault(); void go(link); }
  };
  const onClick = event => {
    const link = event.target.closest?.('[data-journey-link]');
    if (!link || !(main || root).contains(link) || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); event.stopPropagation(); void go(link);
  };
  const reset = () => { generation++; navigating = false; restore(); gate.reset(now(), storedCooldown()); };
  view.addEventListener('wheel', onWheel, { passive: false, signal });
  view.addEventListener('keydown', onKey, { signal });
  (main || root).addEventListener('click', onClick, { signal });
  view.addEventListener('pageshow', reset, { signal });
  view.addEventListener('pagehide', reset, { signal });
  view.addEventListener('popstate', reset, { signal });
  doc.addEventListener('visibilitychange', reset, { signal });
  enter();
  return () => {
    disposed = true; controller.abort(); restore();
    for (const [id, resolve] of timers) { view.clearTimeout(id); resolve(); }
    timers.clear();
  };
}
