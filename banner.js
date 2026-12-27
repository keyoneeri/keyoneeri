// Writes a name in blackletter, stroke by stroke, and saves it as banner.svg.
//   node banner.js "keyone"
// Letters are pen paths, not a font: a broad nib held at 45 degrees is dragged along each one.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Units are nib widths. y = 0 is the baseline, y = -5 the top of a small letter.
// Each letter is a list of strokes, each stroke a list of points; w is how far to move on.
const minim = (x) => [[x - 0.42, -4.9], [x, -4.42], [x, -0.62], [x + 0.46, -0.1]];
const tall = (x) => [[x - 0.5, -7.75], [x, -7.2], [x, -0.62], [x + 0.46, -0.1]];
const shoulder = (x) => [[x - 1.42, -4.02], [x - 0.62, -4.96], [x, -4.36], [x, -0.62], [x + 0.46, -0.1]];
const LETTERS = {
  a: { w: 2.62, s: [[[0.2, -4.3], [0.86, -4.95], [1.55, -4.36], [1.55, -0.62], [2, -0.1]], [[1.5, -2.95], [0.66, -2.75], [0, -2.1], [0, -0.72], [0.6, -0.08], [1.5, -0.86]]] },
  b: { w: 2.6, s: [[[-0.5, -7.75], [0, -7.2], [0, -0.72], [0.72, -0.05], [1.58, -0.86], [1.58, -4.2], [0.86, -4.9], [0.1, -4.1]]] },
  c: { w: 2.2, s: [[[1.5, -4.3], [0.86, -4.95], [0, -4.2], [0, -0.78], [0.7, -0.05], [1.5, -0.74]]] },
  d: { w: 2.6, s: [[[0.98, -4.95], [0, -4.2], [0, -0.78], [0.72, -0.05], [1.6, -0.82], [1.6, -4.5], [-0.05, -7.1]]] },
  e: { w: 2.3, s: [[[0.92, -4.95], [0, -4.2], [0, -0.78], [0.72, -0.05], [1.56, -0.78]], [[0.92, -4.95], [1.56, -4.36], [1.56, -3.42], [0.14, -2.42]]] },
  f: { w: 1.9, s: [[[1.35, -7.3], [0.72, -7.75], [0, -7.0], [0, 0.4]], [[-0.55, -4.6], [1.2, -4.75]]] },
  g: { w: 2.6, s: [[[0.92, -4.95], [0, -4.2], [0, -1.2], [0.7, -0.5], [1.55, -1.25]], [[0.92, -4.95], [1.6, -4.36], [1.6, 0.9], [0.8, 1.9], [-0.25, 1.35]]] },
  h: { w: 2.72, s: [tall(0), shoulder(1.62)] },
  i: { w: 1.32, s: [minim(0), [[0, -6.5], [0.42, -6.05]]] },
  j: { w: 1.32, s: [[[-0.42, -4.9], [0, -4.42], [0, 0.9], [-0.75, 1.75]], [[0, -6.5], [0.42, -6.05]]] },
  k: { w: 2.66, s: [tall(0), [[0.1, -2.75], [0.24, -4.2], [0.92, -4.92], [1.62, -4.3], [1.5, -3.5], [0.3, -2.66], [1.52, -1.98], [1.6, -0.62], [2.06, -0.1]]] },
  l: { w: 1.32, s: [tall(0)] },
  m: { w: 4.32, s: [minim(0), shoulder(1.62), shoulder(3.24)] },
  n: { w: 2.72, s: [minim(0), shoulder(1.62)] },
  o: { w: 2.52, s: [[[0.92, -4.95], [0, -4.2], [0, -0.78], [0.74, -0.05]], [[0.92, -4.95], [1.66, -4.24], [1.66, -0.8], [0.74, -0.05]]] },
  p: { w: 2.6, s: [[[-0.42, -4.9], [0, -4.42], [0, 1.9]], [[0.1, -4.1], [0.86, -4.92], [1.6, -4.2], [1.6, -0.82], [0.76, -0.08], [0.06, -0.7]]] },
  q: { w: 2.6, s: [[[0.92, -4.95], [0, -4.2], [0, -0.8], [0.7, -0.08], [1.55, -0.86]], [[0.92, -4.95], [1.6, -4.36], [1.6, 1.9]]] },
  r: { w: 2.0, s: [minim(0), [[0.14, -4.0], [0.92, -4.95], [1.42, -4.4]]] },
  s: { w: 2.2, s: [[[1.5, -4.36], [0.86, -4.95], [0.05, -4.25], [0.1, -3.2], [1.5, -1.95], [1.52, -0.82], [0.74, -0.05], [-0.12, -0.7]]] },
  t: { w: 1.7, s: [[[0.4, -6.0], [0, -5.2], [0, -0.72], [0.62, -0.05], [1.2, -0.6]], [[-0.5, -4.6], [1.1, -4.75]]] },
  u: { w: 2.72, s: [[[-0.42, -4.9], [0, -4.42], [0, -0.72], [0.66, -0.05], [1.56, -0.9]], minim(1.62)] },
  v: { w: 2.5, s: [[[-0.42, -4.9], [0, -4.42], [0, -0.9], [0.8, -0.05]], [[0.9, -4.95], [1.62, -4.24], [1.62, -0.96], [0.8, -0.05]]] },
  w: { w: 4.1, s: [[[-0.42, -4.9], [0, -4.42], [0, -0.9], [0.8, -0.05]], [[1.2, -4.9], [1.62, -4.42], [1.62, -0.96], [0.8, -0.05]], [[2.5, -4.95], [3.24, -4.24], [3.24, -0.96], [2.42, -0.05], [1.62, -0.8]]] },
  x: { w: 2.3, s: [[[-0.3, -4.9], [0.3, -4.3], [1.2, -0.7], [1.76, -0.1]], [[1.6, -4.9], [0.1, -0.1]]] },
  y: { w: 2.66, s: [[[-0.42, -4.9], [0, -4.42], [0, -0.96], [0.66, -0.28], [1.5, -1.0]], [[1.16, -4.95], [1.62, -4.42], [1.62, -0.3], [0.9, 1.3], [-0.5, 2.2]]] },
  z: { w: 2.2, s: [[[-0.1, -4.75], [1.5, -4.75], [0, -0.3], [1.6, -0.3]]] },
  ' ': { w: 1.9, s: [] },
};

