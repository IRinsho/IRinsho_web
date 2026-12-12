// Keep this script standalone for tests/note-reading.test.mjs and Astro page swaps.
const readers = new WeakMap();
let mermaidLoading;
function loadMermaid() {
  if (window.mermaid) return Promise.resolve(window.mermaid);
  if (!mermaidLoading) {
    mermaidLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => { clearTimeout(timer); script.remove(); mermaidLoading = null; reject(new Error('Mermaid unavailable')); };
      const timer = setTimeout(fail, 8000);
      script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
      script.onload = () => { clearTimeout(timer); resolve(window.mermaid); };
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return mermaidLoading;
}

function init(root) {
  if (readers.has(root)) return;
  const controller = new AbortController();
  const { signal } = controller;
  const toast = root.querySelector('[data-note-toast]');
  const content = root.querySelector('[data-note-content]');
  const focus = root.querySelector('[data-note-focus]');
  let timer, resize, frame, dialog;
  const resetTimers = new Map();
  readers.set(root, () => {
    controller.abort();
    clearTimeout(timer);
    resetTimers.forEach(clearTimeout);
    resize?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    dialog?.remove();
    readers.delete(root);
  });
  function say(message) {
    if (!toast || signal.aborted) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { toast.hidden = true; }, 2400);
  }
  root.querySelector('[data-note-copy]')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); say('链接已复制'); }
    catch { say(location.href); }
  }, { signal });
  if (!content?.querySelectorAll) return;

  for (const button of content.querySelectorAll('.md-code-copy[data-code-copy]')) {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      const code = button.closest('.md-code-block')?.querySelector('code');
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code.textContent);
        if (signal.aborted) return;
        say('代码已复制');
        button.textContent = '✓ 已复制';
        button.classList.add('is-copied');
        clearTimeout(resetTimers.get(button));
        resetTimers.set(button, setTimeout(() => {
          button.textContent = label;
          button.classList.remove('is-copied');
          resetTimers.delete(button);
        }, 1600));
      } catch { say('复制失败，请手动选取'); }
    }, { signal });
  }

  const fill = document.querySelector('[data-note-progress] span');
  const bar = root.querySelector('.note-reading__bar');
  const toc = root.querySelector('.note-reading__toc');
  const headings = Array.from(toc?.querySelectorAll('a') || [], link => ({
    link, el: document.getElementById(link.getAttribute('href').slice(1))
  })).filter(item => item.el && content.contains(item.el));
  let current;
  function update() {
    frame = 0;
    const bottom = content.getBoundingClientRect().bottom;
    const distance = bottom + window.scrollY - window.innerHeight;
    const progress = distance <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / distance));
    if (fill) fill.style.transform = `scaleX(${progress})`;
    if (!headings.length || !toc.offsetHeight) return;
    const threshold = Math.max(bar.getBoundingClientRect().bottom + 36, window.innerHeight * .23);
    let next = headings[0];
    for (const item of headings) {
      if (item.el.getBoundingClientRect().top > threshold && progress < 1) break;
      next = item;
    }
    if (current !== next) {
      current?.link.removeAttribute('aria-current');
      current = next;
      current.link.setAttribute('aria-current', 'location');
      const y = current.link.offsetTop;
      if (y < toc.scrollTop || y + current.link.offsetHeight > toc.scrollTop + toc.clientHeight) {
        toc.scrollTo({ top: y - toc.clientHeight / 2 });
      }
    }
    toc.style.setProperty('--marker-y', `${current.link.offsetTop}px`);
    toc.style.setProperty('--marker-height', `${current.link.offsetHeight}px`);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(schedule);
    resize.observe(content);
    resize.observe(root);
  }
  update();

  function toggleFocus() {
    // Preserve the visible paragraph when the header and side rail disappear.
    const anchor = Array.from(content.children).find(el => el.getBoundingClientRect().bottom > 160);
    const y = anchor?.getBoundingClientRect().top;
    const enabled = root.classList.toggle('is-focus');
    focus.setAttribute('aria-pressed', String(enabled));
    focus.textContent = enabled ? '退出专注' : '专注阅读';
    if (anchor && y < window.innerHeight && window.scrollY > 100) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - y, behavior: 'instant' });
    }
    schedule();
  }
  focus?.addEventListener('click', toggleFocus, { signal });
  document.addEventListener('keydown', event => {
    if (!focus || event.defaultPrevented || event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return;
    if (event.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (event.key.toLowerCase() === 'f' || (event.key === 'Escape' && root.classList.contains('is-focus'))) toggleFocus();
  }, { signal });

  const images = Array.from(content.querySelectorAll('img')).filter(img => !img.closest('a,button'));
  if (images.length && typeof HTMLDialogElement !== 'undefined') {
    dialog = document.createElement('dialog');
    dialog.className = 'note-lightbox';
    dialog.setAttribute('aria-label', '图片预览');
    dialog.innerHTML = '<button class="note-lightbox__close" type="button" aria-label="关闭图片">✕</button><figure class="note-lightbox__stage"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(dialog);
    const preview = dialog.querySelector('img');
    const caption = dialog.querySelector('figcaption');
    dialog.addEventListener('click', event => { if (event.target !== preview) dialog.close(); }, { signal });
    for (const img of images) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `放大图片 ${img.alt || ''}`);
      const open = () => {
        preview.src = img.currentSrc || img.src;
        preview.alt = img.alt;
        caption.textContent = img.alt;
        dialog.showModal();
      };
      img.addEventListener('click', open, { signal });
      img.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
      }, { signal });
    }
  }
  if (root.dataset.mermaid === 'true') {
    loadMermaid().then(mermaid => {
      if (signal.aborted || !root.isConnected) return;
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base' });
      return mermaid.run({ nodes: Array.from(content.querySelectorAll('.mermaid')) });
    }).catch(() => { /* Keep the source text readable when offline. */ });
  }
}
function boot() { document.querySelectorAll('[data-note-reading]').forEach(init); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
document.addEventListener('astro:page-load', boot);
document.addEventListener('astro:before-swap', () => {
  document.querySelectorAll('[data-note-reading]').forEach(root => readers.get(root)?.());
});
