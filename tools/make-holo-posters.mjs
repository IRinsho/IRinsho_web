/* Generate the three full-size fallback covers used by the note carousel.
 * Run from the project root: node tools/make-holo-posters.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = join(process.cwd(), 'public', 'assets', 'holo');
const W = 600;
const H = 808;
const VB = { w: 300, h: 404 };
const FAMILIES = [
  {
    stops: [[0, '#c3aaff'], [.38, '#8b5cf6'], [.72, '#6d28d9'], [1, '#5b21b6']],
    glow: { cx: .76, cy: 0, rx: 1.1, ry: .8, alpha: .5, fade: .56 }
  },
  {
    stops: [[0, '#ffb9a1'], [.34, '#e8798a'], [.68, '#b04a8c'], [1, '#7d2f78']],
    glow: { cx: .82, cy: .04, rx: 1.1, ry: .85, alpha: .55, fade: .54 }
  },
  {
    stops: [[0, '#eef4fa'], [.34, '#c2d0de'], [.7, '#93a6bd'], [1, '#6b7f97']],
    glow: { cx: .8, cy: .02, rx: 1.1, ry: .85, alpha: .75, fade: .58 }
  }
];

function buildFillSvg(family) {
  const { stops, glow: g } = family;
  const angle = 158 * Math.PI / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const length = Math.abs(VB.w * dx) + Math.abs(VB.h * dy);
  const round = value => +value.toFixed(2);
  const x1 = round(VB.w / 2 - dx * length / 2);
  const y1 = round(VB.h / 2 - dy * length / 2);
  const x2 = round(VB.w / 2 + dx * length / 2);
  const y2 = round(VB.h / 2 + dy * length / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB.w} ${VB.h}" width="${W}" height="${H}">
<defs>
<linearGradient id="sheet" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
${stops.map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`).join('\n')}
</linearGradient>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${round(g.cx * VB.w)} ${round(g.cy * VB.h)}) scale(${round(g.rx * VB.w)} ${round(g.ry * VB.h)})">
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
  for (const [index, family] of FAMILIES.entries()) {
    const svg = buildFillSvg(family);
    const filename = `poster-fill-${index}.svg`;
    await writeFile(join(OUT_DIR, filename), svg, 'utf8');
    console.log(`${filename}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
