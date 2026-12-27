/* =========================================================
 *  motion-craft.js —— 移植自 OnlyScripts (misayos.xyz) 的轻量动效引擎
 *  ---------------------------------------------------------
 *  零重库依赖：
 *    1. 四角星芒粒子 Canvas (.magic-sparkles) —— 悬停加速漂浮 + 点击 30 颗爆裂
 *    2. 页脚双相位点阵波浪 Canvas (.outro-wave) —— 限 30fps + 离屏停画
 *    3. 胶囊 → 大卡片变形展开 (.pass-morph) —— inert 无障碍 + Esc 归位焦点 + 按需挂载粒子
 *    4. 顶部圆点胶囊章节导航 (.capsule-site-nav) —— 3s 自动休眠 / 顶部 80px 唤醒
 * ======================================================= */

const SPARKLE_PAD = 40;
const SPARKLE_PALETTES = {
  rose: {
    inside: ['#fff', '#fff4f7', '#ffd6e2', '#ff85ab'],
    outside: ['#f2749a', '#ff99b8', '#ffe4ec', '#ff4d82', '#d7b8ff'],
  },
  cyan: {
    inside: ['#fff', '#e8faff', '#bdeeff', '#62c2ff'],
    outside: ['#349dff', '#62c2ff', '#e8faff', '#b5e6ff', '#81aaff'],
  },
  lime: {
    inside: ['#fff', '#f8ffd4', '#d1ff50', '#81bf05'],
    outside: ['#b4ee20', '#d1ff50', '#f1ffbc', '#a2da0b', '#dfff7c'],
  },
};

