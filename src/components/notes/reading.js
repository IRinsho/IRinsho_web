/* =========================================================
 *  reading.js — 笔记阅读页交互（零外部依赖）
 *  ---------------------------------------------------------
 *  · 代码块一键复制（含语言角标高亮）
 *  · 阅读进度条（滚动百分比）
 *  · 目录滚动高亮（IntersectionObserver，带降级）
 *  · 正文图片点击灯箱放大
 *  · 复制文章链接（原有功能保留）
 *  · Mermaid 按需渲染（本地包，非 CDN）
 *
 *  ⚠ tests/note-reading.test.mjs 用 vm.runInNewContext 执行此文件，
 *    所以这里不能用顶层 import/export，且所有 DOM API 都要防御判空。
 * ======================================================= */

var CDN = {
  mermaid: 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js'
};

var cache = new Map();
var active = new WeakMap();

function load(src, attempts) {
  attempts = attempts || 2;
  if (cache.has(src)) return cache.get(src);
  var promise = (async function () {
    for (var i = 0; i <= attempts; i++) {
      try {
        await new Promise(function (resolve, reject) {
          var script = document.createElement('script'); var settled = false;
          var timer = setTimeout(function () { if (!settled) { settled = true; script.remove(); reject(new Error('timeout')); } }, 8000);
          script.src = src; script.async = true;
          script.onload = function () { if (!settled) { settled = true; clearTimeout(timer); resolve(); } };
          script.onerror = function () { if (!settled) { settled = true; clearTimeout(timer); script.remove(); reject(new Error('load')); } };
          document.head.appendChild(script);
        });
        return;
      } catch (error) { if (i === attempts) throw error; }
    }
  })();
  cache.set(src, promise); promise.catch(function () { cache.delete(src); });
  return promise;
}

