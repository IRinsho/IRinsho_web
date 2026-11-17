/* =========================================================
 *  HoloCard —— 镭射卡（React Bits 组件，Web Component 版）
 *  ---------------------------------------------------------
 *  逻辑和着色器与原版一一对应，只把 React 的外壳换成了
 *  <holo-card> 自定义元素。换的原因：
 *    · 这个站是纯 Astro 静态站，为一个卡片装 React（+@astrojs/react）
 *      要多下 40 多 KB，还得给 9 张卡各 hydrate 一次；
 *    · 卡面文字（序号 / 标题 / 日期）留在 Astro 服务端渲染的 HTML 里，
 *      搜索引擎、无 JS 浏览、右键复制链接都照常 —— 脚本只负责「上箔」。
 *
 *  用法（结构和原版渲染结果完全一致）：
 *    <holo-card image="…" preset="bursts" radius="26" aria-label="…">
 *      <span class="holo-card__shadow"></span>
 *      <div class="holo-card__rotor">
 *        <div class="holo-card__face holo-card__face--front">
 *          <img src="…" alt="" decoding="async" />
 *          <canvas></canvas>
 *          <!-- 叠加层：随便放，脚本不碰它 -->
 *        </div>
 *      </div>
 *    </holo-card>
 *
 *  属性 = 原版 props：
 *    image / back-image / preset / intensity / scale / edge-sparkle /
 *    frame / glare / foil-color / width / radius / tilt-max / hover-scale /
 *    idle / shadow / alt
 *  设置 back-image 就会变成「可翻面」的按钮（点击 / Enter / 空格）。
 * ======================================================= */

const PRESETS = ['bursts', 'stars', 'shards', 'cosmos', 'rainbow', 'swirl', 'glitter', 'gold'];
const PERSPECTIVE = 1100;
const CARD_RATIO = 63 / 88;

const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uArt;
uniform vec2 uSize;
uniform float uAspect;
uniform vec2 uTilt;
uniform vec2 uLight;
uniform float uDistance;
uniform int uPreset;
uniform float uIntensity;
uniform float uScale;
uniform float uEdge;
uniform float uFrame;
uniform float uRadius;
uniform float uGlare;
uniform vec3 uFoil;
uniform float uReady;
/* 封面图和卡面比例不一致时，纹理不能直接拉满 —— 要和 CSS 的
   object-fit: cover 用同一套裁切，否则画面和底下的 <img> 会错位，
   看起来像有重影。uCover 是缩放，uCoverOffset 是居中偏移。 */
uniform vec2 uCover;
uniform vec2 uCoverOffset;

out vec4 outColor;

const float TAU = 6.28318530718;

struct Foil {
  float mask;
  float angle;
  float jitter;
  vec2 facet;
};

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + 17.31));
}

vec3 hue(float t) {
  t = abs(fract(t * 0.5) * 2.0 - 1.0);
  vec3 c = mix(vec3(0.1, 0.25, 1.0), vec3(0.0, 0.85, 1.0), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(0.25, 1.0, 0.2), smoothstep(0.25, 0.45, t));
  c = mix(c, vec3(1.0, 0.92, 0.05), smoothstep(0.45, 0.65, t));
  c = mix(c, vec3(1.0, 0.45, 0.05), smoothstep(0.65, 0.85, t));
  return mix(c, vec3(0.95, 0.12, 0.3), smoothstep(0.85, 1.0, t));
}

Foil bursts(vec2 p) {
  vec2 q = mat2(0.7071068, 0.7071068, -0.7071068, 0.7071068) * (p - vec2(0.5, 0.5 * uAspect)) / (0.283 / uScale);
  vec2 d = fract(q) - 0.5;
  float u = length(d) / 0.49;
  float angle = atan(d.y, d.x);
  if (u < 0.12) {
    float ring = min(floor(u / 0.045 + 0.5), 2.0);
    float count = max(1.0, ring * 6.0);
    float spot = (floor(angle / TAU * count) + 0.5) / count * TAU;
    vec2 dot = vec2(cos(spot), sin(spot)) * ring * 0.045;
    float m = smoothstep(0.024, 0.012, length(d / 0.49 - dot));
    return Foil(m, angle, 0.5, vec2(0.0));
  }
  bool inner = u < 0.66;
  float slot = angle / TAU * (inner ? 56.0 : 72.0);
  bool shifted = mod(floor(slot), 2.0) > 0.5;
  vec2 band = inner ? (shifted ? vec2(0.45, 0.61) : vec2(0.33, 0.49)) : (shifted ? vec2(0.84, 0.99) : vec2(0.7, 0.85));
  float across = abs(u - (band.x + band.y) * 0.5) / ((band.y - band.x) * 0.5);
  float along = abs(fract(slot) - 0.5) * 2.0;
  float width = inner ? 0.72 : 0.6;
  float m = smoothstep(1.0, 0.78, across) * smoothstep(width, width - 0.2, along);
  return Foil(m, angle, 0.5, vec2(0.0));
}

