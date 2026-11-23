/**
 * RibbonCanvas.jsx  —  折叠光纤丝带 (Three.js Fragment Shader)
 *
 * 完整自包含：React + Three.js，只用 WebGL，零外部资源。
 * 双主题：html[data-theme="synapse"] 时切换到冷紫配色，
 *         默认（KISARA）走深藏青 + 玫红流光。
 * 性能控制：
 *   · IntersectionObserver 离开首屏暂停 rAF
 *   · prefers-reduced-motion → 只渲一帧静止
 *   · 每帧强制 60fps 节流
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/* ---- 双主题色板 ---- */
const PALETTES = {
  kisara: {
    bg:    [0.04, 0.05, 0.10],   // 深藏青 #0a0d1a
    c0:    [0.78, 0.22, 0.37],   // 玫红
    c1:    [0.48, 0.70, 0.90],   // 冰蓝
    c2:    [0.95, 0.90, 0.80],   // 暖白
    glow:  [0.60, 0.15, 0.30],
  },
  synapse: {
    bg:    [0.02, 0.01, 0.07],   // 深空黑 #060010 ish
    c0:    [0.45, 0.25, 0.90],   // 电紫
    c1:    [0.20, 0.75, 0.90],   // 青蓝
    c2:    [0.80, 0.78, 1.00],   // 淡紫白
    glow:  [0.30, 0.15, 0.80],
  },
};

/* ---- Fragment Shader ---- */
const FRAG = /* glsl */`
precision highp float;
uniform float u_time;
uniform vec2  u_res;
uniform vec3  u_bg;
uniform vec3  u_c0;    // 主色（玫红 / 电紫）
uniform vec3  u_c1;    // 副色（冰蓝 / 青蓝）
uniform vec3  u_c2;    // 高光（暖白 / 淡紫白）
uniform vec3  u_glow;
uniform float u_fade;  // 滚动淡出 0→1

/* ---- 噪声工具 ---- */
vec3 permute3(vec3 x){return mod((x*34.0+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(.211,.366,-.577,.024);
  vec2 i=floor(v+dot(v,C.yy)),x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1,0):vec2(0,1);
  vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;
  i=mod(i,289.0);
  vec3 p=permute3(permute3(i.y+vec3(0,i1.y,1))+i.x+vec3(0,i1.x,1));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m*m*m;
  vec3 x=2.0*fract(p*C.www)-1.0;
  vec3 h=abs(x)-.5;
  vec3 ox=floor(x+.5);
  vec3 a0=x-ox;
  m*=1.79284291-.853*(a0*a0+h*h);
  vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}

/* ---- 丝带 / 折叠流光 ---- */
float ribbon(vec2 uv, float t, float off, float width) {
  /* 丝带中心线 y 由多层噪声折叠出来 */
  float n1 = snoise(vec2(uv.x * 1.8 + t * 0.18 + off, t * 0.08));
  float n2 = snoise(vec2(uv.x * 3.4 - t * 0.11 + off * 1.7, t * 0.05 + 1.3));
  float n3 = snoise(vec2(uv.x * 0.6 + t * 0.06 + off * 0.4, t * 0.03 + 2.6));
  float cy = n1 * 0.28 + n2 * 0.14 + n3 * 0.08;
  float d = abs(uv.y - cy);
  /* 软边：中心高光，边缘渐散 */
  float edge = smoothstep(width, width * 0.1, d);
  float core = smoothstep(width * 0.4, 0.0, d);
  return edge * 0.6 + core * 0.4;
}

/* ---- 粒子尘埃 ---- */
float sparkle(vec2 uv, float t) {
  vec2 g = floor(uv * 60.0);
  float r = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5);
  float r2 = fract(sin(dot(g, vec2(269.5, 183.3))) * 43758.5);
  float blink = smoothstep(0.92, 1.0, sin(r * 6.28 + t * (0.5 + r2 * 1.5)));
  return blink * step(0.97, r);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - u_res * .5) / min(u_res.x, u_res.y);
  /* 视角稍微向右倾斜，丝带从左下流向右上 */
  float ang = -.38;
  mat2 rot = mat2(cos(ang),-sin(ang),sin(ang),cos(ang));
  uv = rot * uv;

  float t = u_time;
  vec3 col = u_bg;

  /* 三条丝带叠加 */
  float r0 = ribbon(uv, t, 0.0,   0.055);
  float r1 = ribbon(uv, t, 1.84,  0.038);
  float r2 = ribbon(uv, t, 3.57,  0.028);

  col = mix(col, u_c1 * 0.8 + u_bg * 0.2, r2 * 0.5);
  col = mix(col, u_c0,                      r1 * 0.65);
  col = mix(col, u_c2,                      r0 * 0.85);

  /* 丝带核心辉光 */
  float glow = r0 * 0.6 + r1 * 0.3;
  col += u_glow * glow * 0.4;

  /* 粒子 */
  float sp = sparkle(uv + vec2(t * 0.02, 0.0), t);
  col += u_c2 * sp * 0.9;

  /* 暗角 */
  float vign = 1.0 - smoothstep(0.4, 0.95, length(uv * vec2(0.8, 1.2)));
  col *= vign * 0.55 + 0.5;

  /* 滚动淡出 */
  col = mix(col, u_bg, u_fade);

  gl_FragColor = vec4(col, 1.0);
}
`;