/* ---- 纯文本摘录（给灯箱 caption 用） ---- */
function stripMd(s) {
  return String(s || '').replace(/[#*_`\[\]]/g, '').trim();
}

function init(root) {
  if (!root || active.has(root)) return;
  var controller = new AbortController();
  var state = { dead: false, timer: null, io: null, scrollHandler: null };
  active.set(root, state);

  var toast = root.querySelector('[data-note-toast]');
  var copy = root.querySelector('[data-note-copy]');
  var say = function (message) {
    if (!toast || state.dead) return;
    toast.textContent = message; toast.hidden = false;
    clearTimeout(state.timer);
    state.timer = setTimeout(function () { if (!state.dead) toast.hidden = true; }, 2400);
  };

  /* ---- 复制文章链接 ---- */
  if (copy) {
    copy.addEventListener('click', async function () {
      try { await navigator.clipboard.writeText(location.href); say('链接已复制'); }
      catch (e) { say(location.href); }
    }, { signal: controller.signal });
  }

  /* ---- 代码块一键复制 ---- */
  var codeBlocks = (typeof root.querySelectorAll === 'function')
    ? root.querySelectorAll('.md-code-copy[data-code-copy]') : [];
  Array.prototype.forEach.call(codeBlocks, function (btn) {
    btn.addEventListener('click', async function () {
      var block = btn.closest('.md-code-block');
      if (!block) return;
      var codeEl = block.querySelector('code') || block.querySelector('.shiki code');
      var text = codeEl ? codeEl.textContent : '';
      if (!text) return;
      try { await navigator.clipboard.writeText(text); say('代码已复制'); }
      catch (e) { say('复制失败，请手动选取'); }
    }, { signal: controller.signal });
  });

    /* 阅读进度条 */
  var progressBar = (typeof root.querySelector === 'function') ? root.querySelector('[data-note-progress]') : null;
  var progressFill = (progressBar && typeof progressBar.querySelector === 'function') ? progressBar.querySelector('span') : null;
  if (progressFill) {
    var updateProgress = function () {
      if (state.dead) return;
      var st = window.scrollY || 0;
      var total = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
      var pct = Math.min(1, Math.max(0, st / total));
      progressFill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    };
    state.scrollHandler = updateProgress;
    window.addEventListener('scroll', updateProgress, { passive: true, signal: controller.signal });
    window.addEventListener('resize', updateProgress, { passive: true, signal: controller.signal });
    updateProgress();
  }

  /* ---- 目录滚动高亮 ---- */
  var qs = typeof root.querySelectorAll === 'function' ? root.querySelectorAll.bind(root) : function () { return []; };
  var q = typeof root.querySelector === 'function' ? root.querySelector.bind(root) : function () { return null; };
  var tocLinks = qs('.note-reading__toc a');
  if (tocLinks.length && typeof IntersectionObserver !== 'undefined') {
    var headings = [];
    Array.prototype.forEach.call(tocLinks, function (link) {
      var id = link.getAttribute('href');
      if (id && id.charAt(0) === '#') {
        var el = q(id);
        if (el) headings.push({ el: el, link: link });
      }
    });
    if (headings.length) {
      state.io = new IntersectionObserver(function (entries) {
        if (state.dead) return;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            Array.prototype.forEach.call(tocLinks, function (l) { l.classList.remove('is-active'); });
            var match = headings.find(function (h) { return h.el === entry.target; });
            if (match) match.link.classList.add('is-active');
          }
        });
      }, { rootMargin: '-80px 0px -70% 0px', threshold: 0 });
      headings.forEach(function (h) { state.io.observe(h.el); });
    }
  }

  /* ---- 正文图片灯箱 ---- */
  var contentEl = q('[data-note-content]');
  if (contentEl && typeof document.createElement === 'function') {
    var lb = document.createElement('div');
    lb.className = 'note-lightbox';
    lb.setAttribute('data-note-lightbox', '');
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = '<button class="note-lightbox__close" type="button" aria-label="关闭">✕</button>' +
      '<figure class="note-lightbox__stage"><img alt="" /><figcaption></figcaption></figure>';
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('figcaption');
    var lbClose = lb.querySelector('.note-lightbox__close');
    var closeLb = function () {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    lbClose.addEventListener('click', closeLb, { signal: controller.signal });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); }, { signal: controller.signal });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLb();
    }, { signal: controller.signal });

    var imgs = (typeof contentEl.querySelectorAll === 'function') ? contentEl.querySelectorAll('img') : [];
    Array.prototype.forEach.call(imgs, function (img, idx) {
      img.setAttribute('data-lb-idx', String(idx));
      img.addEventListener('click', function () {
        if (state.dead) return;
        lbImg.src = img.src;
        lbImg.alt = img.alt || '';
        var cap = img.alt ? stripMd(img.alt) : '';
        lbCap.textContent = cap;
        lb.classList.add('is-open');
        lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }, { signal: controller.signal });
    });
    document.body.appendChild(lb);
  }

  /* ---- Mermaid 按需渲染（本地包或 CDN 兜底） ---- */
  var flags = root.dataset;
  var isLive = function () { return !state.dead && root.isConnected; };
  if (flags.mermaid === 'true') {
    /* 优先用本地 mermaid 包（Astro script 注入），否则回退 CDN */
    var renderMermaid = function () {
      if (!isLive() || !window.mermaid) return;
      window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base' });
      window.mermaid.run({ nodes: Array.from((typeof root.querySelectorAll === 'function' ? root.querySelectorAll('.mermaid') : [])) })['catch'](function () {});
    };
    if (window.mermaid) {
      renderMermaid();
    } else {
      load(CDN.mermaid).then(renderMermaid)['catch'](function () {});
    }
  }

  state.cleanup = function () {
    state.dead = true;
    controller.abort();
    clearTimeout(state.timer);
    if (state.io) { try { state.io.disconnect(); } catch (e) {} }
    active['delete'](root);
    /* 移除可能残留的灯箱 */
    var lbEl = (typeof document.querySelector === 'function') ? document.querySelector('[data-note-lightbox]') : null;
    if (lbEl && lbEl.classList.contains('is-open')) { lbEl.classList.remove('is-open'); document.body.style.overflow = ''; }
  };
}

function boot() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-note-reading]').forEach(init);
}

if (typeof document !== 'undefined') {
  if (document.readyState !== 'loading') boot();
  else document.addEventListener('DOMContentLoaded', boot, { once: true });
  document.addEventListener('astro:page-load', boot);
  document.addEventListener('astro:before-swap', function () {
    document.querySelectorAll('[data-note-reading]').forEach(function (root) {
      var s = active.get(root); if (s) s.cleanup();
    });
  }, { passive: true });
}
