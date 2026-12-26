// One set of delegated handlers for the lifetime of Astro's ClientRouter.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(pointer:fine) and (hover:hover)');
const colors = new Map();
let observer, ring;
function illuminate(img) {
  if (!img?.naturalWidth || !img.isConnected) return;
  const src = img.currentSrc || img.src;
  if (!colors.has(src)) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 6;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 6, 6);
      const pixels = ctx.getImageData(0,0,6,6).data;
      const sums = [0,0,0];
      let total = 0;
      for(let i=0;i<pixels.length;i+=4) {
        const [r,g,b] = pixels.subarray(i,i+3);
        const weight = 1 + Math.max(r,g,b) - Math.min(r,g,b);
        sums.forEach((_,k) => sums[k] += weight * pixels[i+k]);
        total += weight;
      }
      colors.set(src,`rgb(${sums.map(n=>Math.round(n/total)).join(' ')})`);
    } catch { return; } // Remote covers may not permit canvas access.
  }
  document.body.style.setProperty('--ambient',colors.get(src));
}
function mount() {
  if (ring?.isConnected) return;
  for (const kind of ['grain','halo','pointer']) {
    const layer = document.createElement('div');
    layer.className = 'archive-'+kind;
    layer.setAttribute('aria-hidden','true');
    document.body.prepend(layer);
    if (kind==='pointer') {ring=layer;ring.hidden=true;}
  }
  observer?.disconnect();
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio);
      illuminate(visible[0]?.target);
    },{rootMargin:'-18% 0px -18% 0px'});
    document.querySelectorAll('img[data-ambient], .note-reading__cover img').forEach(img=>observer.observe(img));
  }
}
document.addEventListener('load',({target})=>{
  if(!target.matches?.('img[data-ambient]')) return;
  const rect=target.getBoundingClientRect();
  if(rect.top<innerHeight && rect.bottom>0) illuminate(target);
},true);
document.addEventListener('pointermove', e=>{
  if (!ring || !fine.matches || reduced.matches || e.pointerType!=='mouse') return;
  const el=e.target;
  if(!(el instanceof Element)) return;
  ring.hidden=!!el.closest('input,textarea,pre,article p,.note-reading,video,[contenteditable=true]');
  if(ring.hidden) return;
  ring.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
  const link=el.closest('a,button');
  ring.classList.toggle('touch',!!link);
  const text=el.closest('[data-cursor]')?.dataset.cursor || (link && el.matches('img') ? (link.href?.includes('/videos/') || document.body.dataset.view==='videos' ? 'PLAY' : 'VIEW ↗') : '');
  if(text!==ring.textContent) ring.textContent=text;
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{if(ring) ring.hidden=true});
function pair(from,to) {
  if(!from || !to) return;
  from.style.viewTransitionName=to.style.viewTransitionName='archive-image';
}
document.addEventListener('astro:before-preparation',e=>{
  const root=document.documentElement;
  root.classList.add('routing');
  const load=e.loader;
  e.loader=async()=>{
    try {await load();} finally {root.classList.remove('routing');}
    if(!e.newDocument || reduced.matches) return;
    const headline = e.newDocument.querySelector('.note-reading h1');
    const source = [...document.querySelectorAll('.archive-feature')].find(link=>link.pathname===e.to.pathname);
    if (headline && source && !e.newDocument.querySelector('.note-reading__cover')) {
      const title=source.querySelector('h3');
      if(title) title.style.viewTransitionName=headline.style.viewTransitionName='archive-title';
      return;
    }
    const incoming=[...e.newDocument.querySelectorAll('main img[src]')];
    for(const img of document.querySelectorAll('main img[src]')) {
      const rect=img.getBoundingClientRect();
      if(rect.width<90 || rect.bottom<0 || rect.top>innerHeight) continue;
      const match=incoming.find(n=>n.getAttribute('src')===img.getAttribute('src'));
      if(match) {pair(img,match);break;}
    }
  };
});
document.addEventListener('astro:page-load',()=>{
  mount();
  document.querySelectorAll('main img, .note-reading h1').forEach(img=>{
    if(['archive-image','archive-title'].includes(img.style.viewTransitionName)) img.style.removeProperty('view-transition-name');
  });
});
mount();