const VERT = `void main(){gl_Position=vec4(position,1.0);}`;

/* ---- 组件 ---- */
export default function RibbonCanvas({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    /* prefers-reduced-motion → 只画一帧 */
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---- WebGL 初始化，失败则直接退出（静态兜底背景接管） ---- */
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    } catch (e) {
      console.warn('[RibbonCanvas] WebGL init failed, falling back to static bg:', e.message);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);

    const palette = () => {
      const t = document.documentElement.getAttribute('data-theme');
      return PALETTES[t === 'synapse' ? 'synapse' : 'kisara'];
    };

    const p = palette();
    const uniforms = {
      u_time: { value: 0 },
      u_res:  { value: new THREE.Vector2(1, 1) },  // 先 1×1，resize 马上更新
      u_bg:   { value: new THREE.Vector3(...p.bg) },
      u_c0:   { value: new THREE.Vector3(...p.c0) },
      u_c1:   { value: new THREE.Vector3(...p.c1) },
      u_c2:   { value: new THREE.Vector3(...p.c2) },
      u_glow: { value: new THREE.Vector3(...p.glow) },
      u_fade: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    scene.add(new THREE.Mesh(geo, mat));

    /* resize —— 强制在父元素里量尺寸，避免 canvas 自身 0×0 的情况 */
    const resize = () => {
      const parent = canvas.parentElement || canvas;
      const w = Math.max(1, parent.clientWidth || window.innerWidth);
      const h = Math.max(1, parent.clientHeight || window.innerHeight);
      renderer.setSize(w, h, false);
      uniforms.u_res.value.set(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);

    /* 主题切换 → 更新 palette */
    const onTheme = (e) => {
      const q = e?.detail?.theme === 'synapse' ? 'synapse' : 'kisara';
      const pp = PALETTES[q];
      uniforms.u_bg.value.set(...pp.bg);
      uniforms.u_c0.value.set(...pp.c0);
      uniforms.u_c1.value.set(...pp.c1);
      uniforms.u_c2.value.set(...pp.c2);
      uniforms.u_glow.value.set(...pp.glow);
    };
    window.addEventListener('irinsho:theme', onTheme);

    /* 滚动淡出 */
    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      const fade = Math.max(0, Math.min(1, -rect.top / (Math.max(1, rect.height) * 0.5)));
      uniforms.u_fade.value = fade;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    /* rAF 循环 */
    let raf = 0;
    let visible = true;
    let last = 0;
    const MIN_INTERVAL = 1000 / 62;

    const tick = (now) => {
      if (!visible) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      if (now - last < MIN_INTERVAL) return;
      last = now;
      uniforms.u_time.value = now * 0.001;
      try { renderer.render(scene, camera); } catch (e) { /* 渲染失败静默跳过 */ }
    };

    if (reduced) {
      uniforms.u_time.value = 1.5;
      try { renderer.render(scene, camera); } catch (e) {}
    } else {
      raf = requestAnimationFrame(tick);
    }

    /* IntersectionObserver — 离屏暂停 */
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(tick);
    }, { threshold: 0 });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('irinsho:theme', onTheme);
      window.removeEventListener('scroll', onScroll);
      mat.dispose();
      geo.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className={className}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}