const f = (n) => Number(n.toFixed(1));

/** Drags the nib along one stroke and returns the shape it leaves. */
function ink(points, nib) {
  const [nx, ny] = [nib * 0.5 * Math.SQRT1_2, -nib * 0.5 * Math.SQRT1_2];
  return points.slice(1).map(([bx, by], i) => {
    const [ax, ay] = points[i];
    return `M${f(ax - nx)} ${f(ay - ny)}L${f(ax + nx)} ${f(ay + ny)}L${f(bx + nx)} ${f(by + ny)}L${f(bx - nx)} ${f(by - ny)}z`;
  }).join('');
}

const lengthOf = (pts) => pts.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - pts[i][0], y - pts[i][1]), 0);

export function letter(name, { x, y, nib, start = 0.5, speed = 520 }) {
  const parts = [];
  let pen = x;
  let clock = start;
  let id = 0;
  for (const ch of name.toLowerCase()) {
    const glyph = LETTERS[ch];
    if (!glyph) continue;
    for (const stroke of glyph.s) {
      const pts = stroke.map(([a, b]) => [pen + a * nib, y + b * nib]);
      const len = lengthOf(pts) + nib;
      const time = len / speed;
      const d = `M${pts.map(([a, b]) => `${f(a)} ${f(b)}`).join('L')}`;
      // The ink is always there; a mask uncovers it at the speed of a hand.
      parts.push(`<mask id="m${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="420"><path class="w" d="${d}" stroke-dasharray="${f(len)} ${f(len + 99)}" style="--l:${f(len)};animation-duration:${time.toFixed(2)}s;animation-delay:${clock.toFixed(2)}s" stroke-width="${f(nib * 1.5)}"/></mask><path mask="url(#m${id})" d="${ink(pts, nib)}"/>`);
      id++;
      clock += time + 0.05;
    }
    pen += glyph.w * nib;
    clock += 0.04;
  }
  return { svg: parts.join('\n'), width: pen - x, done: clock };
}

const FEATHER = 'M0 0C7-13 8-33 1-52C-8-36-9-14 0 0M0 6L1-46';

