const CDN = {
  katex: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
  autoRender: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js',
  mermaid: 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js'
};
const cache = new Map();
const active = new WeakMap();
function load(src, attempts = 2) {
  if (cache.has(src)) return cache.get(src);
  const promise = (async () => {
    for (let i = 0; i <= attempts; i++) {
      try {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script'); let settled = false;
          const timer = setTimeout(() => { if (!settled) { settled = true; script.remove(); reject(new Error('timeout')); } }, 8000);
          script.src = src; script.async = true;
          script.onload = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(); } };
          script.onerror = () => { if (!settled) { settled = true; clearTimeout(timer); script.remove(); reject(new Error('load')); } };
          document.head.appendChild(script);
        });
        return;
      } catch (error) { if (i === attempts) throw error; }
    }
  })();
  cache.set(src, promise); promise.catch(() => cache.delete(src)); return promise;
}
function init(root) {
  if (!root || active.has(root)) return;
  const controller = new AbortController();
  const state = { dead: false, timer: null }; active.set(root, state);
  const toast = root.querySelector('[data-note-toast]');
  const copy = root.querySelector('[data-note-copy]');
  const say = (message) => { if (!toast || state.dead) return; toast.textContent = message; toast.hidden = false; clearTimeout(state.timer); state.timer = setTimeout(() => { if (!state.dead) toast.hidden = true; }, 2400); };
  copy?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); say('链接已复制'); } catch { say(location.href); } }, { signal: controller.signal });
  const flags = root.dataset;
  const isLive = () => !state.dead && root.isConnected;
  if (flags.math === 'true') load(CDN.katex).then(() => load(CDN.autoRender)).then(() => { if (isLive() && window.renderMathInElement) window.renderMathInElement(root.querySelector('[data-note-content]'), { delimiters: [{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false, ignoredTags:['script','noscript','style','textarea','pre','code'] }); }).catch(() => {});
  if (flags.mermaid === 'true') load(CDN.mermaid).then(() => { if (!isLive() || !window.mermaid) return; window.mermaid.initialize({ startOnLoad:false, securityLevel:'strict', theme:'base' }); return window.mermaid.run({ nodes: [...root.querySelectorAll('.mermaid')] }); }).catch(() => {});
  state.cleanup = () => { state.dead = true; controller.abort(); clearTimeout(state.timer); active.delete(root); };
}
function boot() { document.querySelectorAll('[data-note-reading]').forEach(init); }
if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot, { once:true });
document.addEventListener('astro:page-load', boot);
document.addEventListener('astro:before-swap', () => { document.querySelectorAll('[data-note-reading]').forEach((root) => active.get(root)?.cleanup()); }, { passive:true });
