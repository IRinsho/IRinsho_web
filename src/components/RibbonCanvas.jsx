/**
 * RibbonCanvas.jsx — 暗房柔雾点阵丝绸 (Darkroom Silk & Fiber Mist)
 *
 * 摒弃生硬的粗霓虹线与大方块噪点，采用：
 *   1. 多层 domain-warped 柔雾光带（集中在中右景，左下文字区自然留黑）
 *   2. 极细密的织物纤维纹理（fine silk fibers folding through light）
 *   3. 自适应 Kisara（深藏青+暖玫红）与 SYNAPSE（深空黑+冷电紫/青）
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const PALETTES = {
  kisara: {
    bg:   [0.035, 0.042, 0.082], // #090b15 深藏青暗房底
    c0:   [0.72,  0.19,  0.34],  // 暗玫红主丝光
    c1:   [0.32,  0.48,  0.68],  // 雾蓝冷调副光
    c2:   [0.92,  0.84,  0.86],  // 柔粉白折叠高光
  },
  synapse: {
    bg:   [0.018, 0.012, 0.045], // #05030c 深空紫黑底
    c0:   [0.42,  0.22,  0.82],  // 皇家电紫主光
    c1:   [0.14,  0.58,  0.74],  // 青蓝副光
    c2:   [0.82,  0.78,  0.98],  // 银紫折叠高光
  },
};

const VERT = `void main(){gl_Position=vec4(position,1.0);}`;

const FRAG = /* glsl */`
precision highp float;
uniform float u_time;
uniform vec2  u_res;
uniform vec3  u_bg;
uniform vec3  u_c0;
uniform vec3  u_c1;
uniform vec3  u_c2;
uniform float u_fade;

vec3 permute3(vec3 x){return mod((x*34.0+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(.211324865,.366025403,-.577350269,.024390243);
  vec2 i=floor(v+dot(v,C.yy)),x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
  vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;
  i=mod(i,289.0);
  vec3 p=permute3(permute3(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);
  m=m*m; m=m*m;
  vec3 x=2.*fract(p*C.www)-1.;
  vec3 h=abs(x)-.5;
  vec3 ox=floor(x+.5);
  vec3 a0=x-ox;
  m*=1.79284291-.85373472*(a0*a0+h*h);
  vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.*dot(m,g);
}

void main(){
  vec2 st = gl_FragCoord.xy / max(u_res, vec2(1.0));
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 uv = (st - vec2(0.58, 0.52)) * vec2(aspect, 1.0);

  float t = u_time * 0.14;

  /* 旋转到对角流向（从左下偏中流向右上） */
  float ang = -0.52;
  mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 p = rot * uv;

  /* 双层柔和曲面折叠 */
  float w1 = snoise(vec2(p.x * 1.15 + t * 0.55, p.y * 0.85 - t * 0.3));
  float w2 = snoise(vec2(p.x * 2.10 - t * 0.35 + w1 * 0.55, p.y * 1.50 + t * 0.25));
  float fold = p.y + w1 * 0.24 + w2 * 0.11;

  /* 宽幅柔光丝带包络（不再是细硬线，而是渐变云绸） */
  float envelope1 = exp(-fold * fold * 6.5);
  float fold2 = p.y - 0.14 + w2 * 0.22 - w1 * 0.12;
  float envelope2 = exp(-fold2 * fold2 * 9.0);

  /* 极细微的光纤纹理（高密度正弦+微粒调制，模拟织物光纤） */
  float fiberCoord = (fold * 52.0) + snoise(p * 3.5 + t) * 2.2;
  float fibers = 0.5 + 0.5 * sin(fiberCoord);
  fibers = pow(fibers, 2.6);

  /* 微米级点阵闪烁（沿着纤维分布，不是满屏乱飞的方块） */
  vec2 dotGrid = p * vec2(110.0, 68.0);
  vec2 dotId = floor(dotGrid);
  vec2 dotF = fract(dotGrid) - 0.5;
  float seed = fract(sin(dot(dotId, vec2(127.1, 311.7))) * 43758.5453);
  float pulse = 0.5 + 0.5 * sin(t * 2.5 + seed * 6.283);
  float dotRadius = 0.18 + 0.14 * pulse;
  float microDots = (1.0 - smoothstep(dotRadius * 0.4, dotRadius, length(dotF))) * step(0.32, seed);

  /* 折叠高光脊线（丝绸转折处的柔亮边缘） */
  float ridge = exp(-abs(fold - 0.02) * 14.0) * (0.55 + 0.45 * w2);

  vec3 col = u_bg;
  /* 底层副色雾化铺垫 */
  col += u_c1 * envelope2 * 0.16;
  /* 主色丝绸体积光 */
  col += u_c0 * envelope1 * (0.20 + 0.22 * fibers);
  /* 纤维上的微光点阵 */
  col += mix(u_c0, u_c2, 0.55) * envelope1 * microDots * 0.24;
  /* 丝绸折叠脊线高光 */
  col += u_c2 * ridge * envelope1 * 0.26;

  /* 保护左下角大标题区域的可读性：左下柔和压暗，右上舞台通透 */
  float textSafeMask = smoothstep(0.05, 0.72, st.x * 0.75 + st.y * 0.55);
  col = mix(u_bg, col, 0.32 + 0.68 * textSafeMask);

  /* 四周暗房渐晕 */
  float vig = smoothstep(1.25, 0.25, length((st - 0.5) * vec2(1.15, 1.05)));
  col = mix(u_bg * 0.88, col, vig);

  /* 向下滚动时平滑融入背景 */
  col = mix(col, u_bg, u_fade);

  gl_FragColor = vec4(col, 1.0);
}
`;

