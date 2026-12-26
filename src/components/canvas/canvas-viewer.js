const viewers = new WeakMap();

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function init(root) {
  if (viewers.has(root)) return;
  const controller = new AbortController();
  const { signal } = controller;

  const stage = root.querySelector('[data-canvas-stage]');
  const world = root.querySelector('[data-canvas-world]');
  const readout = root.querySelector('[data-canvas-zoom]');
  const outline = root.querySelector('[data-canvas-outline]');
  const outlineBtn = root.querySelector('[data-canvas-outline-toggle]');
  const fsBtn = root.querySelector('[data-canvas-fullscreen]');
  const dialog = root.querySelector('[data-canvas-dialog]');
  const dialogBody = root.querySelector('[data-canvas-dialog-body]');
  if (!stage || !world) return;

  const bounds = JSON.parse(root.dataset.bounds || '{"minX":0,"minY":0,"width":800,"height":600}');
  const edges = Array.from(world.querySelectorAll('.canvas-edge'));
  const nodes = Array.from(world.querySelectorAll('.canvas-node--card'));

  let tx = 0;
  let ty = 0;
  let scale = 1;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startTx = 0;
  let startTy = 0;
  let moved = false;
  let selectedId = '';
  let pinchStart = null;
  let animFrame = 0;

  const apply = () => {
    world.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    stage.style.backgroundPosition = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
    const gridSize = clamp(24 * scale, 12, 48);
    stage.style.backgroundSize = `${gridSize.toFixed(1)}px ${gridSize.toFixed(1)}px`;
    if (readout) readout.textContent = `${Math.round(scale * 100)}%`;
  };

  const animateTo = (nextTx, nextTy, nextScale) => {
    cancelAnimationFrame(animFrame);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      tx = nextTx; ty = nextTy; scale = nextScale; apply(); return;
    }
    const fromTx = tx, fromTy = ty, fromS = scale;
    const t0 = performance.now();
    const dur = 240;
    const step = (now) => {
      if (signal.aborted) return;
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      tx = fromTx + (nextTx - fromTx) * ease;
      ty = fromTy + (nextTy - fromTy) * ease;
      scale = fromS + (nextScale - fromS) * ease;
      apply();
      if (p < 1) animFrame = requestAnimationFrame(step);
    };
    animFrame = requestAnimationFrame(step);
  };

  const fitBox = (box, padding = 48, maxScale = 1.1, animate = false) => {
    const sw = Math.max(100, stage.clientWidth);
    const sh = Math.max(100, stage.clientHeight);
    const s = clamp(Math.min((sw - padding * 2) / box.width, (sh - padding * 2) / box.height), 0.08, maxScale);
    const cx = box.minX + box.width / 2;
    const cy = box.minY + box.height / 2;
    const nextTx = sw / 2 - cx * s;
    const nextTy = sh / 2 - cy * s;
    if (animate) animateTo(nextTx, nextTy, s);
    else { tx = nextTx; ty = nextTy; scale = s; apply(); }
  };

  const fitAll = (animate = false) => fitBox(bounds, 56, 1.05, animate);

  const zoomAt = (factor, clientX, clientY) => {
    cancelAnimationFrame(animFrame);
    const rect = stage.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const nextScale = clamp(scale * factor, 0.08, 2.5);
    const ratio = nextScale / scale;
    tx = px - (px - tx) * ratio;
    ty = py - (py - ty) * ratio;
    scale = nextScale;
    apply();
  };

  const reset100 = () => {
    const sw = Math.max(100, stage.clientWidth);
    const sh = Math.max(100, stage.clientHeight);
    const cx = bounds.minX + bounds.width / 2;
    const cy = bounds.minY + bounds.height / 2;
    animateTo(sw / 2 - cx, sh / 2 - cy, 1);
  };

  const clearSelection = () => {
    selectedId = '';
    root.classList.remove('has-selection');
    nodes.forEach((n) => n.classList.remove('is-selected', 'is-related'));
    edges.forEach((e) => e.classList.remove('is-related'));
  };

  const selectNode = (id) => {
    if (!id || selectedId === id) { clearSelection(); return; }
    selectedId = id;
    root.classList.add('has-selection');
    const related = new Set([id]);
    edges.forEach((e) => {
      const hit = e.dataset.from === id || e.dataset.to === id;
      e.classList.toggle('is-related', hit);
      if (hit) { related.add(e.dataset.from); related.add(e.dataset.to); }
    });
    nodes.forEach((n) => {
      const nid = n.dataset.nodeId;
      n.classList.toggle('is-selected', nid === id);
      n.classList.toggle('is-related', nid !== id && related.has(nid));
    });
  };

  const openModal = (node) => {
    if (!dialog || !dialogBody) return;
    const body = node.querySelector('.canvas-node__body');
    if (!body) return;
    dialogBody.innerHTML = body.innerHTML;
    if (typeof dialog.showModal === 'function') dialog.showModal();
  };

  // Pointer drag pan
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    if (e.target instanceof Element && e.target.closest('.canvas-outline, .canvas-node__expand, a')) return;
    // Allow dragging on stage background or group headers; allow text selection inside focused card only when double-clicked
    const inCard = e.target instanceof Element && e.target.closest('.canvas-node--card');
    if (inCard) {
      const body = e.target.closest('.canvas-node__body');
      if (body && body.scrollHeight > body.clientHeight) return;
    }
    cancelAnimationFrame(animFrame);
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    startTx = tx;
    startTy = ty;
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
  }, { signal });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 4) moved = true;
    tx = startTx + dx;
    ty = startTy + dy;
    apply();
  }, { signal });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endDrag, { signal });
  stage.addEventListener('pointercancel', endDrag, { signal });

  // Wheel zoom (scroll inside overflowing card unless Ctrl/Meta is held)
  stage.addEventListener('wheel', (e) => {
    if (e.target instanceof Element && e.target.closest('.canvas-outline')) return;
    if (!e.ctrlKey && !e.metaKey && e.target instanceof Element) {
      const scrollable = e.target.closest('.canvas-node__body');
      if (scrollable && scrollable.scrollHeight > scrollable.clientHeight) return;
    }
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(factor, e.clientX, e.clientY);
  }, { passive: false, signal });

  // Touch pan & pinch zoom
  stage.addEventListener('touchstart', (e) => {
    if (e.target instanceof Element && e.target.closest('.canvas-outline, a, button')) return;
    cancelAnimationFrame(animFrame);
    if (e.touches.length === 1) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTx = tx;
      startTy = ty;
      pinchStart = null;
    } else if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinchStart = {
        dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        scale,
        tx,
        ty,
        mx: (a.clientX + b.clientX) / 2,
        my: (a.clientY + b.clientY) / 2
      };
    }
  }, { passive: true, signal });

  stage.addEventListener('touchmove', (e) => {
    if (e.target instanceof Element && e.target.closest('.canvas-outline')) return;
    if (e.touches.length === 1 && !pinchStart) {
      tx = startTx + (e.touches[0].clientX - startX);
      ty = startTy + (e.touches[0].clientY - startY);
      apply();
    } else if (e.touches.length === 2 && pinchStart) {
      e.preventDefault();
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const rect = stage.getBoundingClientRect();
      const mx = pinchStart.mx - rect.left;
      const my = pinchStart.my - rect.top;
      const nextScale = clamp(pinchStart.scale * (dist / Math.max(1, pinchStart.dist)), 0.08, 2.5);
      const ratio = nextScale / pinchStart.scale;
      tx = mx - (mx - pinchStart.tx) * ratio;
      ty = my - (my - pinchStart.ty) * ratio;
      scale = nextScale;
      apply();
    }
  }, { passive: false, signal });

  // Node selection & expand modal
  stage.addEventListener('click', (e) => {
    if (moved) { moved = false; return; }
    if (!(e.target instanceof Element)) return;
    const expand = e.target.closest('.canvas-node__expand');
    if (expand) {
      const card = expand.closest('.canvas-node--card');
      if (card) openModal(card);
      return;
    }
    if (e.target.closest('a, .canvas-outline')) return;
    const card = e.target.closest('.canvas-node--card');
    if (card) selectNode(card.dataset.nodeId);
    else clearSelection();
  }, { signal });

  stage.addEventListener('dblclick', (e) => {
    if (!(e.target instanceof Element)) return;
    const card = e.target.closest('.canvas-node--text');
    if (card) openModal(card);
  }, { signal });

  // Controls
  root.querySelector('[data-canvas-fit]')?.addEventListener('click', () => fitAll(true), { signal });
  root.querySelector('[data-canvas-reset]')?.addEventListener('click', reset100, { signal });
  root.querySelector('[data-canvas-zoom-in]')?.addEventListener('click', () => {
    const r = stage.getBoundingClientRect();
    zoomAt(1.22, r.left + r.width / 2, r.top + r.height / 2);
  }, { signal });
  root.querySelector('[data-canvas-zoom-out]')?.addEventListener('click', () => {
    const r = stage.getBoundingClientRect();
    zoomAt(1 / 1.22, r.left + r.width / 2, r.top + r.height / 2);
  }, { signal });

  if (outline && outlineBtn) {
    const toggleOutline = () => {
      const next = outline.hidden;
      outline.hidden = !next;
      outlineBtn.setAttribute('aria-pressed', String(next));
    };
    outlineBtn.addEventListener('click', toggleOutline, { signal });
    root.querySelector('[data-canvas-outline-close]')?.addEventListener('click', () => {
      outline.hidden = true;
      outlineBtn.setAttribute('aria-pressed', 'false');
    }, { signal });
    outline.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const btn = e.target.closest('[data-jump-group]');
      if (!btn) return;
      const box = JSON.parse(btn.dataset.jumpGroup || 'null');
      if (box) fitBox({ minX: box.x, minY: box.y, width: box.width, height: box.height }, 44, 1.2, true);
    }, { signal });
  }

  if (fsBtn) {
    const setFs = (on) => {
      root.classList.toggle('is-fullscreen', on);
      fsBtn.setAttribute('aria-pressed', String(on));
      fsBtn.textContent = on ? '退出全屏' : '全屏';
      document.body.style.overflow = on ? 'hidden' : '';
      requestAnimationFrame(() => fitAll(false));
    };
    fsBtn.addEventListener('click', () => setFs(!root.classList.contains('is-fullscreen')), { signal });
    root._exitFs = () => { if (root.classList.contains('is-fullscreen')) setFs(false); };
  }

  if (dialog) {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || (e.target instanceof Element && e.target.closest('[data-canvas-dialog-close]'))) {
        dialog.close();
      }
    }, { signal });
  }

  document.addEventListener('keydown', (e) => {
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') {
      if (dialog?.open) return;
      if (outline && !outline.hidden) {
        outline.hidden = true;
        outlineBtn?.setAttribute('aria-pressed', 'false');
      } else if (root.classList.contains('is-fullscreen')) {
        root._exitFs?.();
      } else if (selectedId) {
        clearSelection();
      }
    } else if (e.key === '0' && !e.ctrlKey && !e.metaKey) {
      fitAll(true);
    } else if (e.key === '1' && !e.ctrlKey && !e.metaKey) {
      reset100();
    } else if ((e.key === '+' || e.key === '=') && !e.ctrlKey && !e.metaKey) {
      const r = stage.getBoundingClientRect();
      zoomAt(1.22, r.left + r.width / 2, r.top + r.height / 2);
    } else if (e.key === '-' && !e.ctrlKey && !e.metaKey) {
      const r = stage.getBoundingClientRect();
      zoomAt(1 / 1.22, r.left + r.width / 2, r.top + r.height / 2);
    }
  }, { signal });

  window.addEventListener('resize', () => fitAll(false), { passive: true, signal });

  fitAll(false);

  viewers.set(root, () => {
    cancelAnimationFrame(animFrame);
    controller.abort();
    document.body.style.overflow = '';
    viewers.delete(root);
  });
}

function boot() {
  document.querySelectorAll('[data-canvas-viewer]').forEach(init);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
document.addEventListener('astro:page-load', boot);
document.addEventListener('astro:before-swap', () => {
  document.querySelectorAll('[data-canvas-viewer]').forEach((el) => viewers.get(el)?.());
});