const rand = (min, max) => min + Math.random() * (max - min);
const reducedQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 1. 四角星芒粒子 Canvas ---------- */
export function mountSparkles(host, paletteName = 'rose') {
  if (!host || host.querySelector(':scope > .magic-sparkles')) return () => {};
  const palette = SPARKLE_PALETTES[paletteName] || SPARKLE_PALETTES.rose;
  const canvas = document.createElement('canvas');
  canvas.className = 'magic-sparkles';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  const reduce = reducedQuery();
  const starPath = new Path2D('M0 -1 Q.12 -.12 1 0 Q.12 .12 0 1 Q-.12 .12 -1 0 Q-.12 -.12 0 -1Z');
  const pool = Array.from({ length: 160 }, () => ({ live: false }));
  let w = 0, h = 0, radius = 0, straight = 0;
  let visible = false, raf = 0, last = 0, spawnAcc = 0;

  function resize() {
    w = host.offsetWidth || 1;
    h = host.offsetHeight || 1;
    radius = h / 2;
    straight = Math.max(0, w / 2 - radius);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round((w + SPARKLE_PAD * 2) * dpr);
    canvas.height = Math.round((h + SPARKLE_PAD * 2) * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, canvas.width / 2, canvas.height / 2);
  }

  function spawn(kind, x, y, vx, vy, size, life, colors) {
    const p = pool.find(item => !item.live);
    if (!p) return;
    Object.assign(p, {
      kind, x, y, vx, vy, size, life, age: 0, live: true,
      color: colors[Math.floor(Math.random() * colors.length)],
      angle: rand(0, Math.PI),
      spin: kind === 'burst' ? rand(-6, 6) : rand(-1.2, 1.2),
    });
  }

  function spawnDrift(hovered) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const perimeter = rand(0, 2 * straight + Math.PI * radius);
    const onFlat = perimeter < 2 * straight;
    const theta = onFlat
      ? side * Math.PI / 2
      : (perimeter - 2 * straight) / radius - Math.PI / 2 + (side < 0 ? Math.PI : 0);
    const x = onFlat ? perimeter - straight : side * straight + Math.cos(theta) * radius;
    const y = Math.sin(theta) * radius;
    const speed = hovered ? rand(26, 52) : rand(12, 26);
    const dir = theta + rand(-0.6, 0.6);
    spawn('drift', x, y, Math.cos(dir) * speed, Math.sin(dir) * speed - (hovered ? 9 : 6), rand(2.8, 5.8), 4.8, palette.outside);
  }

  function onPointerDown(event) {
    if (reduce.matches || event.button !== 0) return;
    const rect = host.getBoundingClientRect();
    const ox = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * w;
    const oy = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * h;
    for (let i = 0; i < 30; i++) {
      const a = i * Math.PI / 15 + rand(-0.15, 0.15);
      const sp = rand(110, 260);
      spawn('burst', ox, oy, Math.cos(a) * sp, Math.sin(a) * sp, rand(3, 7.8), rand(0.6, 1.1), i % 3 ? palette.outside : palette.inside);
    }
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const hovered = host.matches(':hover');
    spawnAcc += (hovered ? 38 : 9) * dt;
    while (spawnAcc >= 1) {
      spawnDrift(hovered);
      spawnAcc -= 1;
    }

    ctx.clearRect(-w / 2 - SPARKLE_PAD, -h / 2 - SPARKLE_PAD, w + SPARKLE_PAD * 2, h + SPARKLE_PAD * 2);
    for (const p of pool) {
      if (!p.live) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (p.kind === 'burst') {
        const drag = Math.pow(0.04, dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 40 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      const edge = Math.min(w / 2 + SPARKLE_PAD - Math.abs(p.x), h / 2 + SPARKLE_PAD - Math.abs(p.y));
      if (edge <= 0 || t >= 1) {
        p.live = false;
        continue;
      }
      let alpha = 1 - t * t;
      if (p.kind === 'drift') {
        const dist = Math.hypot(Math.max(0, Math.abs(p.x) - straight), p.y) - radius;
        alpha = Math.max(0, Math.min(1, dist / 20, edge / 20, p.age / 0.35));
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(alpha * p.size, alpha * p.size);
      ctx.globalAlpha = p.kind === 'drift' ? alpha * 0.85 : alpha;
      ctx.fillStyle = p.color;
      ctx.fill(starPath);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduce.matches) {
      resize();
      ctx.clearRect(-w / 2 - SPARKLE_PAD, -h / 2 - SPARKLE_PAD, w + SPARKLE_PAD * 2, h + SPARKLE_PAD * 2);
      return;
    }
    if (visible && !document.hidden) {
      resize();
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    sync();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener('pointerdown', onPointerDown);
  reduce.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  resize();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    host.removeEventListener('pointerdown', onPointerDown);
    reduce.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    canvas.remove();
  };
}

/* ---------- 2. 页脚双相位点阵波浪 Canvas ---------- */
function mountOutroWave(canvas) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return () => {};
  const reduce = reducedQuery();
  const { sin, cos, exp } = Math;
  let width = 0, height = 0, raf = 0, elapsed = 0, last = 0, visible = false;

  function glow(x, y, rx, ry, color) {
    ctx.save();
    ctx.translate(x * width, y * height);
    ctx.scale(Math.max(1, rx * width), Math.max(1, ry * height));
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function paint(time) {
    ctx.clearRect(0, 0, width, height);
    glow(0.48 + 0.15 * sin(time * 0.33), 0.9, 0.35, 0.83, '#32939738');
    glow(0.76 + 0.12 * cos(time * 0.4), 0.79, 0.26, 0.68, '#d778a828');
    glow(0.18 + 0.16 * cos(time * 0.27), 0.94, 0.44, 0.84, '#174aa12b');

    const step = Math.max(5.5, width / 210, height / 64);
    const dot = Math.max(1.2, step * 0.22);
    const span = Math.min(1, width / 920);
    const phase = time * 0.62;
    for (let x = -step * 2; x < width + step * 2; x += step) {
      const u = 0.5 + (x / width - 0.5) * span;
      const crest = 0.62 + 0.09 * sin(8 * u - phase) + 0.066 * cos(19 * u + phase);
      const wave = sin(23 * u - phase * 1.3);
      const envelope = 0.73 + 0.27 * cos(16 * u + phase * 0.7);
      const light = 0.55 + 0.45 * sin(9 * u - 0.5 * phase);
      ctx.fillStyle = `rgb(${Math.round(92 + 120 * light)}, ${Math.round(140 + 55 * light)}, 245)`;
      for (let y = 0; y < height + step * 3; y += step) {
        const v = y / height;
        const fold = cos(14 * u + 4 * v + phase);
        const d = (v - crest - 0.075 * fold) / 0.28;
        const shimmer = 0.5 + 0.5 * sin(32 * u - 5 * v - phase + 1.8 * wave);
        const alpha = exp(-d * d) * envelope * (0.06 + 0.65 * shimmer);
        if (alpha < 0.025) continue;
        const dx = step * (1.4 * sin(6 * v + phase + 5 * u) + 0.85 * fold);
        const dy = step * (1.7 * wave + 1.5 * sin(15 * u - 4 * v + phase));
        ctx.globalAlpha = alpha;
        ctx.fillRect(x + dx, y + dy, dot, dot * (0.8 + 0.35 * shimmer));
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!last || now - last >= 1000 / 30 - 1) {
      if (last) elapsed += Math.min(now - last, 100) / 1000;
      last = now;
      paint(elapsed);
    }
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = last = 0;
    if (!visible || document.hidden) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce.matches) paint(0);
    else raf = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(sync);
  const io = new IntersectionObserver(entries => {
    visible = !!entries[entries.length - 1]?.isIntersecting;
    sync();
  }, { rootMargin: '80px' });
  ro.observe(canvas);
  io.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', sync);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', sync);
    reduce.removeEventListener('change', sync);
  };
}

/* ---------- 3. 胶囊 → 大卡片变形展开 (.pass-morph) ---------- */
function mountMorphPasses(signal) {
  const cleanups = [];
  document.querySelectorAll('[data-pass-morph]').forEach(card => {
    const btn = card.querySelector(':scope > button');
    const link = card.querySelector(':scope > a');
    if (!btn || !link) return;
    let sparkleCleanup = null;

    const setOpen = next => {
      const open = Boolean(next);
      card.dataset.open = String(open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        link.removeAttribute('inert');
        if (!sparkleCleanup) {
          sparkleCleanup = mountSparkles(link, card.dataset.accent || 'rose');
        }
      } else {
        link.setAttribute('inert', '');
        sparkleCleanup?.();
        sparkleCleanup = null;
      }
    };

    setOpen(false);
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setOpen(true); }, { signal });
    card.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' && link !== document.activeElement) setOpen(false);
    }, { signal });
    card.addEventListener('focusout', e => {
      if (!card.contains(e.relatedTarget)) setOpen(false);
    }, { signal });
    card.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.focus();
      }
    }, { signal });
    btn.addEventListener('click', e => {
      const isMouse = e.detail && e.pointerType === 'mouse';
      setOpen(isMouse ? true : card.dataset.open !== 'true');
    }, { signal });

    cleanups.push(() => { sparkleCleanup?.(); sparkleCleanup = null; });
  });
  return () => cleanups.forEach(fn => fn());
}