export default function RibbonCanvas({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    } catch (e) {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);

    const getPalette = () => {
      const t = document.documentElement.getAttribute('data-theme');
      return PALETTES[t === 'synapse' ? 'synapse' : 'kisara'];
    };

    const p = getPalette();
    const uniforms = {
      u_time: { value: 0 },
      u_res:  { value: new THREE.Vector2(1, 1) },
      u_bg:   { value: new THREE.Vector3(...p.bg) },
      u_c0:   { value: new THREE.Vector3(...p.c0) },
      u_c1:   { value: new THREE.Vector3(...p.c1) },
      u_c2:   { value: new THREE.Vector3(...p.c2) },
      u_fade: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    scene.add(new THREE.Mesh(geo, mat));

    const resize = () => {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(uniforms.u_res.value);
      if (reduced) renderer.render(scene, camera);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onTheme = (e) => {
      const q = e?.detail?.theme === 'synapse' ? 'synapse' : 'kisara';
      const pp = PALETTES[q];
      uniforms.u_bg.value.set(...pp.bg);
      uniforms.u_c0.value.set(...pp.c0);
      uniforms.u_c1.value.set(...pp.c1);
      uniforms.u_c2.value.set(...pp.c2);
      if (reduced) renderer.render(scene, camera);
    };
    window.addEventListener('irinsho:theme', onTheme);

    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      const fade = Math.max(0, Math.min(1, -rect.top / (Math.max(1, rect.height) * 0.65)));
      uniforms.u_fade.value = fade;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0;
    let visible = true;
    let last = 0;
    const MIN_INTERVAL = 1000 / 60;

    const tick = (now) => {
      if (!visible) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      if (now - last < MIN_INTERVAL) return;
      last = now;
      uniforms.u_time.value = now * 0.001;
      try { renderer.render(scene, camera); } catch (e) {}
    };

    if (reduced) {
      uniforms.u_time.value = 2.4;
      try { renderer.render(scene, camera); } catch (e) {}
    } else {
      raf = requestAnimationFrame(tick);
    }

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
