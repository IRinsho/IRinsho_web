/* =========================================================
 *  笔记卡底图（HoloCard 的「纸面」）
 *  ---------------------------------------------------------
 *  笔记列表的卡是 React Bits 的 HoloCard：整张卡的「印刷面」是一张
 *  图，镭射箔（WebGL 着色器）铺在它上面，文字再叠一层 DOM。
 *
 *  这里出两种图：
 *    · poster-*.svg      —— 顶部渐变色块 + 阶梯切角（旧版卡面，留着备用）
 *    · poster-fill-*.svg —— 满版渐变（笔记没有封面图时当卡面用）
 *
 *  为什么要有 poster-fill：
 *    现在每篇笔记自己的封面图直接当卡面，镭射是画在照片上的；
 *    没有封面的笔记如果拿旧版 poster 当满版图，那个切角会露出来，
 *    看起来像破了一块。所以单独出一张没有切角的满版渐变。
 *
 *  ⚠ 出的是**静态 SVG**（不跑 sharp、不烧图）：
 *    HoloCard 把图当 WebGL 纹理用，SVG 的 width/height 给到 600×808
 *    就够 2x 屏；万一某个浏览器传纹理失败，画布会保持透明、
 *    底下的 <img> 照样把卡显示出来 —— 退化成没有镭射的卡，不会黑块。
 *
 *  用法：node tools/make-holo-posters.mjs
 * ======================================================= */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = join(process.cwd(), 'public', 'assets', 'holo');
const W = 600;              // 输出像素宽（2x 屏够用）
const H = 808;              // 300:404 = 卡片比例，和 CSS 的 aspect-ratio 一致
const VB = { w: 300, h: 404 };

/* 三套配色：紫 / 米白 / 近黑 —— 和原来 .post[data-fam] 的三组一致 */
const FAMILIES = [
  {
    body: '#1b1140',
    stops: [
      [0, '#c3aaff'],
      [0.38, '#8b5cf6'],
      [0.72, '#6d28d9'],
      [1, '#5b21b6']
    ],
    glow: { cx: 0.76, cy: 0, rx: 1.1, ry: 0.8, alpha: 0.5, fade: 0.56 }
  },
  {
    body: '#f2efea',
    stops: [
      [0, '#ffb9a1'],
      [0.34, '#e8798a'],
      [0.68, '#b04a8c'],
      [1, '#7d2f78']
    ],
    glow: { cx: 0.82, cy: 0.04, rx: 1.1, ry: 0.85, alpha: 0.55, fade: 0.54 }
  },
  {
    body: '#101216',
    stops: [
      [0, '#eef4fa'],
      [0.34, '#c2d0de'],
      [0.7, '#93a6bd'],
      [1, '#6b7f97']
    ],
    glow: { cx: 0.8, cy: 0.02, rx: 1.1, ry: 0.85, alpha: 0.75, fade: 0.58 }
  }
];

/* ---------- 几何（单位 = viewBox 300×404） ---------- */
const INSET = 4.5;                        // 色块离卡边
const PW = VB.w - INSET * 2;              // 色块宽 291
const PH = +(VB.h * 0.285).toFixed(2);    // 色块高 115.14（= 28.5%）
const PY0 = INSET;
const PY1 = +(PY0 + PH).toFixed(2);       // 色块底边
const PR = 15.2;                          // 色块圆角
const TAB = 25.8;                         // 舌头露出高度（左下被卡底色盖住的那一块）
const TONGUE_W = +(PW * 0.57).toFixed(2); // 舌头宽（左 57%）
const SR = 11.36;                         // 阶梯切角的两个圆弧半径

/* 印刷区轮廓：圆角矩形，左下角被「舌头」切掉，
   切口是 S 形 —— 上凸（舌头圆角）接一段竖直，再下凹（内圆角）
   转到色块底边。整块用一个 path 画，比「矩形 + 补角块」干净：
   没有拼缝，镭射箔铺上去也不会在切角处露线。 */
function sheetPath() {
  const x0 = INSET;
  const y0 = PY0;
  const x1 = +(INSET + PW).toFixed(2);
  const y1 = PY1;
  const tx = +(INSET + TONGUE_W).toFixed(2); // 切口竖线
  const tt = +(y1 - TAB).toFixed(2);         // 舌头顶边
  return [
    `M${x0} ${+(y0 + PR).toFixed(2)}`,
    `A${PR} ${PR} 0 0 1 ${+(x0 + PR).toFixed(2)} ${y0}`,
    `H${+(x1 - PR).toFixed(2)}`,
    `A${PR} ${PR} 0 0 1 ${x1} ${+(y0 + PR).toFixed(2)}`,
    `V${+(y1 - PR).toFixed(2)}`,
    `A${PR} ${PR} 0 0 1 ${+(x1 - PR).toFixed(2)} ${y1}`,
    `H${+(tx + SR).toFixed(2)}`,
    `A${SR} ${SR} 0 0 1 ${tx} ${+(y1 - SR).toFixed(2)}`,
    `V${+(tt + SR).toFixed(2)}`,
    `A${SR} ${SR} 0 0 0 ${+(tx - SR).toFixed(2)} ${tt}`,
    `H${x0}`,
    'Z'
  ].join(' ');
}