/* ---------- 4. 顶部圆点胶囊章节导航 ---------- */
function mountCapsuleNav(signal) {
  const nav = document.querySelector('[data-capsule-nav]');
  if (!nav) return () => {};
  const items = [...nav.querySelectorAll('.capsule-item')];
  const sections = [...document.querySelectorAll('[data-chapter]')];
  if (!items.length || !sections.length) return () => {};

  let idleTimer = 0;
  let awake = true;
  let scrolled = window.scrollY > 140;
  let activeId = sections[0]?.dataset.chapter || '';

  const setExpanded = id => {
    items.forEach(item => {
      const match = item.dataset.target === id;
      item.dataset.expanded = String(match);
    });
  };
  const clearIdle = () => { clearTimeout(idleTimer); idleTimer = 0; };
  const sleep = () => { clearIdle(); awake = false; nav.dataset.awake = 'false'; };
  const wake = () => { clearIdle(); awake = true; nav.dataset.awake = 'true'; };
  const scheduleSleep = () => {
    if (!idleTimer && awake && scrolled && !nav.matches(':hover') && !nav.contains(document.activeElement)) {
      idleTimer = setTimeout(sleep, 3000);
    }
  };
  const syncScroll = () => {
    scrolled = window.scrollY > 140;
    nav.dataset.scrolled = String(scrolled);
    if (!scrolled) {
      clearIdle();
      awake = false;
      nav.dataset.awake = 'false';
    } else if (!awake && !idleTimer) {
      wake();
      scheduleSleep();
    }
  };

  nav.dataset.ready = 'true';
  syncScroll();
  setExpanded(activeId);
  window.addEventListener('scroll', syncScroll, { passive: true, signal });

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        activeId = entry.target.dataset.chapter || activeId;
        setExpanded(activeId);
      }
    });
  }, { rootMargin: '-35% 0px -45% 0px', threshold: 0 });
  sections.forEach(sec => io.observe(sec));

  items.forEach(item => {
    item.addEventListener('pointerenter', () => { wake(); setExpanded(item.dataset.target); }, { signal });
    item.addEventListener('focusin', () => { wake(); setExpanded(item.dataset.target); }, { signal });
  });
  nav.addEventListener('pointerleave', () => { setExpanded(activeId); scheduleSleep(); }, { signal });
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (nav.contains(e.target)) return;
    if (e.clientY <= 80) {
      if (!awake) wake();
      clearIdle();
    } else {
      scheduleSleep();
    }
  }, { passive: true, signal });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') sleep(); }, { signal });

  return () => {
    clearIdle();
    io.disconnect();
  };
}

let disposeCraft = () => {};
function bootMotionCraft() {
  disposeCraft();
  const ac = new AbortController();
  const { signal } = ac;
  const cleanups = [];

  // 四角星芒粒子按钮
  document.querySelectorAll('[data-sparkles]').forEach(el => {
    cleanups.push(mountSparkles(el, el.dataset.sparkles || 'rose'));
  });
  // 页脚波浪
  document.querySelectorAll('.outro-wave').forEach(canvas => {
    cleanups.push(mountOutroWave(canvas));
  });
  // 胶囊变形展开
  cleanups.push(mountMorphPasses(signal));
  // 顶部圆点胶囊导航
  cleanups.push(mountCapsuleNav(signal));

  disposeCraft = () => {
    ac.abort();
    cleanups.forEach(fn => fn?.());
    disposeCraft = () => {};
  };
}

document.addEventListener('astro:before-swap', () => disposeCraft());
document.addEventListener('astro:page-load', bootMotionCraft);
bootMotionCraft();
