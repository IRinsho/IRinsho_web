'use client';

// Adapted from React Bits FlexCarousel (https://reactbits.dev/components/flex-carousel).
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Renderer, Program, Mesh, Triangle, Plane, Texture, RenderTarget } from 'ogl';
import './FlexCarousel.css';

const EMPTY_ITEMS = [];
const PRESETS = {
  liquid: { lensWidth: .74, lensHeight: 1.18, tilt: 62, roundness: 1, bend: .34, reach: .38, curl: 'twist', dispersion: .45, liquid: 0, followCursor: false },
  ribbon: { lensWidth: .8, lensHeight: .8, tilt: 0, roundness: 1, bend: .34, reach: .34, curl: 'twist', dispersion: .4, liquid: 0, followCursor: false },
  vortex: { lensWidth: .7, lensHeight: .95, tilt: 30, roundness: 1, bend: .46, reach: .3, curl: 'twist', dispersion: .5, liquid: 0, followCursor: false },
  arch: { lensWidth: .8, lensHeight: .8, tilt: 0, roundness: 1, bend: .3, reach: .36, curl: 'rise', dispersion: .4, liquid: 0, followCursor: false }
};
const FIT_ASPECT = { portrait: .75, square: 1, landscape: 4 / 3 };
const DURATIONS = { rise: 2.1, bloom: 1.6, spin: 2.2, deal: 1.5, fade: .35 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const number = (v, fallback, lo, hi) => clamp(Number.isFinite(v) ? v : fallback, lo, hi);
const unit = v => clamp(v, 0, 1);
const wrap = (v, size) => ((((v + size / 2) % size) + size) % size) - size / 2;
const easeOut = v => 1 - Math.pow(1 - unit(v), 3);
const easeQuint = v => 1 - Math.pow(1 - unit(v), 5);
const ease = value => { const t = unit(value); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };

const cardVertex = `#version 300 es
in vec3 position;
in vec2 uv;
uniform vec4 uRect;
uniform vec2 uResolution;
out vec2 vLocal;
void main() {
  vLocal = vec2(position.x, -position.y) * uRect.zw;
  vec2 px = uRect.xy + vLocal;
  gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
}`;
const cardFragment = `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;
uniform float uRadius;
uniform float uAlpha;
uniform float uReady;
uniform float uShift;
uniform float uDpr;
uniform vec3 uPlaceholder;
in vec2 vLocal;
out vec4 fragColor;
float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  float sd = roundedBox(vLocal, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float mask = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  vec2 local = vLocal / uSize + 0.5;
  float ca = uSize.x / uSize.y;
  float ia = uImage.x / max(uImage.y, 1.0);
  vec2 scale = ia > ca ? vec2(ca / ia, 1.0) : vec2(1.0, ia / ca);
  scale /= 1.08;
  vec2 uv = (vec2(local.x, 1.0 - local.y) - 0.5) * scale + 0.5;
  uv.x += uShift * (1.0 - scale.x) * 0.5;
  vec3 color = mix(uPlaceholder, texture(tMap, uv).rgb, uReady);
  float alpha = mask * uAlpha;
  fragColor = vec4(color * alpha, alpha);
}`;
const lensVertex = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;
const lensFragment = `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform float uDpr;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uAngle;
uniform float uExponent;
uniform float uInner;
uniform float uOuter;
uniform float uFlow;
uniform float uCurl;
uniform float uDispersion;
uniform float uStrength;
uniform float uSceneAlpha;
out vec4 fragColor;
void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 uv = frag / uResolution;
  vec2 rel = frag - vec2(uCenter.x, uResolution.y - uCenter.y);
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 local = vec2(ca * rel.x + sa * rel.y, -sa * rel.x + ca * rel.y);
  vec2 k = max(abs(local) / uHalf, vec2(1e-5));
  float nd = pow(pow(k.x, uExponent) + pow(k.y, uExponent), 1.0 / uExponent);
  vec2 grad = pow(k, vec2(uExponent - 1.0)) * sign(local) / uHalf * pow(nd, 1.0 - uExponent);
  float glen = max(length(grad), 1e-6);
  float edge = (nd - 1.0) / glen;
  vec2 outward = grad / glen;
  vec2 normal = vec2(ca * outward.x - sa * outward.y, sa * outward.x + ca * outward.y);
  vec2 along = vec2(-normal.y, normal.x);
  float t = clamp((edge + uInner) / (uInner + uOuter), 0.0, 1.0);
  float ramp = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float slope = 16.0 * t * t * (1.0 - t) * (1.0 - t);
  float reachX = rel.x / (uResolution.x * 0.5);
  float side = smoothstep(0.02, 0.3, abs(reachX)) * (uCurl == 0.0 ? sign(reachX) : uCurl);
  float lift = ramp * side * uFlow * uStrength;
  vec2 swirl = along * along.y * side * slope * uFlow * uStrength * 0.35;
  vec2 shifted = uv + (vec2(0.0, -lift) - swirl) / uResolution;
  vec2 texels = uResolution * uDpr;
  vec2 gx = dFdx(shifted);
  vec2 gy = dFdy(shifted);
  gx *= min(1.0, 3.0 / max(length(gx * texels), 1e-4));
  gy *= min(1.0, 3.0 / max(length(gy * texels), 1e-4));
  vec4 color = textureGrad(tScene, shifted, gx, gy);
  vec2 spread = vec2(0.0, side * slope * uFlow * uStrength) / uResolution * uDispersion;
  float spreadPx = length(spread * texels);
  if (color.a > 0.002 && spreadPx > 0.25) {
    vec3 base = color.rgb / color.a;
    vec3 sumColor = vec3(0.0);
    vec3 sumWeight = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      float s = (float(i) + 0.5) / 12.0;
      vec4 c = textureGrad(tScene, shifted + spread * (s - 0.5), gx, gy);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.15, 0.5, 0.85)) * 2.6, 0.0) * c.a;
      sumColor += c.rgb * (w / max(c.a, 0.002));
      sumWeight += w;
    }
    vec3 split = mix(base, sumColor / max(sumWeight, vec3(1e-4)), clamp(sumWeight * 2.0, 0.0, 1.0));
    color.rgb = mix(color.rgb, clamp(split, 0.0, 1.0) * color.a, smoothstep(0.25, 1.5, spreadPx));
  }
  fragColor = color * uSceneAlpha;
}`;

function Digits({ value }) {
  return <span className="flex-carousel__digits">{String(value).padStart(2, '0').split('').map((digit, index) =>
    <span key={index} className="flex-carousel__digit"><span className="flex-carousel__reel" style={{ transform: `translateY(${-Number(digit) * 10}%)` }}>{'0123456789'.split('').map(n => <span key={n}>{n}</span>)}</span></span>
  )}</span>;
}

const FlexCarousel = forwardRef(function FlexCarousel({
  items = EMPTY_ITEMS, preset = 'liquid', intro = 'rise', cardHeight = .5, gap = 12,
  radius = 0, fit = 'natural', lensWidth, lensHeight, tilt, roundness, bend, reach, curl,
  dispersion, liquid, followCursor, squeeze = .2, focusOnClick = true, autoplay = false,
  interval = 4, captions = true, captureWheel = true, onChange, onSelect,
  className = '', style, ariaLabel = '笔记封面轮播'
}, forwardedRef) {
  const containerRef = useRef(null);
  const settingsRef = useRef(null);
  const itemsRef = useRef(EMPTY_ITEMS);
  const engineRef = useRef(null);
  const callbacksRef = useRef({ onChange, onSelect });
  const [active, setActive] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  // SSR and WebGL failure both retain a working, keyboard-accessible DOM row.
  const [renderMode, setRenderMode] = useState('fallback');
  const list = Array.isArray(items) ? items.filter(item => item && typeof item.src === 'string') : EMPTY_ITEMS;
  // Metadata and identity matter even when every note uses the same cover image.
  const itemsKey = JSON.stringify(list);
  const base = PRESETS[preset] || PRESETS.liquid;
  const pick = (v, key) => v == null ? base[key] : v;
  itemsRef.current = list;
  callbacksRef.current = { onChange, onSelect };
  settingsRef.current = {
    intro, fit, cardHeight: number(cardHeight, .5, .05, .9), gap: number(gap, 12, 0, 240),
    radius: number(radius, 0, 0, 200), squeeze: number(squeeze, .2, 0, .8), focusOnClick,
    autoplay, interval: number(interval, 4, .5, 3600), captureWheel,
    lensWidth: number(pick(lensWidth, 'lensWidth'), base.lensWidth, .05, 4),
    lensHeight: number(pick(lensHeight, 'lensHeight'), base.lensHeight, .05, 4),
    tilt: number(pick(tilt, 'tilt'), base.tilt, -360, 360),
    roundness: number(pick(roundness, 'roundness'), base.roundness, 0, 1),
    bend: number(pick(bend, 'bend'), base.bend, 0, 2), reach: number(pick(reach, 'reach'), base.reach, .01, 2),
    curl: pick(curl, 'curl'), dispersion: number(pick(dispersion, 'dispersion'), base.dispersion, 0, 2),
    liquid: number(pick(liquid, 'liquid'), 0, 0, 2), followCursor: pick(followCursor, 'followCursor')
  };
  const activeRef = useRef(0);
  activeRef.current = active;
  const fallbackStep = delta => {
    const next = itemsRef.current;
    if (!next.length) return;
    const index = (activeRef.current + delta + next.length) % next.length;
    activeRef.current = index;
    setActive(index);
    callbacksRef.current.onChange?.(index, next[index]);
    containerRef.current?.querySelectorAll('.flex-carousel__fallback-card')[index]?.scrollIntoView({ block: 'nearest', inline: 'center' });
    setFocusOpen(false);
  };
  useImperativeHandle(forwardedRef, () => ({
    previous() { if (renderMode === 'webgl') engineRef.current?.step(-1); else fallbackStep(-1); },
    next() { if (renderMode === 'webgl') engineRef.current?.step(1); else fallbackStep(1); },
    close() { engineRef.current?.close(); setFocusOpen(false); }
  }), [renderMode]);
  useEffect(() => { engineRef.current?.wake(); });
  useEffect(() => {
    activeRef.current = 0;
    setActive(0);
    setFocusOpen(false);
    if (itemsRef.current.length) callbacksRef.current.onChange?.(0, itemsRef.current[0]);
    engineRef.current?.setItems(itemsRef.current);
  }, [itemsKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let renderer, gl, canvas, cardProgram, cardMesh, target, lensMesh, placeholder;
    const destroyGPU = () => {
      if (!gl) return;
      cardMesh?.geometry?.remove();
      lensMesh?.geometry?.remove();
      cardProgram?.remove();
      lensMesh?.program?.remove();
      if (placeholder) gl.deleteTexture(placeholder.texture);
      if (target) {
        // OGL RenderTarget has no remove() API: dispose each attachment explicitly.
        target.textures?.forEach(texture => gl.deleteTexture(texture.texture));
        gl.deleteFramebuffer(target.buffer);
        if (target.depthBuffer) gl.deleteRenderbuffer(target.depthBuffer);
        if (target.stencilBuffer) gl.deleteRenderbuffer(target.stencilBuffer);
        if (target.depthStencilBuffer) gl.deleteRenderbuffer(target.depthStencilBuffer);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas?.remove();
    };
    try {
      // Probe before constructing OGL: unsupported devices keep the DOM fallback.
      canvas = document.createElement('canvas');
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) return undefined;
      renderer = new Renderer({ canvas, webgl: 2, dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      gl = renderer.gl;
      if (!renderer.isWebgl2) { destroyGPU(); return undefined; }
      gl.clearColor(0, 0, 0, 0);
      canvas.setAttribute('aria-hidden', 'true');
      canvas.className = 'flex-carousel__canvas';
      container.prepend(canvas);
      placeholder = new Texture(gl, { image: new Uint8Array([100, 100, 110, 255]), width: 1, height: 1, generateMipmaps: false });
      cardProgram = new Program(gl, {
        vertex: cardVertex, fragment: cardFragment, transparent: true, depthTest: false, depthWrite: false,
        uniforms: { tMap: { value: placeholder }, uRect: { value: [0, 0, 1, 1] }, uResolution: { value: [1, 1] }, uSize: { value: [1, 1] }, uImage: { value: [1, 1] }, uRadius: { value: 0 }, uAlpha: { value: 1 }, uReady: { value: 0 }, uShift: { value: 0 }, uDpr: { value: 1 }, uPlaceholder: { value: [.3, .3, .34] } }
      });
      cardProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      cardMesh = new Mesh(gl, { geometry: new Plane(gl), program: cardProgram });
      target = new RenderTarget(gl, { width: 2, height: 2, depth: false, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR });
      lensMesh = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, {
        vertex: lensVertex, fragment: lensFragment, depthTest: false, depthWrite: false,
        uniforms: { tScene: { value: target.texture }, uResolution: { value: [1, 1] }, uDpr: { value: 1 }, uCenter: { value: [0, 0] }, uHalf: { value: [1, 1] }, uAngle: { value: 0 }, uExponent: { value: 2 }, uInner: { value: 60 }, uOuter: { value: 80 }, uFlow: { value: 0 }, uCurl: { value: 0 }, uDispersion: { value: 0 }, uStrength: { value: 0 }, uSceneAlpha: { value: 0 } }
      }) });
      if (!gl.getProgramParameter(cardProgram.program, gl.LINK_STATUS) || !gl.getProgramParameter(lensMesh.program.program, gl.LINK_STATUS)) throw new Error('WebGL shader unavailable');
    } catch {
      destroyGPU();
      setRenderMode('fallback');
      return undefined;
    }

    const lensUniforms = lensMesh.program.uniforms;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const anisotropy = renderer.getExtension('EXT_texture_filter_anisotropic') ? 8 : 0;
    let slots = [], width = 1, height = 1, pos = 0, goal = 0, vel = 0, raf = 0;
    let alive = true, visible = true, dirty = true, resizePending = true, mode = 'spring';
    let last = performance.now(), activeIndex = -1, wheelAt = 0, interactedAt = -Infinity, autoplayAt = last;
    let hasFocus = false, layout = null, resnap = true, energy = 0, lastPos = 0, deform = 0, deformVel = 0;
    let instances = [], contextLost = false;
    const pointer = { x: 0, y: 0, over: false, down: false, id: -1, startX: 0, startY: 0, startPos: 0, dragging: false, touch: false, samples: [] };
    const focus = { index: -1, pending: -1, t: 0, v: 0, target: 0 };
    const introState = { kind: 'none', t: 0, running: false, done: false, readyAt: last };
    const lens = { x: 0, y: 0, vx: 0, vy: 0, ready: false };
    const ac = new AbortController();
    const listen = (el, type, fn, options = {}) => el.addEventListener(type, fn, { ...options, signal: ac.signal });
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const start = () => {
      if (raf || !alive || !visible || !slots.length || document.hidden || contextLost) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const metrics = s => {
      const cardH = Math.max(24, s.cardHeight * height);
      const widths = slots.map(slot => (FIT_ASPECT[s.fit] || slot.aspect) * cardH);
      const centers = []; let cursor = 0;
      widths.forEach(w => { centers.push(cursor + w / 2); cursor += w + s.gap; });
      return { cardH, widths, centers, gap: s.gap, loop: Math.max(cursor, 1) };
    };
    const nearest = (m, at) => {
      let best = 0, distance = Infinity;
      m.centers.forEach((center, i) => { const d = Math.abs(wrap(center - at, m.loop)); if (d < distance) { distance = d; best = i; } });
      return best;
    };
    const snap = (m, at) => m.centers.length ? at + wrap(m.centers[nearest(m, at)] - at, m.loop) : 0;
    const remap = (from, to, at) => {
      const i = Math.min(nearest(from, at), to.centers.length - 1);
      if (i < 0) return 0;
      const offset = wrap(at - from.centers[i], from.loop);
      const cycles = Math.round((at - offset - from.centers[i]) / from.loop);
      return cycles * to.loop + to.centers[i] + offset * to.widths[i] / from.widths[i];
    };
    const closeFocus = () => {
      focus.pending = -1;
      const wasOpen = focus.target > 0;
      focus.target = 0; setFocusOpen(false); dirty = true; start(); return wasOpen;
    };
    const skipIntro = () => {
      introState.t = 1; introState.done = true; introState.running = false;
      setRevealed(true); dirty = true;
    };
    const step = delta => {
      const m = metrics(settingsRef.current), n = m.centers.length;
      if (n < 2) return;
      skipIntro(); closeFocus(); interactedAt = performance.now();
      let at = snap(m, goal), index = nearest(m, at);
      const next = (index + (delta > 0 ? 1 : n - 1)) % n;
      at += (delta > 0 ? 1 : -1) * (m.widths[index] / 2 + m.gap + m.widths[next] / 2);
      goal = at; mode = 'spring'; dirty = true; start();
    };
    const goTo = index => {
      const m = metrics(settingsRef.current);
      if (!m.centers.length) return;
      goal += wrap(m.centers[clamp(index, 0, slots.length - 1)] - goal, m.loop);
      mode = 'spring'; dirty = true; start();
    };
    const openFocus = index => {
      if (!slots[index]) return;
      focus.index = index; focus.pending = -1; focus.target = 1;
      setFocusOpen(true); dirty = true; start();
    };
    const loadSlot = item => {
      const texture = new Texture(gl, { generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR, magFilter: gl.LINEAR, anisotropy });
      const slot = { item, texture, aspect: .75, loaded: false, failed: false, ready: 0, color: [.25, .25, .3], image: [1, 1] };
      const image = new Image(); let disposed = false;
      const fail = () => { if (disposed || !alive || !slots.includes(slot)) return; slot.failed = true; clearTimeout(timer); dirty = true; start(); };
      const timer = setTimeout(fail, 10000);
      image.crossOrigin = 'anonymous'; image.decoding = 'async';
      image.onload = () => {
        if (disposed || !alive || !slots.includes(slot)) return;
        clearTimeout(timer);
        if (!image.naturalWidth || !image.naturalHeight) { fail(); return; }
        try {
          texture.image = image;
          texture.update();
          slot.image = [image.naturalWidth, image.naturalHeight]; slot.aspect = slot.image[0] / slot.image[1];
          slot.loaded = true; slot.failed = false;
        } catch { slot.failed = true; }
        dirty = true; start();
      };
      image.onerror = fail;
      image.src = item.src;
      slot.dispose = () => { disposed = true; clearTimeout(timer); image.onload = image.onerror = null; image.removeAttribute('src'); gl.deleteTexture(texture.texture); };
      return slot;
    };
    const releasePointer = () => {
      const id = pointer.id;
      pointer.down = false; pointer.dragging = false; pointer.id = -1; pointer.samples = [];
      container.removeAttribute('data-dragging');
      if (id >= 0 && container.hasPointerCapture?.(id)) container.releasePointerCapture(id);
    };
    const setItems = next => {
      releasePointer(); slots.forEach(slot => slot.dispose()); slots = next.map(loadSlot);
      activeIndex = -1; layout = null; resnap = true; pos = goal = vel = lastPos = 0;
      focus.index = focus.pending = -1; focus.t = focus.v = focus.target = 0;
      instances = []; setFocusOpen(false); setRevealed(false);
      container.style.setProperty('--flex-carousel-lift', '1');
      introState.running = introState.done = false; introState.t = 0; introState.readyAt = performance.now();
      if (!slots.length && !contextLost) { stop(); renderer.bindFramebuffer(); gl.clear(gl.COLOR_BUFFER_BIT); }
      dirty = true; start();
    };
    const applyResize = () => {
      width = Math.max(1, container.clientWidth); height = Math.max(1, container.clientHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (width * height)));
      renderer.setSize(width, height);
      target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
      lensUniforms.tScene.value = target.texture; dirty = true;
    };
    const introEffects = () => {
      const t = introState.done ? 1 : introState.t;
      const e = { alpha: 1, strength: 1, card: null };
      if (!introState.running && !introState.done) return { alpha: 0, strength: 0, card: null };
      if (t >= 1) return e;
      if (introState.kind === 'rise') {
        e.strength = ease((t - .3) / .65);
        e.card = rel => { const local = unit((t - Math.min(Math.abs(rel) / (width * .6), 1) * .34) / .6); return { alpha: unit(local * 4), x: 0, y: (1 - easeQuint(local)) * height * .62, scale: .5 + .5 * ease((local - .18) / .82) }; };
      } else if (introState.kind === 'bloom') {
        e.strength = ease((t - .2) / .8);
        e.card = rel => { const local = easeOut((t - Math.min(Math.abs(rel) / (width * .6), 1) * .25) / .55); return { alpha: local, x: 0, y: 0, scale: .92 + .08 * local }; };
      } else if (introState.kind === 'deal') {
        e.strength = easeOut((t - .45) / .5);
        e.card = rel => { const spread = Math.min(Math.abs(rel) / (width * .6), 1) * .3; return { alpha: easeOut((t - spread) / .12), x: -rel * (1 - easeOut((t - .12 - spread) / .5)), y: 0, scale: 1 }; };
      } else if (introState.kind === 'spin') { e.alpha = easeOut(t / .25); e.strength = easeOut((t - .55) / .45); }
      else { e.alpha = e.strength = easeOut(t); }
      return e;
    };
    // The post-process moves pixels. Hit testing must sample the same scene
    // coordinates as lensFragment rather than the unbent screen rectangle.
    const hitAt = (x, y) => {
      const u = lensUniforms;
      const [cx, cy] = u.uCenter.value, [hw, hh] = u.uHalf.value;
      const a = u.uAngle.value, exponent = u.uExponent.value;
      const ca = Math.cos(a), sa = Math.sin(a), rx = x - cx, ry = cy - y;
      const lx = ca * rx + sa * ry, ly = -sa * rx + ca * ry;
      const kx = Math.max(Math.abs(lx) / hw, 1e-5), ky = Math.max(Math.abs(ly) / hh, 1e-5);
      const nd = (kx ** exponent + ky ** exponent) ** (1 / exponent);
      const gx = kx ** (exponent - 1) * Math.sign(lx) / hw * nd ** (1 - exponent);
      const gy = ky ** (exponent - 1) * Math.sign(ly) / hh * nd ** (1 - exponent);
      const glen = Math.max(Math.hypot(gx, gy), 1e-6), edge = (nd - 1) / glen;
      const nx = ca * gx / glen - sa * gy / glen, ny = sa * gx / glen + ca * gy / glen;
      const ax = -ny, ay = nx;
      const t = unit((edge + u.uInner.value) / (u.uInner.value + u.uOuter.value));
      const ramp = t ** 3 * (t * (t * 6 - 15) + 10), slope = 16 * t * t * (1 - t) ** 2;
      const reachX = rx / (width * .5), sideT = unit((Math.abs(reachX) - .02) / .28);
      const side = sideT * sideT * (3 - 2 * sideT) * (u.uCurl.value === 0 ? Math.sign(reachX) : u.uCurl.value);
      const amount = u.uFlow.value * u.uStrength.value;
      const lift = ramp * side * amount, swirl = ay * side * slope * amount * .35;
      const sx = x - ax * swirl, sy = y + lift + ay * swirl;
      return instances.find(inst => sx >= inst.x0 && sx <= inst.x1 && sy >= inst.y0 && sy <= inst.y1);
    };
    const drawFrame = now => {
      raf = 0;
      if (!alive || !visible || document.hidden || contextLost) return;
      if (resizePending) { resizePending = false; applyResize(); }
      const s = settingsRef.current, dt = clamp((now - last) / 1000, .001, .05); last = now;
      if (!slots.length) { renderer.bindFramebuffer(); gl.clear(gl.COLOR_BUFFER_BIT); return; }
      const m = metrics(s), n = slots.length; let animating = false;
      if (resnap) { goal = m.centers[0]; pos = goal; lastPos = pos; vel = 0; resnap = false; }
      else if (layout && layout.loop !== m.loop) { pos = remap(layout, m, pos); goal = remap(layout, m, goal); pointer.startPos = pos + pointer.x - pointer.startX; animating = true; }
      layout = m;
      if (!introState.running && !introState.done && (slots.every(slot => slot.loaded || slot.failed) || now - introState.readyAt > 3500)) {
        introState.kind = reduced.matches ? 'fade' : s.intro;
        introState.running = !!DURATIONS[introState.kind]; introState.done = !introState.running;
        if (introState.done) setRevealed(true);
        if (introState.kind === 'spin') { const distance = m.loop * 1.6 + width; pos = goal + distance; vel = -distance * 3; }
      }
      if (introState.running) {
        introState.t = Math.min(1, introState.t + dt / DURATIONS[introState.kind]); animating = true;
        if (introState.t === 1) { introState.running = false; introState.done = true; setRevealed(true); }
      }
      if (mode === 'wheel' && now - wheelAt > 150) { goal = snap(m, goal); mode = 'spring'; }
      if (!pointer.dragging) {
        const k = introState.running && introState.kind === 'spin' ? 9 : mode === 'wheel' ? 80 : 55;
        const steps = Math.ceil(dt * 240), h = dt / steps;
        for (let i = 0; i < steps; i++) { vel += (k * (goal - pos) - 2 * Math.sqrt(k) * vel) * h; pos += vel * h; }
        if (Math.abs(goal - pos) < .05 && Math.abs(vel) < .5) { pos = goal; vel = 0; } else animating = true;
      } else animating = true;
      if (Math.abs(pos) > m.loop * 8) { const shift = Math.round(pos / m.loop) * m.loop; pos -= shift; goal -= shift; pointer.startPos -= shift; lastPos -= shift; }
      const current = nearest(m, pos);
      if (activeIndex !== current) { activeIndex = current; setActive(current); callbacksRef.current.onChange?.(current, itemsRef.current[current]); }
      if (focus.pending >= 0 && Math.abs(goal - pos) < 1.5 && Math.abs(vel) < 30) { if (current === focus.pending) openFocus(current); else focus.pending = -1; }
      if (s.autoplay && n > 1 && !reduced.matches) {
        if (introState.done && focus.target === 0 && focus.t < .01 && !pointer.over && !pointer.down && !hasFocus && Math.abs(goal - pos) < 1 && now - interactedAt > 3000 && now - autoplayAt > s.interval * 1000) { autoplayAt = now; step(1); }
        animating = true;
      }
      const travel = Math.abs(pos - lastPos) / dt; lastPos = pos;
      const energyTarget = reduced.matches ? 0 : Math.min(travel / 2600, 1);
      energy += (energyTarget - energy) * (1 - Math.exp(-dt / (energyTarget > energy ? .07 : .35)));
      if (energy > .001) animating = true;
      const liquidAmount = reduced.matches ? 0 : s.liquid;
      deformVel += (120 * (clamp(vel / 2200, -1, 1) - deform) - 2 * Math.sqrt(120) * .32 * deformVel) * dt;
      deform += deformVel * dt;
      if (Math.abs(deform) > .0005 || Math.abs(deformVel) > .005) animating = true;
      focus.v += (64 * (focus.target - focus.t) - 16 * focus.v) * dt; focus.t += focus.v * dt;
      if (Math.abs(focus.target - focus.t) < .0005 && Math.abs(focus.v) < .001) { focus.t = focus.target; focus.v = 0; } else animating = true;
      const focusAmount = unit(focus.t), focusEase = ease(focusAmount);
      const fw = m.widths[focus.index] || m.cardH;
      const focusScale = Math.max(1, Math.min(1.3, height * .84 / m.cardH, width * .92 / fw));
      container.style.setProperty('--flex-carousel-lift', (1 + (focusScale - 1) * focusEase).toFixed(4));
      const effects = introEffects(), homeX = width / 2, homeY = height / 2;
      const follow = s.followCursor && pointer.over && !pointer.dragging && !pointer.touch && !focus.target;
      const aimX = follow ? pointer.x : homeX, aimY = follow ? pointer.y : homeY;
      if (!lens.ready) { lens.x = homeX; lens.y = homeY; lens.ready = true; }
      const damping = 2 * Math.sqrt(110) * .8;
      lens.vx += (110 * (aimX - lens.x) - damping * lens.vx) * dt; lens.vy += (110 * (aimY - lens.y) - damping * lens.vy) * dt;
      lens.x += lens.vx * dt; lens.y += lens.vy * dt;
      if (Math.abs(aimX - lens.x) + Math.abs(aimY - lens.y) > .2 || Math.abs(lens.vx) + Math.abs(lens.vy) > .5) animating = true;
      slots.forEach(slot => { if (slot.loaded && slot.ready < 1) { slot.ready = Math.min(1, slot.ready + dt / .45); animating = true; } });
      if (dirty || animating || pointer.dragging) {
        dirty = false; instances = [];
        const u = cardProgram.uniforms; u.uResolution.value = [width, height]; u.uDpr.value = renderer.dpr; u.uRadius.value = s.radius;
        const draws = [], shrink = 1 - s.squeeze * energy;
        for (let i = 0; i < n; i++) {
          const w = m.widths[i], baseRel = n === 1 ? 0 : wrap(m.centers[i] - pos, m.loop);
          // A single note must not be tiled into a row of duplicate covers.
          const repeats = n === 1 ? 0 : Math.ceil(width / m.loop) + 1;
          for (let repeat = -repeats; repeat <= repeats; repeat++) {
            const rel = baseRel + repeat * m.loop;
            if (Math.abs(rel) - w / 2 > width + 40) continue;
            const fx = effects.card?.(rel); let x = homeX + rel + (fx?.x || 0), scale = shrink * (fx?.scale ?? 1), alpha = fx?.alpha ?? 1;
            if (focusAmount > 0) {
              if (i === focus.index && Math.abs(rel) < w) scale *= 1 + (focusScale - 1) * focusEase;
              else { const part = ease(focusAmount * 1.25 - Math.min(Math.abs(rel) / width, 1) * .25); x += Math.sign(rel) * part * width * .7; alpha *= 1 - part; }
            }
            const cw = w * scale;
            if (alpha <= .001 || x + cw / 2 < -40 || x - cw / 2 > width + 40) continue;
            draws.push({ index: i, rel, x, y: homeY + (fx?.y || 0), cw, ch: m.cardH * scale, alpha });
          }
        }
        draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));
        let first = true;
        for (const d of draws) {
          const slot = slots[d.index];
          u.tMap.value = slot.loaded ? slot.texture : placeholder; u.uRect.value = [d.x, d.y, d.cw + 2, d.ch + 2]; u.uSize.value = [d.cw, d.ch];
          u.uImage.value = slot.image; u.uAlpha.value = d.alpha; u.uReady.value = slot.ready; u.uPlaceholder.value = slot.color;
          u.uShift.value = reduced.matches ? 0 : clamp(d.rel / (width * .75), -1, 1);
          renderer.render({ scene: cardMesh, target, clear: first }); first = false;
          instances.unshift({ index: d.index, x0: d.x - d.cw / 2, x1: d.x + d.cw / 2, y0: d.y - d.ch / 2, y1: d.y + d.ch / 2 });
        }
        if (first) { renderer.bindFramebuffer(target); gl.viewport(0, 0, target.width, target.height); gl.clear(gl.COLOR_BUFFER_BIT); }
        renderer.bindFramebuffer(); target.texture.bind(); gl.generateMipmap(gl.TEXTURE_2D);
        const halfW = s.lensWidth * width / 2 * (1 + Math.abs(deform) * liquidAmount * .16);
        const halfH = s.lensHeight * width / 2 * (1 - Math.abs(deform) * liquidAmount * .08);
        lensUniforms.uResolution.value = [width, height]; lensUniforms.uDpr.value = renderer.dpr;
        lensUniforms.uCenter.value = [lens.x - deform * 14 * liquidAmount, lens.y]; lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
        lensUniforms.uAngle.value = s.tilt * Math.PI / 180; lensUniforms.uExponent.value = 2 + (1 - s.roundness) ** 1.5 * 10;
        lensUniforms.uInner.value = Math.max(4, s.reach * (halfW + halfH) * .5); lensUniforms.uOuter.value = lensUniforms.uInner.value * 1.6;
        lensUniforms.uFlow.value = s.bend * (halfW + halfH) * .45; lensUniforms.uCurl.value = s.curl === 'rise' ? 1 : s.curl === 'fall' ? -1 : 0;
        lensUniforms.uDispersion.value = s.dispersion * .12 * (1 + Math.abs(deform) * liquidAmount * 1.2);
        lensUniforms.uStrength.value = effects.strength * (1 - focusEase) * (reduced.matches ? 0 : 1); lensUniforms.uSceneAlpha.value = effects.alpha;
        renderer.render({ scene: lensMesh });
        if (!contextLost && effects.alpha > .01 && slots.some(slot => slot.loaded)) setRenderMode('webgl');
      }
      const hit = hitAt(pointer.x, pointer.y);
      if (pointer.over && !pointer.dragging && introState.done && s.focusOnClick && (hit || focus.target)) container.dataset.hover = focus.target ? 'close' : 'open';
      else container.removeAttribute('data-hover');
      if (animating || !introState.done || dirty || pointer.down) start();
    };
    const frame = now => {
      try { drawFrame(now); }
      catch { contextLost = true; stop(); releasePointer(); setRenderMode('fallback'); }
    };
    const localPoint = e => { const rect = container.getBoundingClientRect(); return [e.clientX - rect.left, e.clientY - rect.top]; };
    const onPointerDown = e => {
      if (container.dataset.mode !== 'webgl') return;
      if (pointer.down || e.isPrimary === false || (e.button !== undefined && e.button !== 0)) return;
      if (e.target.closest?.('button,a,input')) return;
      skipIntro(); const [x, y] = localPoint(e);
      Object.assign(pointer, { down: true, id: e.pointerId, touch: e.pointerType === 'touch', startX: x, startY: y, x, y, startPos: pos, dragging: false, samples: [{ x, t: performance.now() }] });
      interactedAt = performance.now(); if (Math.abs(vel) > 40) { goal = pos; vel = 0; }
      container.focus({ preventScroll: true }); dirty = true; start();
    };
    const onPointerMove = e => {
      if (container.dataset.mode !== 'webgl') return;
      if (!pointer.down && !container.contains(e.target)) return;
      if (e.isPrimary === false || (pointer.down && e.pointerId !== pointer.id)) return;
      const [x, y] = localPoint(e); pointer.x = x; pointer.y = y;
      pointer.over = x >= 0 && x <= width && y >= 0 && y <= height;
      if (pointer.down) {
        const dx = x - pointer.startX, dy = y - pointer.startY, slop = pointer.touch ? 10 : 5;
        if (!pointer.dragging) {
          if (pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) { releasePointer(); return; }
          if (Math.abs(dx) > slop && slots.length > 1) {
            pointer.dragging = true; pointer.startX = x; pointer.startPos = pos; closeFocus();
            try { container.setPointerCapture(e.pointerId); } catch { /* Window listeners still finish the drag. */ }
            container.setAttribute('data-dragging', '');
          }
        }
        if (pointer.dragging) {
          pos = pointer.startPos - (x - pointer.startX); goal = pos; vel = 0;
          const now = performance.now(); pointer.samples.push({ x, t: now });
          while (pointer.samples.length > 2 && now - pointer.samples[0].t > 100) pointer.samples.shift();
        }
      }
      dirty = true; start();
    };
    const onPointerUp = e => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      const dragging = pointer.dragging, samples = pointer.samples.slice(); releasePointer();
      interactedAt = performance.now(); const m = metrics(settingsRef.current);
      if (!slots.length) return;
      if (dragging) {
        const first = samples[0], end = samples[samples.length - 1];
        vel = first && end && end.t > first.t && performance.now() - end.t < 70 ? clamp(-(end.x - first.x) / (end.t - first.t) * 1000, -6000, 6000) : 0;
        goal = snap(m, pos + vel * .32); mode = 'spring'; dirty = true; start(); return;
      }
      if (closeFocus()) return;
      const [x, y] = localPoint(e);
      const hit = hitAt(x, y);
      if (!hit) return;
      if (hit.index === activeIndex && Math.abs(goal - pos) < 2) {
        callbacksRef.current.onSelect?.(hit.index, itemsRef.current[hit.index]);
        if (settingsRef.current.focusOnClick) openFocus(hit.index);
      } else {
        goal = snap(m, pos + (hit.x0 + hit.x1) / 2 - width / 2); mode = 'spring';
        if (settingsRef.current.focusOnClick) focus.pending = hit.index;
        dirty = true; start();
      }
    };
    const cancelPointer = e => {
      if (e?.pointerId !== undefined && pointer.down && e.pointerId !== pointer.id) return;
      releasePointer(); goal = snap(metrics(settingsRef.current), pos); mode = 'spring'; dirty = true; start();
    };
    const onWheel = e => {
      if (container.dataset.mode !== 'webgl') return;
      const s = settingsRef.current; if (e.ctrlKey || slots.length < 2) return;
      let dx = e.deltaX, dy = e.deltaY;
      if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) { dx = dy; dy = 0; }
      const horizontal = Math.abs(dx) > Math.abs(dy); if (!horizontal && !s.captureWheel) return;
      e.preventDefault(); skipIntro(); interactedAt = performance.now(); if (closeFocus()) return;
      const multiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
      goal += clamp((horizontal ? dx : dy) * multiplier, -120, 120) * 1.25;
      mode = 'wheel'; wheelAt = performance.now(); dirty = true; start();
    };
    const onKeyDown = e => {
      if (container.dataset.mode !== 'webgl') {
        if (e.target !== container) return;
        if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); fallbackStep(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1); }
        return;
      }
      if (e.target !== container || !slots.length || e.repeat && (e.key === 'Enter' || e.key === ' ')) return;
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); step(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); skipIntro(); closeFocus(); goTo(e.key === 'Home' ? 0 : slots.length - 1); }
      else if (e.key === 'Escape') { if (closeFocus()) e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); skipIntro(); if (closeFocus() || activeIndex < 0) return;
        callbacksRef.current.onSelect?.(activeIndex, itemsRef.current[activeIndex]);
        if (settingsRef.current.focusOnClick) openFocus(activeIndex);
      }
    };
    const visibility = () => {
      if (document.hidden || !visible) { stop(); releasePointer(); }
      else { dirty = true; start(); }
    };
    listen(container, 'pointerdown', onPointerDown);
    listen(window, 'pointermove', onPointerMove);
    listen(window, 'pointerup', onPointerUp);
    listen(window, 'pointercancel', cancelPointer);
    listen(window, 'blur', cancelPointer);
    listen(container, 'lostpointercapture', e => { if (pointer.down && e.pointerId === pointer.id) cancelPointer(e); });
    listen(container, 'pointerleave', () => { pointer.over = false; dirty = true; start(); });
    listen(container, 'wheel', onWheel, { passive: false });
    listen(container, 'keydown', onKeyDown);
    listen(container, 'focusin', () => { hasFocus = true; });
    listen(container, 'focusout', e => { if (!container.contains(e.relatedTarget)) hasFocus = false; });
    listen(document, 'visibilitychange', visibility);
    listen(reduced, 'change', () => { skipIntro(); dirty = true; start(); });
    listen(canvas, 'webglcontextlost', e => { e.preventDefault(); contextLost = true; stop(); releasePointer(); setRenderMode('fallback'); });
    // A restored context remains on the accessible DOM fallback; remounting recreates all OGL resources.
    const ro = new ResizeObserver(() => { resizePending = true; start(); }); ro.observe(container);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibility(); }); io.observe(container);
    engineRef.current = { wake() { dirty = true; start(); }, setItems, step, close: closeFocus };
    setRenderMode('fallback'); setItems(itemsRef.current);
    return () => {
      alive = false; visible = false; engineRef.current = null; stop();
      ac.abort(); releasePointer(); ro.disconnect(); io.disconnect();
      slots.forEach(slot => slot.dispose()); slots = [];
      destroyGPU();
    };
  }, []);

  const current = list[active] || list[0];
  const activeNumber = list.length ? Math.min(active + 1, list.length) : 0;
  return <div ref={containerRef} className={`flex-carousel ${className}`.trim()}
    data-mode={renderMode} data-focus={focusOpen ? '' : undefined} data-empty={!list.length ? '' : undefined}
    style={{ ...style, '--flex-carousel-half': `${number(cardHeight, .5, .05, .9) * 50}%`, '--flex-carousel-radius': `${number(radius, 0, 0, 200)}px` }}
    role="region" aria-roledescription="轮播" aria-label={ariaLabel} tabIndex={list.length ? 0 : -1}>
    {renderMode === 'fallback' && <div className="flex-carousel__fallback" aria-label="笔记封面">
      {list.map((item, index) => <a key={`${item.id || item.href || item.src}-${index}`} href={item.href || undefined} className="flex-carousel__fallback-card"
        aria-current={active === index ? 'true' : undefined} onFocus={() => { setActive(index); callbacksRef.current.onChange?.(index, item); }}>
        <img src={item.src} alt={item.alt || item.title || ''} loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} />
        <span>{item.title || item.alt || `笔记 ${index + 1}`}</span>
      </a>)}
    </div>}
    {captions && current && !focusOpen && (revealed || renderMode === 'fallback') && <div className="flex-carousel__caption" aria-hidden="true">
      <span key={`${active}-${current.title}`} className="flex-carousel__title">{current.title || current.alt}{current.subtitle && <span className="flex-carousel__subtitle">{current.subtitle}</span>}</span>
      <span className="flex-carousel__count" data-hidden={focusOpen ? '' : undefined}><Digits value={activeNumber} /><span className="flex-carousel__slash">/</span><span>{String(list.length).padStart(2, '0')}</span></span>
    </div>}
    <div className="flex-carousel__live" aria-live="polite" aria-atomic="true">{current ? `${current.title || current.alt || '笔记'}，第 ${activeNumber} / ${list.length} 篇` : '没有匹配的笔记'}</div>
  </div>;
});
export default FlexCarousel;