function buildSvg(fam) {
  const f = FAMILIES[fam];
  const cx = VB.w / 2;
  const cy = PY0 + PH / 2;

  /* linear-gradient(158deg) → 用户坐标系里的起止点 */
  const th = (158 * Math.PI) / 180;
  const dx = Math.sin(th);
  const dy = -Math.cos(th);
  const len = Math.abs(PW * dx) + Math.abs(PH * dy);
  const x1 = +(cx - (dx * len) / 2).toFixed(2);
  const y1 = +(cy - (dy * len) / 2).toFixed(2);
  const x2 = +(cx + (dx * len) / 2).toFixed(2);
  const y2 = +(cy + (dy * len) / 2).toFixed(2);

  const g = f.glow;
  const gcx = +(INSET + g.cx * PW).toFixed(2);
  const gcy = +(PY0 + g.cy * PH).toFixed(2);
  const grx = +(g.rx * PW).toFixed(2);
  const gry = +(g.ry * PH).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB.w} ${VB.h}" width="${W}" height="${H}">
<defs>
<linearGradient id="sheet" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
${f.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('\n')}
</linearGradient>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${gcx} ${gcy}) scale(${grx} ${gry})">
<stop offset="0" stop-color="#ffffff" stop-opacity="${g.alpha}"/>
<stop offset="${g.fade}" stop-color="#ffffff" stop-opacity="0"/>
</radialGradient>
<clipPath id="sheetClip"><path d="${sheetPath()}"/></clipPath>
</defs>
<rect width="${VB.w}" height="${VB.h}" fill="${f.body}"/>
<g clip-path="url(#sheetClip)">
<rect x="${INSET}" y="${PY0}" width="${PW}" height="${PH}" fill="url(#sheet)"/>
<rect x="${INSET}" y="${PY0}" width="${PW}" height="${PH}" fill="url(#glow)"/>
</g>
</svg>`;
}

/* 满版渐变：没有封面图的笔记用这张当卡面。
   不留切角、不留边，整块 300×404 都是渐变，CSS 负责把四角裁圆。 */
function buildFillSvg(fam) {
  const f = FAMILIES[fam];
  const cx = VB.w / 2;
  const cy = VB.h / 2;

  /* linear-gradient(158deg) → 用户坐标系里的起止点 */
  const th = (158 * Math.PI) / 180;
  const dx = Math.sin(th);
  const dy = -Math.cos(th);
  const len = Math.abs(VB.w * dx) + Math.abs(VB.h * dy);
  const x1 = +(cx - (dx * len) / 2).toFixed(2);
  const y1 = +(cy - (dy * len) / 2).toFixed(2);
  const x2 = +(cx + (dx * len) / 2).toFixed(2);
  const y2 = +(cy + (dy * len) / 2).toFixed(2);

  const g = f.glow;
  const gcx = +(g.cx * VB.w).toFixed(2);
  const gcy = +(g.cy * VB.h).toFixed(2);
  const grx = +(g.rx * VB.w).toFixed(2);
  const gry = +(g.ry * VB.h).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB.w} ${VB.h}" width="${W}" height="${H}">
<defs>
<linearGradient id="sheet" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
${f.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('\n')}
</linearGradient>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${gcx} ${gcy}) scale(${grx} ${gry})">
<stop offset="0" stop-color="#ffffff" stop-opacity="${g.alpha}"/>
<stop offset="${g.fade}" stop-color="#ffffff" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="${VB.w}" height="${VB.h}" fill="url(#sheet)"/>
<rect width="${VB.w}" height="${VB.h}" fill="url(#glow)"/>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (let fam = 0; fam < FAMILIES.length; fam++) {
    const svg = buildSvg(fam);
    const out = join(OUT_DIR, `poster-${fam}.svg`);
    await writeFile(out, svg, 'utf8');
    console.log(`poster-${fam}.svg  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);

    const fill = buildFillSvg(fam);
    const fillOut = join(OUT_DIR, `poster-fill-${fam}.svg`);
    await writeFile(fillOut, fill, 'utf8');
    console.log(`poster-fill-${fam}.svg  ${(Buffer.byteLength(fill) / 1024).toFixed(1)} KB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