export function banner(name) {
  const nib = Math.min(31, 660 / [...name.toLowerCase()].reduce((s, c) => s + (LETTERS[c]?.w || 0), 0));
  const word = letter(name, { x: 104, y: 288, nib });
  const end = 104 + word.width;
  const feathers = [[250, 11, 0], [470, 14, -5], [690, 12, -9], [880, 16, -3], [1190, 13, -7]].map(([x, t, d], i) => `<g class="fall" style="animation-duration:${t}s;animation-delay:${d}s"><path transform="translate(${x} ${60 + i * 58}) rotate(${40 + i * 47}) scale(${0.55 + (i % 3) * 0.16})" d="${FEATHER}" fill="#2b2630" stroke="#3d3744" stroke-width="1.4"/></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 420" role="img" aria-label="${name.replace(/[^\w ]/g, '')}, written in gothic letters on a black notebook. A tall figure with a lantern stands in front of the moon.">
<style>
.w{fill:none;stroke:#fff;stroke-linecap:square;stroke-dashoffset:var(--l);animation:write linear forwards}
.scratch{stroke-dasharray:900;stroke-dashoffset:900;animation:write .7s ${(word.done + 0.15).toFixed(2)}s ease-out forwards}
.fall{animation:fall linear infinite}
.eyes{animation:blink 7s infinite}
.lamp{animation:lamp 2.2s ease-in-out infinite alternate}
@keyframes write{to{stroke-dashoffset:0}}
@keyframes fall{0%{transform:translateY(-190px) rotate(-3deg);opacity:0}15%{opacity:1}50%{transform:translateY(40px) rotate(4deg)}85%{opacity:1}100%{transform:translateY(300px) rotate(-3deg);opacity:0}}
@keyframes blink{0%,46%,50%,94%,98%,100%{opacity:1}48%,96%{opacity:0}}
@keyframes lamp{to{opacity:.6}}
@media(prefers-reduced-motion:reduce){.w,.scratch{animation:none;stroke-dashoffset:0}.fall,.eyes,.lamp{animation:none}}
</style>
<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#d9cfb8" stop-opacity=".34"/><stop offset="1" stop-color="#d9cfb8" stop-opacity="0"/></radialGradient>
<radialGradient id="flame"><stop offset="0" stop-color="#ffc65c" stop-opacity=".9"/><stop offset=".3" stop-color="#ffb02e" stop-opacity=".35"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient>
<clipPath id="page"><rect x="14" y="14" width="1252" height="392" rx="6"/></clipPath>
</defs>
<rect width="1280" height="420" rx="12" fill="#050406"/><rect x="14" y="14" width="1252" height="392" rx="6" fill="#0f0d11"/>
<g clip-path="url(#page)">
<path d="${Array.from({ length: 9 }, (_, i) => `M14 ${66 + i * 41}h1252`).join('')}" stroke="#221e27" stroke-width="1.5"/><path d="M66 14v392" stroke="#5a121a" stroke-width="2"/>
<circle cx="1040" cy="196" r="330" fill="url(#glow)"/><circle cx="1040" cy="196" r="138" fill="#e4dcc8"/>
<g fill="#cdc2aa"><circle cx="988" cy="140" r="26"/><circle cx="1096" cy="152" r="16"/><circle cx="966" cy="222" r="15"/><circle cx="1112" cy="236" r="30"/><circle cx="1040" cy="92" r="11"/><circle cx="1020" cy="286" r="19"/></g>
<path d="M700 406q120-46 250-40t330 6v34z" fill="#08070a"/>
<path d="M752 398V356M752 364l-12-12M752 372l12-15M1208 392V320M1208 344l-20-20M1208 336l16-20M1188 324l-3-15M1208 326l-7-20" stroke="#08070a" stroke-width="5" stroke-linecap="round" fill="none"/>
<g fill="#08070a"><path d="M998 378C1003 268 1008 210 1022 158h38C1074 208 1080 268 1086 378z"/><ellipse cx="1041" cy="138" rx="17" ry="24"/><path d="M984 128q57-12 114 0q-57 13-114 0"/><path d="M1019 126q8-46 26-52q15 20 18 52z"/><path d="M1060 178q26 30 26 66" stroke="#08070a" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M1022 176q-28 20-34 54" stroke="#08070a" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M980 380L990 84" stroke="#08070a" stroke-width="6"/><path d="M989 88q-60-32-118 18q66-28 118 2z"/></g>
<g class="lamp"><circle cx="1086" cy="262" r="62" fill="url(#flame)"/></g><path d="M1078 252h16v22h-16zM1086 244v8" fill="#ffc65c" stroke="#08070a" stroke-width="3"/>
<g class="eyes" fill="#e0202d"><circle cx="1034" cy="138" r="2.8"/><circle cx="1048" cy="138" r="2.8"/></g>
${feathers}
</g>
<g fill="#ece4d2">${word.svg}</g>
<path class="scratch" d="M92 334q${f(word.width * 0.35)}-15 ${f(word.width * 0.62)}-5t${f(end - 104 - word.width * 0.5)}-12" stroke="#b3121d" stroke-width="7" stroke-linecap="round" fill="none"/>
<rect x="24" y="24" width="1232" height="372" rx="3" fill="none" stroke="#3a3040" stroke-width="1.5"/>
</svg>
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const name = (process.argv[2] || 'keyone').slice(0, 18);
  writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'banner.svg'), banner(name));
  console.log(`banner.svg now says "${name}".`);
}
