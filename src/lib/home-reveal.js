// Homepage-only enhancement. The server-rendered page is always visible without JS.
let dispose = () => {};
let activeRoot;

function bootHome() {
  const root = document.querySelector('[data-home]');
  if (root && root === activeRoot) return;
  dispose();
  if (!root) return;
  activeRoot = root;

  const bindings = new AbortController();
  const { signal } = bindings;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const items = [...root.querySelectorAll('[data-home-reveal]')];
  let observer;
  let frame = 0;
  let previewVersion = 0;
  let disposed = false;
  const pending = new Set();

  const show = (item) => {
    item.classList.remove('is-pending');
    item.classList.add('is-revealed');
    observer?.unobserve(item);
  };
  const showAll = () => {
    observer?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    pending.clear();
    items.forEach(item => {
      item.style.removeProperty('--reveal-delay');
      show(item);
    });
  };

  if (!motion.matches && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) pending.add(entry.target);
      });
      if (!pending.size || frame) return;
      frame = requestAnimationFrame(() => {
        pending.forEach(show);
        pending.clear();
        frame = 0;
      });
    }, { threshold: 0.08 });
    items.forEach(item => {
      const group = item.closest('[data-home-group]');
      const siblings = group ? [...group.querySelectorAll('[data-home-reveal]')] : [];
      item.style.setProperty('--reveal-delay', `${Math.max(0, siblings.indexOf(item)) * 90}ms`);
      item.classList.add('is-pending');
      observer.observe(item);
    });
  }
  // A keyboard jump must never leave its destination behind a reveal state.
  root.addEventListener('focusin', event => {
    const item = event.target.closest('[data-home-reveal]');
    if (item) {
      item.style.setProperty('--reveal-delay', '0ms');
      show(item);
    }
  }, { signal });
  motion.addEventListener('change', event => {
    if (event.matches) showAll();
  }, { signal });

  const preview = root.querySelector('[data-gallery-preview]');
  const caption = root.querySelector('[data-gallery-caption]');
  const thumbnails = [...root.querySelectorAll('[data-gallery-thumb]')];
  const select = async button => {
    if (!preview) return;
    const version = ++previewVersion;
    const image = new Image();
    image.src = button.dataset.src;
    try { await image.decode(); } catch { return; }
    if (disposed || version !== previewVersion) return;
    // Decode first; crossfade on the image itself, separate from reveal wrappers.
    preview.getAnimations().forEach(animation => animation.cancel());
    preview.src = image.src;
    preview.alt = button.dataset.alt;
    if (Number(button.dataset.width) > 0) preview.width = Number(button.dataset.width);
    if (Number(button.dataset.height) > 0) preview.height = Number(button.dataset.height);
    if (caption) caption.textContent = button.dataset.title;
    thumbnails.forEach(thumb => thumb.setAttribute('aria-pressed', String(thumb === button)));
    if (!motion.matches && preview.animate) {
      preview.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 360, easing: 'ease' });
    }
  };
  thumbnails.forEach(button => {
    button.addEventListener('pointerenter', () => {
      // Scrolling a focused thumbnail into view can move another under the pointer.
      // Keep keyboard selection in control until focus leaves the strip.
      if (thumbnails.some(thumb => thumb !== button && thumb === document.activeElement)) return;
      select(button);
    }, { signal });
    button.addEventListener('focus', () => select(button), { signal });
    button.addEventListener('click', () => select(button), { signal });
  });

  const openingKey = 'irinsho:home-opened';
  let opening = 'return';
  try {
    opening = sessionStorage.getItem(openingKey) ? 'return' : 'first';
    sessionStorage.setItem(openingKey, '1');
  } catch { opening = 'return'; }
  root.dataset.opening = motion.matches ? 'return' : opening;
  const title = root.querySelector('#archive-title');
  if (!motion.matches && opening === 'first' && title?.firstChild?.nodeType === 3) {
    title.setAttribute('aria-label', title.firstChild.textContent);
    title.firstChild.replaceWith(...Array.from(title.firstChild.textContent, (char, i) => {
      const letter = document.createElement('b');
      letter.className = 'letter';
      letter.style.fontWeight = 'inherit';
      letter.style.setProperty('--i', i);
      letter.textContent = char;
      return letter;
    }));
  }

  // Pointer-safe magnetic cover with a restrained 3D tilt.
  const magnetic = [...root.querySelectorAll('[data-magnetic]')];
  const pointerMove = event => {
    if (motion.matches || event.pointerType === 'touch') return;
    magnetic.forEach(node => {
      const rect = node.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width);
      const y = (event.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height);
      if (x < -1.2 || x > 1.2 || y < -1.2 || y > 1.2) return;
      node.style.setProperty('--mag-x', `${(x * 7).toFixed(2)}px`);
      node.style.setProperty('--mag-y', `${(y * 5).toFixed(2)}px`);
      node.style.setProperty('--tilt-x', `${(x * 2.2).toFixed(2)}deg`);
      node.style.setProperty('--tilt-y', `${(y * -2.2).toFixed(2)}deg`);
    });
  };
  const pointerLeave = () => magnetic.forEach(node => {
    node.style.setProperty('--mag-x', '0px');
    node.style.setProperty('--mag-y', '0px');
    node.style.setProperty('--tilt-x', '0deg');
    node.style.setProperty('--tilt-y', '0deg');
  });
  root.addEventListener('pointermove', pointerMove, { signal, passive: true });
  root.addEventListener('pointerleave', pointerLeave, { signal });

  // Chapters get an active state for future global navigation or ambient lighting.
  const chapters = [...root.querySelectorAll('[data-chapter]')];
  let chapterObserver;
  if ('IntersectionObserver' in window && chapters.length) {
    chapterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) root.dataset.chapter = entry.target.dataset.chapter || '';
    }), { rootMargin: '-35% 0px -45% 0px', threshold: 0 });
    chapters.forEach(chapter => chapterObserver.observe(chapter));
  }

  const hero = root.querySelector('.archive-hero');
  const split = root.querySelector('.archive-hero-split');
  let parallaxFrame = 0;
  const updateHero = () => {
    parallaxFrame = 0;
    if (!hero || !split || disposed) return;
    const rect = hero.getBoundingClientRect();
    const progress = motion.matches ? 0 : Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    split.style.setProperty('--hero-progress', progress.toFixed(4));
  };
  const queueHero = () => {
    if (!parallaxFrame) parallaxFrame = requestAnimationFrame(updateHero);
  };
  window.addEventListener('scroll', queueHero, { passive: true, signal });
  window.addEventListener('resize', queueHero, { passive: true, signal });
  motion.addEventListener('change', queueHero, { signal });
  updateHero();

  dispose = () => {
    cancelAnimationFrame(parallaxFrame);
    chapterObserver?.disconnect();
    pointerLeave();
    root.removeAttribute('data-opening');
    root.removeAttribute('data-chapter');
    split?.style.removeProperty('--hero-progress');
    disposed = true;
    activeRoot = undefined;
    previewVersion++;
    bindings.abort();
    showAll();
    preview?.getAnimations().forEach(animation => animation.cancel());
    items.forEach(item => {
      item.classList.remove('is-pending', 'is-revealed');
      item.style.removeProperty('--reveal-delay');
    });
    dispose = () => {};
  };
}

document.addEventListener('astro:before-swap', () => dispose());
document.addEventListener('astro:page-load', bootHome);
bootHome();