Foil stars(vec2 p) {
  Foil best = Foil(0.0, 0.0, 0.0, vec2(0.0));
  vec2 g = p / (0.08 / uScale);
  vec2 base = floor(g);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      float pick = hash(id + 1.3);
      vec2 d = g - (id + 0.5 + (hash2(id) - 0.5) * 0.55);
      float m = smoothstep(0.07, 0.035, length(d));
      if (pick < 0.62) {
        float size = mix(0.16, 0.5, pow(hash(id + 9.0), 1.8));
        float sector = TAU / (pick < 0.3 ? 4.0 : 5.0);
        float k = abs(fract((atan(d.y, d.x) + hash(id + 4.0) * TAU) / sector) - 0.5) * 2.0;
        float edge = size * mix(1.0, 0.36, pow(k, 0.6));
        m = smoothstep(edge, edge * 0.8, length(d));
      }
      if (m > best.mask) best = Foil(m, hash(id + 6.0) * TAU, hash(id + 8.0), (hash2(id + 2.0) - 0.5) * 0.6);
    }
  }
  return best;
}

Foil shards(vec2 p) {
  vec2 g = p * 19.0 * uScale;
  vec2 base = floor(g);
  float best = 9.0;
  float second = 9.0;
  vec2 id = base;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      float d = length(cell + 0.08 + hash2(cell) * 0.84 - g);
      if (d < best) {
        second = best;
        best = d;
        id = cell;
      } else if (d < second) {
        second = d;
      }
    }
  }
  float crack = smoothstep(0.015, 0.07, second - best);
  float shine = 0.25 + 0.75 * pow(hash(id + 7.7), 2.0);
  return Foil((0.2 + 0.8 * crack) * shine, hash(id + 3.17) * TAU, hash(id + 11.73), (hash2(id + 5.0) - 0.5) * 0.5);
}

Foil cosmos(vec2 p) {
  Foil best = Foil(0.0, 0.0, 0.0, vec2(0.0));
  vec2 g = p / (0.16 / uScale);
  vec2 base = floor(g);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 d = g - (id + 0.5 + (hash2(id) - 0.5) * 0.7);
      float size = mix(0.16, 0.52, hash(id + 2.0));
      float r = length(d);
      float m = max(smoothstep(0.05, 0.0, abs(r - size)), smoothstep(size, size - 0.04, r) * 0.22);
      if (m > best.mask) best = Foil(m, hash(id + 6.0) * TAU + atan(d.y, d.x) * 0.5, hash(id + 1.0), (hash2(id + 4.0) - 0.5) * 0.5);
    }
  }
  vec2 fine = p / (0.035 / uScale);
  vec2 cell = floor(fine);
  float dots = smoothstep(0.2, 0.1, length(fine - cell - 0.5 - (hash2(cell + 9.0) - 0.5) * 0.6)) * step(0.55, hash(cell + 2.0));
  if (dots > best.mask) best = Foil(dots, hash(cell) * TAU, hash(cell + 3.0), (hash2(cell + 7.0) - 0.5) * 0.6);
  return best;
}

Foil rainbow(vec2 p) {
  return Foil(0.86 + 0.14 * hash(floor(p * 700.0 * uScale)), 0.2, 0.5, vec2(0.0));
}

Foil swirl(vec2 p) {
  vec2 d = p - vec2(0.5, 0.42 * uAspect);
  float angle = atan(d.y, d.x);
  float rays = 0.55 + 0.45 * smoothstep(0.3, 0.7, abs(fract(angle / TAU * 60.0 * uScale) - 0.5) * 2.0);
  return Foil(rays, angle, length(d), vec2(0.0));
}

Foil glitter(vec2 p) {
  vec2 g = p * 72.0 * uScale;
  vec2 cell = floor(g);
  float size = mix(0.18, 0.4, hash(cell + 3.0));
  float m = smoothstep(size, size * 0.55, length(fract(g) - 0.5 - (hash2(cell) - 0.5) * 0.5)) * step(0.25, hash(cell + 5.0));
  return Foil(m, hash(cell + 7.0) * TAU, hash(cell + 9.0), (hash2(cell + 11.0) - 0.5) * 0.9);
}

Foil gold(vec2 p) {
  Foil flake = glitter(p * 0.8);
  if (flake.mask > 0.5) return flake;
  float etch = 0.55 + 0.45 * smoothstep(0.2, 0.8, abs(fract((p.x * 0.6 + p.y) * 140.0 * uScale) - 0.5) * 2.0);
  return Foil(etch, 0.9, 0.4, vec2(0.0));
}

vec3 sparkles(vec2 p, vec3 halfway, vec2 sweep, float awake) {
  vec2 g = p * 62.0;
  vec2 cell = floor(g);
  vec2 d = fract(g) - 0.5 - (hash2(cell) - 0.5) * 0.36;
  float spin = hash(cell + 3.0) * TAU;
  d = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * d;
  vec2 a = abs(d);
  float hexagon = max(a.x * 0.866 + a.y * 0.5, a.y);
  float size = mix(0.22, 0.38, hash(cell + 2.0));
  float piece = smoothstep(size, size - 0.07, hexagon) * step(0.42, hash(cell + 4.0));
  vec3 facet = normalize(vec3((hash2(cell + 6.0) - 0.5) * 0.9, 1.0));
  float flash = pow(max(dot(facet, halfway), 0.0), 6.0);
  vec3 tint = hue(dot(sweep, vec2(cos(spin), sin(spin))) * 1.2 + dot(sweep, vec2(0.8, 0.6)) * 0.8 + hash(cell + 8.0) * 0.5);
  vec3 color = piece * tint * (0.3 + 1.6 * flash) * awake;
  vec2 fine = p * 210.0;
  vec2 speckCell = floor(fine);
  float speck = smoothstep(0.24, 0.0, length(fract(fine) - 0.5 - (hash2(speckCell) - 0.5) * 0.5)) * step(0.72, hash(speckCell + 1.0));
  float speckFlash = pow(max(dot(normalize(vec3((hash2(speckCell + 2.0) - 0.5) * 0.9, 1.0)), halfway), 0.0), 10.0);
  return color + vec3(1.2) * speck * speckFlash * (1.0 - piece);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / uSize.x, 1.0 - gl_FragCoord.y / uSize.y);
  vec2 p = vec2(uv.x, uv.y * uAspect);
  vec2 center = vec2(0.5, 0.5 * uAspect);
  vec2 q = abs(p - center) - center + uRadius;
  float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float pixel = 1.0 / uSize.x;
  float alpha = clamp(0.5 - outside / pixel, 0.0, 1.0);
  vec4 sampled = texture(uArt, uv * uCover + uCoverOffset);
  if (uReady > 0.5) alpha *= sampled.a;
  if (alpha <= 0.0) {
    outColor = vec4(0.0);
    return;
  }
  vec3 art = uReady > 0.5 ? pow(sampled.rgb, vec3(2.2)) : vec3(0.12);

  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(uTilt.x), sin(uTilt.x), 0.0, -sin(uTilt.x), cos(uTilt.x));
  mat3 ry = mat3(cos(uTilt.y), 0.0, -sin(uTilt.y), 0.0, 1.0, 0.0, sin(uTilt.y), 0.0, cos(uTilt.y));
  mat3 turn = rx * ry;
  vec3 world = turn * vec3(p - center, 0.0);
  vec3 view = normalize(transpose(turn) * (vec3(0.0, 0.0, uDistance) - world));
  vec3 lamp = vec3((uLight - 0.5) * vec2(1.1, 1.1 * uAspect), 0.9);
  vec3 light = normalize(transpose(turn) * (lamp - world));
  vec3 halfway = normalize(light + view);
  vec2 sweep = light.xy + view.xy;
  float sheen = pow(max(halfway.z, 0.0), 10.0);
  float shine = pow(max(halfway.z, 0.0), 80.0);
  float frame = 1.0 - smoothstep(uFrame - pixel, uFrame + pixel, -outside);

  Foil f;
  if (uPreset == 0) f = bursts(p);
  else if (uPreset == 1) f = stars(p);
  else if (uPreset == 2) f = shards(p);
  else if (uPreset == 3) f = cosmos(p);
  else if (uPreset == 4) f = rainbow(p);
  else if (uPreset == 5) f = swirl(p);
  else if (uPreset == 6) f = glitter(p);
  else f = gold(p);

  vec3 metal = uPreset == 7 ? vec3(1.0, 0.74, 0.38) * dot(uFoil, vec3(0.3333)) * 1.15 : uFoil;
  vec4 look = uPreset == 0 ? vec4(0.25, 1.9, 0.12, 1.0)
    : uPreset == 1 ? vec4(0.6, 1.4, 0.3, 1.0)
    : uPreset == 2 ? vec4(0.9, 0.9, 0.6, 0.5)
    : uPreset == 3 ? vec4(0.7, 1.2, 0.35, 0.85)
    : uPreset == 4 ? vec4(0.0, 2.2, 0.0, 0.45)
    : uPreset == 5 ? vec4(1.6, 0.3, 0.0, 0.4)
    : uPreset == 6 ? vec4(0.9, 1.0, 0.6, 1.0)
    : vec4(0.3, 1.0, 0.2, 0.95);
  vec2 dir = vec2(cos(f.angle), sin(f.angle));
  float phase = dot(sweep, dir) * look.x + dot(sweep, vec2(0.8, 0.6)) * look.y + f.jitter * look.z;
  float spoke = 1.0;
  if (uPreset == 5) {
    float facing = dot(normalize(sweep + 0.0001), dir);
    phase = f.jitter * 2.4 + facing * 0.6 + length(sweep) * 0.8;
    spoke = 0.3 + 0.7 * smoothstep(0.25, 0.95, abs(facing));
  }
  vec3 tint = hue(phase);
  if (uPreset == 7) tint = mix(tint, metal, 0.65);
  float glint = pow(max(dot(normalize(vec3(f.facet, 1.0)), halfway), 0.0), 24.0) * step(0.001, length(f.facet));
  bool layered = uPreset == 2 || uPreset == 4 || uPreset == 5 || uPreset == 7;
  vec3 foil = (layered ? tint : mix(tint, vec3(1.0), 0.12)) * (1.15 + 0.3 * sheen) + metal * glint * 1.2;
  float tilted = smoothstep(0.02, 0.21, length(sin(uTilt)));
  float awake = mix(0.2, 1.0, tilted);
  float strength = uIntensity * f.mask * (1.0 - frame) * awake;
  float band = uPreset == 5 ? spoke : layered ? 0.25 + 0.75 * smoothstep(0.3, 0.95, 0.5 + 0.5 * cos(phase * TAU * 0.5 + 1.3)) : 1.0;
  vec3 color = layered
    ? 1.0 - (1.0 - art) * (1.0 - clamp(foil * look.w * band * strength, 0.0, 1.0))
    : mix(art, foil, clamp(strength * look.w, 0.0, 1.0));
  color += sparkles(p, halfway, sweep, mix(0.55, 1.0, tilted)) * uEdge * frame;
  color += uFoil * sheen * 0.12 * frame;
  color += vec3(sheen * 0.07 + shine * 0.3) * uGlare;
  color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(color * alpha, alpha);
}
`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const parseColor = (value) => {
  const fallback = [0.78, 0.8, 0.84];
  if (typeof document === 'undefined') return fallback;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return fallback;
  ctx.fillStyle = '#000000';
  ctx.fillStyle = value;
  const resolved = ctx.fillStyle;
  if (!resolved.startsWith('#') || resolved.length !== 7) return fallback;
  return [1, 3, 5].map((i) => Math.pow(parseInt(resolved.slice(i, i + 2), 16) / 255, 2.2));
};

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const number = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  if (raw == null || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
};

const flag = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  if (raw == null) return fallback;
  return raw !== 'false' && raw !== '0';
};

/* ---------------------------------------------------------
 *  上下文池
 *  ---------------------------------------------------------
 *  浏览器对同一页面的 WebGL 上下文有硬上限（Chrome 16 个，超出会把
 *  **最早的**直接丢掉 —— 表现就是卡片莫名其妙变成白板）。组件原本
 *  一次只服务一两张卡，放进 20 多张卡的网格里必须自己管：
 *  只保留最近露过面的 MAX_LIVE 张，其余主动 loseContext 退回「只有
 *  印刷面、没有箔」的状态（画布隐藏，<img> 顶上来，不会白板）。
 * ------------------------------------------------------- */
const MAX_LIVE = 10;
const LIVE = [];

const touchLive = (el) => {
  const i = LIVE.indexOf(el);
  if (i >= 0) LIVE.splice(i, 1);
  LIVE.push(el);
  while (LIVE.length > MAX_LIVE) {
    const victim = LIVE.shift();
    if (victim !== el) victim.releaseGL();
  }
};

const STRUCTURE = `
  <span class="holo-card__shadow" aria-hidden="true"></span>
  <div class="holo-card__rotor">
    <div class="holo-card__face holo-card__face--front">
      <canvas></canvas>
    </div>
  </div>
`;

class HoloCardElement extends HTMLElement {
  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (this._live) return;
    this._live = true;
    this._build();
    this._start();
  }

  disconnectedCallback() {
    this._stop();
    this._live = false;
  }

  /* 属性变了就重算设置（preset / intensity 之类随时可改） */
  static get observedAttributes() {
    return ['image', 'preset', 'intensity', 'scale', 'edge-sparkle', 'frame', 'glare', 'foil-color', 'radius', 'tilt-max', 'hover-scale', 'idle'];
  }

  attributeChangedCallback(name) {
    if (!this._live) return;
    this._settings();
    if (name === 'image') this._art();
    this._wake();
  }

  /* ---------- 结构 ---------- */
  _build() {
    this.classList.add('holo-card');
    const image = this.getAttribute('image') || '';
    const backImage = this.getAttribute('back-image') || '';

    /* 服务端已经把整套结构渲染好了；只有手写 <holo-card> 时才补 */
    if (!this.querySelector('.holo-card__rotor')) {
      const frag = document.createElement('template');
      frag.innerHTML = STRUCTURE.trim();
      const front = frag.content.querySelector('.holo-card__face--front');
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.draggable = false;
      front.insertBefore(img, front.firstChild);
      const canvas = front.querySelector('canvas');
      /* 保序：光有 canvas 时也可以放叠加层 */
      while (this.firstChild) front.appendChild(this.firstChild);
      this.appendChild(frag.content);
      canvas.setAttribute('aria-hidden', 'true');
    }

    this._shadow = this.querySelector('.holo-card__shadow');
    this._rotor = this.querySelector('.holo-card__rotor');
    this._front = this.querySelector('.holo-card__face--front');
    this._canvas = this.querySelector('canvas');
    this._img = this._front ? this._front.querySelector('img') : null;

    /* 没有 img 但给了 image 属性时补一张（虚拟的，只喂纹理） */
    if (!this._img && image) {
      this._img = new Image();
      this._img.src = image;
    }
    this._img?.setAttribute('draggable', 'false');

    /* 翻面：给了 back-image 才建背面 */
    if (backImage && !this.querySelector('.holo-card__face--back')) {
      const back = document.createElement('div');
      back.className = 'holo-card__face holo-card__face--back';
      const bi = document.createElement('img');
      bi.src = backImage;
      bi.alt = '';
      bi.draggable = false;
      back.appendChild(bi);
      this._rotor.appendChild(back);
    }
    this._back = this.querySelector('.holo-card__face--back');
    this._flippable = Boolean(backImage);
    this._flipped = false;

    const alt = this.getAttribute('alt') || this.getAttribute('aria-label') || '';
    if (alt) this.setAttribute('aria-label', alt);
    this.setAttribute('role', this._flippable ? 'button' : 'img');
    if (this._flippable) {
      this.setAttribute('tabindex', '0');
      this.setAttribute('aria-pressed', 'false');
    }

    this._applySize();
  }

  _applySize() {
    const width = this.getAttribute('width') || '320';
    const radius = number(this, 'radius', 14);
    this.style.setProperty('--hc-w', /%$|vw$/.test(width) ? width : `${width}px`);
    this.style.setProperty('--hc-radius', `${radius}px`);
    if (!this._ratio) this.style.setProperty('--hc-ratio', CARD_RATIO);
  }

  _settings() {
    const preset = this.getAttribute('preset') || 'bursts';
    const fine = typeof matchMedia === 'function'
      ? matchMedia('(hover: hover) and (pointer: fine)').matches
      : true;
    const reduce = typeof matchMedia === 'function'
      ? matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

    this._cfg = {
      preset: Math.max(0, PRESETS.indexOf(preset)),
      intensity: clamp(number(this, 'intensity', 0.85), 0, 1),
      scale: clamp(number(this, 'scale', 1), 0.25, 4),
      edgeSparkle: clamp(number(this, 'edge-sparkle', 0.8), 0, 1),
      frame: clamp(number(this, 'frame', 4), 0, 20) / 100,
      glare: clamp(number(this, 'glare', 0.5), 0, 1),
      foil: parseColor(this.getAttribute('foil-color') || '#e2e6ec'),
      radius: Math.max(0, number(this, 'radius', 14)),
      tiltMax: clamp(number(this, 'tilt-max', 14), 0, 45),
      hoverScale: clamp(number(this, 'hover-scale', 1.04), 0.8, 1.3),
      /* 触屏不漂移：一屏好几张卡会一直跑 WebGL，手机只想发烫 */
      idle: flag(this, 'idle', true) && fine && !reduce,
      reduce
    };
    this._applySize();
  }

  /* ---------- 纹理 ---------- */
  _art() {
    const gl = this._gl;
    if (!gl || gl.isContextLost()) return;
    const img = this._img;
    const src = this.getAttribute('image') || '';
    if (!img) return;

    const upload = () => {
      if (!this._live) return;
      if (img.naturalWidth && img.naturalHeight) {
        this._ratio = img.naturalWidth / img.naturalHeight;
        this.style.setProperty('--hc-ratio', this._ratio);
      }
      try {
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        this._textureReady = true;
        this.toggleAttribute('data-ready', true);
        this._draw();
        this._wake();
      } catch (e) {
        /* 纹理传不上去（跨域图 / 某些浏览器的 SVG）：画布保持透明，
           底下那张 <img> 照样把卡显示出来，只是没有镭射 */
        this._textureReady = false;
        this.removeAttribute('data-ready');
      }
    };

    this._textureReady = false;
    this.removeAttribute('data-ready');

    /* image 属性被改过：同步到结构里那张图（没有图就用虚拟的） */
    if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);

    if (img.complete && img.naturalWidth) upload();
    else {
      img.addEventListener('load', upload, { once: true });
      img.addEventListener('error', () => this.removeAttribute('data-ready'), { once: true });
    }
  }

  /* ---------- 交互 ---------- */
  _start() {
    this._settings();

    const canvas = this._canvas;
    if (!canvas) return;

    this._pointer = { x: 0.5, y: 0.5, inside: false };
    this._state = {
      tiltX: 0, tiltY: 0, tiltVX: 0, tiltVY: 0,
      lightX: 0.36, lightY: 0.26, lightVX: 0, lightVY: 0,
      lift: 1, liftV: 0, turn: 0, turnV: 0,
      clock: Math.random() * 40
    };
    this._calm = 0;
    this._raf = 0;
    this._last = 0;
    this._alive = true;
    this._visible = true;

    /* 上下文不在这里建：等 IntersectionObserver 报「露脸了」再建，
       见 _ensureGL()。一屏 6 张、整页 20 多张卡，全部同时开 WebGL
       会撞上浏览器的上下文上限（超出的会被丢掉，卡片变白板）。 */
    this._gl = null;
    this._program = null;
    this._texture = null;
    this._buffer = null;
    this._uniforms = {};
    this._textureReady = false;

    /* 事件：指针跟随 + 键盘翻面 + 翻面点击 */
    this._ac = new AbortController();
    const { signal } = this._ac;
    const track = (e) => {
      if (e.pointerType === 'touch' && e.type === 'pointermove' && !e.buttons) return;
      const rect = this.getBoundingClientRect();
      this._pointer = {
        x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
        y: clamp((e.clientY - rect.top) / rect.height, 0, 1),
        inside: true
      };
      this._wake();
    };
    const leave = () => {
      this._pointer = { ...this._pointer, inside: false };
      this._wake();
    };
    this.addEventListener('pointerenter', track, { signal });
    this.addEventListener('pointermove', track, { signal });
    this.addEventListener('pointerdown', track, { signal });
    this.addEventListener('pointerleave', leave, { signal });
    this.addEventListener('pointercancel', leave, { signal });
    this.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') leave();
    }, { signal });
    const link = this.closest('a');
    link?.addEventListener('focus', () => {
      this._pointer = { x: 0.68, y: 0.32, inside: true };
      this._ensureGL();
      this._wake();
    }, { signal });
    link?.addEventListener('blur', leave, { signal });
    canvas.addEventListener('webglcontextlost', (e) => {
      // preventDefault 允许被池子回收的上下文稍后恢复。
      e.preventDefault();
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._textureReady = false;
      this.removeAttribute('data-ready');
    }, { signal });
    canvas.addEventListener('webglcontextrestored', () => {
      this._restoring = false;
      if (this._alive) this._buildGLResources(this._gl);
    }, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      } else if (this._visible) {
        this._wake();
      }
    }, { signal });
    this.addEventListener('click', () => this._toggle(), { signal });
    this.addEventListener('keydown', (e) => {
      if (!this._flippable || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (!e.repeat) this._toggle();
    }, { signal });

    /* 尺寸 / 可见性 */
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(canvas);
    this._io = new IntersectionObserver((entries) => {
      this._visible = entries.some((entry) => entry.isIntersecting);
      if (!this._visible) return;
      this._ensureGL();
      this._wake();
    }, { rootMargin: '200px' });
    this._io.observe(this);
  }

  /* ---------- WebGL 上下文：按需创建 + 超量回收 ---------- */
  _ensureGL() {
    const canvas = this._canvas;
    if (!canvas || !this._alive) return;

    const held = this._gl;
    if (held && !held.isContextLost()) {
      touchLive(this);
      return;
    }

    /* 之前被池子回收过：让浏览器把同一个上下文还回来 */
    if (held && held.isContextLost()) {
      touchLive(this);
      if (this._restoring) return;
      this._restoring = true;
      const lose = held.getExtension('WEBGL_lose_context');
      if (lose) lose.restoreContext();
      else this._restoring = false;
      return;
    }

    touchLive(this);
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    } catch (e) {
      gl = null;
    }
    if (!gl) return;
    this._gl = gl;
    this._buildGLResources(gl);
  }

  _buildGLResources(gl) {
    if (!gl || gl.isContextLost()) return;
    this._gl = gl;
    this._program = null;
    this._texture = null;
    this._buffer = null;
    this._uniforms = {};

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (vertex && fragment) {
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.bindAttribLocation(program, 0, 'position');
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) this._program = program;
      else gl.deleteProgram(program);
    }
    if (!this._program) return;

    this._buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this._buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this._texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this._texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    for (const name of [
      'uArt', 'uSize', 'uAspect', 'uTilt', 'uLight', 'uDistance', 'uPreset', 'uIntensity',
      'uScale', 'uEdge', 'uFrame', 'uRadius', 'uGlare', 'uFoil', 'uReady',
      'uCover', 'uCoverOffset'
    ]) {
      this._uniforms[name] = gl.getUniformLocation(this._program, name);
    }

    this._art();
    this._resize();
  }

  /* 池子满了被挤掉时调用：主动交出上下文，退回「只有印刷面」的状态。
     交给浏览器回收，下次露脸时 restoreContext 还能拿回来。 */
  releaseGL() {
    const gl = this._gl;
    if (!gl) return;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._textureReady = false;
    this.removeAttribute('data-ready');
    try {
      if (this._texture) gl.deleteTexture(this._texture);
      if (this._buffer) gl.deleteBuffer(this._buffer);
      if (this._program) gl.deleteProgram(this._program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (e) { /* 已经丢了就算了 */ }
    this._program = null;
    this._texture = null;
    this._buffer = null;
    const i = LIVE.indexOf(this);
    if (i >= 0) LIVE.splice(i, 1);
  }

  _stop() {
    this._alive = false;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._ac?.abort();
    this._ro?.disconnect();
    this._io?.disconnect();
    this.releaseGL();
    this._gl = null;
  }

  _toggle() {
    if (!this._flippable) return;
    this._flipped = !this._flipped;
    this.setAttribute('aria-pressed', this._flipped ? 'true' : 'false');
    this._wake();
  }

  /* ---------- 绘制 ---------- */
  _draw() {
    const gl = this._gl;
    if (!gl || !this._program || gl.isContextLost()) return;
    const cfg = this._cfg;
    const s = this._state;
    const canvas = this._canvas;
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this._program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._texture);
    const u = this._uniforms;
    gl.uniform1i(u.uArt, 0);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform1f(u.uAspect, h / w);
    gl.uniform2f(u.uTilt, (s.tiltX * Math.PI) / 180, ((s.tiltY + s.turn) * Math.PI) / 180);
    gl.uniform2f(u.uLight, s.lightX, s.lightY);
    gl.uniform1f(u.uDistance, PERSPECTIVE / Math.max(1, canvas.clientWidth));
    gl.uniform1i(u.uPreset, cfg.preset);
    gl.uniform1f(u.uIntensity, cfg.intensity);
    gl.uniform1f(u.uScale, cfg.scale);
    gl.uniform1f(u.uEdge, cfg.edgeSparkle);
    gl.uniform1f(u.uFrame, cfg.frame);
    gl.uniform1f(u.uRadius, cfg.radius / Math.max(1, canvas.clientWidth));
    gl.uniform1f(u.uGlare, cfg.glare);
    gl.uniform3f(u.uFoil, cfg.foil[0], cfg.foil[1], cfg.foil[2]);
    gl.uniform1f(u.uReady, this._textureReady ? 1 : 0);

    /* 纹理裁切必须和 CSS 的 object-fit: cover 完全一致，
       否则镭射层和底下的封面图会错位（重影）。 */
    const cardAspect = w / h;
    const imgAspect = this._ratio || cardAspect;
    let sx = 1;
    let sy = 1;
    let ox = 0;
    let oy = 0;
    if (imgAspect > cardAspect) {
      sx = cardAspect / imgAspect;
      ox = (1 - sx) / 2;
    } else {
      sy = imgAspect / cardAspect;
      oy = (1 - sy) / 2;
    }
    gl.uniform2f(u.uCover, sx, sy);
    gl.uniform2f(u.uCoverOffset, ox, oy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _resize() {
    const canvas = this._canvas;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this._draw();
    this._wake();
  }

  _wake() {
    if (this._raf || !this._alive || !this._visible || document.hidden) return;
    this._calm = 0;
    this._last = performance.now();
    this._raf = requestAnimationFrame((now) => this._tick(now));
  }

  _tick(now) {
    this._raf = 0;
    if (!this._alive) return;
    const cfg = this._cfg;
    const s = this._state;
    const pointer = this._pointer;
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - this._last) / 1000));
    this._last = now;

    let targetX = 0;
    let targetY = 0;
    let lightX = 0.36;
    let lightY = 0.26;
    let lift = 1;
    const drifting = cfg.idle && !pointer.inside;

    if (pointer.inside && !cfg.reduce) {
      targetX = (0.5 - pointer.y) * 2 * cfg.tiltMax;
      targetY = (pointer.x - 0.5) * 2 * cfg.tiltMax;
      lightX = pointer.x;
      lightY = pointer.y;
      lift = cfg.hoverScale;
    } else if (drifting) {
      s.clock += dt;
      const t = s.clock;
      targetX = Math.sin(t * 0.7) * cfg.tiltMax * 0.28;
      targetY = Math.sin(t * 0.53 + 1.2) * cfg.tiltMax * 0.4;
      lightX = 0.5 + Math.sin(t * 0.41) * 0.42;
      lightY = 0.38 + Math.sin(t * 0.33 + 0.6) * 0.3;
    }

    const spring = (value, velocity, target, stiffness, damping, h) => {
      const next = velocity + ((target - value) * stiffness - velocity * damping) * h;
      return [value + next * h, next];
    };

    const steps = Math.ceil(dt / (1 / 240));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      [s.tiltX, s.tiltVX] = spring(s.tiltX, s.tiltVX, targetX, 150, 16, h);
      [s.tiltY, s.tiltVY] = spring(s.tiltY, s.tiltVY, targetY, 150, 16, h);
      [s.lightX, s.lightVX] = spring(s.lightX, s.lightVX, lightX, 220, 30, h);
      [s.lightY, s.lightVY] = spring(s.lightY, s.lightVY, lightY, 220, 30, h);
      [s.lift, s.liftV] = spring(s.lift, s.liftV, lift, 320, 30, h);
      [s.turn, s.turnV] = cfg.reduce
        ? [this._flipped ? 180 : 0, 0]
        : spring(s.turn, s.turnV, this._flipped ? 180 : 0, 170, 20, h);
    }

    if (this._rotor) {
      this._rotor.style.transform = `perspective(${PERSPECTIVE}px) scale(${s.lift}) rotateX(${s.tiltX}deg) rotateY(${s.tiltY + s.turn}deg)`;
    }
    if (this._shadow) {
      this._shadow.style.transform = `translate(${-s.tiltY * 0.7}px, ${s.tiltX * 0.7}px) scale(${0.9 + (s.lift - 1) * 1.5})`;
    }
    if (Math.cos(((s.tiltY + s.turn) * Math.PI) / 180) > -0.05) this._draw();

    const motion =
      Math.abs(s.tiltVX) +
      Math.abs(s.tiltVY) +
      Math.abs(s.liftV) * 40 +
      Math.abs(s.turnV) +
      (Math.abs(s.lightVX) + Math.abs(s.lightVY)) * 60 +
      Math.abs(s.tiltX - targetX) +
      Math.abs(s.tiltY - targetY);
    this._calm = motion > 0.02 ? 0 : this._calm + dt;
    if (!this._visible || (!drifting && !pointer.inside && this._calm > 0.3)) return;
    this._raf = requestAnimationFrame((next) => this._tick(next));
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('holo-card')) {
  customElements.define('holo-card', HoloCardElement);
}

export default HoloCardElement;
