// Draws the dungeon as an ink map on a page of the notebook. Everything is SVG text:
// GitHub shows it in the README as an ordinary image.
import { COLS, ROWS, DEEPEST, canSee } from './engine.js';

const T = 38;
const [LEFT, TOP] = [21, 74];
const [WIDTH, HEIGHT] = [COLS * T + LEFT * 2, ROWS * T + TOP + 78];
const INK = '#1d1719';
const RED = '#b3121d';
const SERIF = "font-family=\"Georgia, 'Times New Roman', serif\"";

/** The same wobble every time for the same place, so the map does not twitch between turns. */
function wobble(...k) {
  let h = 2166136261;
  for (const v of k.join('/')) h = Math.imul(h ^ v.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const f = (n) => Number(n.toFixed(1));

const FIGURES = {
  hero: `<path d="M-9 14c1-14 2-20 9-24c7 4 8 10 9 24z" fill="${RED}"/><path d="M-6-6q6-12 12 0q-2 8-6 8t-6-8" fill="${INK}"/><circle cx="-2" cy="-4" r="1.1" fill="#ffe9b8"/><circle cx="2.4" cy="-4" r="1.1" fill="#ffe9b8"/><path d="M8 1l6 1v4" stroke="${INK}" stroke-width="1.8" fill="none"/><g class="lamp"><circle cx="14" cy="9" r="7" fill="#ffc65c" opacity=".4"/><circle cx="14" cy="9" r="3.2" fill="#ffb02e" stroke="${INK}"/></g>`,
  rat: `<path d="M-13 7q-2-11 9-11q8 0 9 7l7 1l-6 4h-15z" fill="${INK}"/><path d="M-13 6q-6-1-5-8" stroke="${INK}" stroke-width="2" fill="none"/><circle cx="4" cy="1" r="1.5" fill="#f4eddd"/><path d="M-9 1h7M-9 4h8" stroke="#f4eddd" stroke-width="1.3"/>`,
  moth: `<g class="flit"><path d="M0-4c-9-12-16-6-14 1c1 5 8 6 14 5c6 1 13 0 14-5c2-7-5-13-14-1" fill="${INK}"/><circle cx="-8" cy="-3" r="2.2" fill="#e0b65c"/><circle cx="8" cy="-3" r="2.2" fill="#e0b65c"/><path d="M0-6v15M-2-7l-4-6M2-7l4-6" stroke="${INK}" stroke-width="2"/></g>`,
  monk: `<path d="M-10 15c1-16 3-24 10-29c7 5 9 13 10 29z" fill="${INK}"/><path d="M-5-3q5-9 10 0q-1 8-5 8t-5-8" fill="#f4eddd"/><path d="M-3 2h6" stroke="${INK}" stroke-width="1.4"/>`,
  hound: `<path d="M-15 12v-9q0-8 9-8h10l4-7l3 5l6 2l-3 5h-4q-1 4-3 5v7h-3v-6h-11v6z" fill="${INK}"/><circle cx="9" cy="-5" r="1.5" fill="${RED}"/>`,
  clerk: `<path d="M-9 15c0-12 2-18 9-20c7 2 9 8 9 20z" fill="${INK}"/><circle cx="0" cy="-8" r="5" fill="#f4eddd" stroke="${INK}" stroke-width="1.6"/><path d="M-7-12h14M-4-12v-6h8v6" fill="${INK}" stroke="${INK}" stroke-width="2"/><path d="M-3-8h2M1-8h2" stroke="${RED}" stroke-width="1.8"/><path d="M3 3h10v8h-10z" fill="#f4eddd" stroke="${INK}" stroke-width="1.4"/>`,
  warden: `<path d="M-13 17c2-22 5-31 13-34c8 3 11 12 13 34z" fill="${INK}"/><path d="M-15-15h30l-9-3q-1-9-6-10q-5 1-6 10z" fill="${INK}"/><circle cx="-3" cy="-11" r="1.8" fill="#ff3440"/><circle cx="3" cy="-11" r="1.8" fill="#ff3440"/><path d="M15 17v-40q-14-8-24-1q12-1 22 7" stroke="${INK}" stroke-width="2.4" fill="none"/>`,
  apple: `<path d="M0-3c-7-5-12 0-11 6c1 7 6 10 11 7c5 3 10 0 11-7c1-6-4-11-11-6" fill="${RED}" stroke="${INK}" stroke-width="1.4"/><path d="M0-3q0-6 4-9" stroke="${INK}" stroke-width="2" fill="none"/><path d="M-7 1q1-3 3-3" stroke="#ffb7b0" stroke-width="1.8" fill="none"/>`,
  blade: `<path d="M-9 11l15-20l5-3l-1 6l-15 19z" fill="#f4eddd" stroke="${INK}" stroke-width="1.8"/><path d="M-11 4l9 8M-7 9l-5 6" stroke="${INK}" stroke-width="3"/>`,
  coat: `<path d="M-6-11h12l8 9l-5 4l-2-2v13h-14v-13l-2 2l-5-4z" fill="#5c4a40" stroke="${INK}" stroke-width="1.6"/><path d="M0-11v24" stroke="${INK}" stroke-width="1.4"/>`,
  candle: `<path d="M-4-1h8v14h-8z" fill="#f4eddd" stroke="${INK}" stroke-width="1.6"/><path class="lamp" d="M0-14q6 7 0 11q-6-4 0-11" fill="#ffb02e" stroke="${INK}" stroke-width="1.2"/><path d="M-8 13h16" stroke="${INK}" stroke-width="2.4"/>`,
  notebook: `<circle r="17" fill="${RED}" opacity=".22"/><path d="M-10-13h19q2 0 2 2v22q0 2-2 2h-19z" fill="${INK}"/><path d="M-10-13v26" stroke="${RED}" stroke-width="3"/><path d="M-3-5h9M-3-1h9" stroke="#f4eddd" stroke-width="1.6"/>`,
};

export function drawMap(s) {
  const at = (x, y) => [LEFT + x * T, TOP + y * T];
  const seen = (x, y) => s.seen[y]?.[x] === '1';
  const open = (x, y) => (s.map[y]?.[x] ?? '#') !== '#';
  const out = [];

  const bright = [];
  const known = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!seen(x, y) || !open(x, y)) continue;
    const [px, py] = at(x, y);
    (canSee(s, x, y) ? bright : known).push(`M${px} ${py}h${T}v${T}h-${T}z`);
  }
  out.push(`<path d="${known.join('')}" fill="#ece4d1"/><path d="${bright.join('')}" fill="#f8f2e4"/><path d="${bright.join('')}" fill="url(#light)"/>`);

  // Flagstones, wall lines, and the hatching that map-makers use for solid rock.
  const stones = [];
  const walls = [];
  const hatch = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [px, py] = at(x, y);
    if (open(x, y)) {
      if (!seen(x, y)) continue;
      if (wobble(x, y, 's') > 0.45) { const [a, b] = [px + 6 + wobble(x, y, 1) * 18, py + 8 + wobble(x, y, 2) * 20]; stones.push(`M${f(a)} ${f(b)}h${f(5 + wobble(x, y, 3) * 9)}`); }
      for (const [dx, dy, x1, y1, x2, y2] of [[0, -1, 0, 0, T, 0], [0, 1, 0, T, T, T], [-1, 0, 0, 0, 0, T], [1, 0, T, 0, T, T]]) {
        if (open(x + dx, y + dy)) continue;
        const j = (k) => (wobble(x, y, dx, dy, k) - 0.5) * 3.4;
        walls.push(`M${f(px + x1 + j(1))} ${f(py + y1 + j(2))}Q${f(px + (x1 + x2) / 2 + j(3))} ${f(py + (y1 + y2) / 2 + j(4))} ${f(px + x2 + j(5))} ${f(py + y2 + j(6))}`);
      }
    } else if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => open(x + dx, y + dy) && seen(x + dx, y + dy))) {
      for (let i = 0; i < 4; i++) {
        const [cx, cy, a] = [px + 9 + (i % 2) * 20 + wobble(x, y, i, 'a') * 4 - 2, py + 9 + (i >> 1) * 20 + wobble(x, y, i, 'b') * 4 - 2, wobble(x, y, i, 'c') * Math.PI];
        for (let k = -1; k <= 1; k++) {
          const [ox, oy] = [cx - Math.sin(a) * k * 5, cy + Math.cos(a) * k * 5];
          hatch.push(`M${f(ox - Math.cos(a) * 7)} ${f(oy - Math.sin(a) * 7)}L${f(ox + Math.cos(a) * 7)} ${f(oy + Math.sin(a) * 7)}`);
        }
      }
    }
  }
  out.push(`<path d="${hatch.join('')}" stroke="${INK}" stroke-width="1.3" opacity=".62"/><path d="${stones.join('')}" stroke="#c4b591" stroke-width="1.4"/><path d="${walls.join('')}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`);

  s.map.forEach((row, y) => {
    const x = row.indexOf('>');
    if (x < 0 || !seen(x, y)) return;
    const [px, py] = at(x, y);
    out.push(`<g transform="translate(${px} ${py})"><path d="M4 5h30v28h-30z" fill="${INK}"/>${[0, 1, 2, 3].map((i) => `<path d="M${6 + i * 3} ${8 + i * 6.4}h${26 - i * 6}v4h-${26 - i * 6}z" fill="#e8e0cf" opacity="${1 - i * 0.22}"/>`).join('')}</g>`);
  });
  const put = (kind, x, y, flip = false) => { const [px, py] = at(x, y); out.push(`<g transform="translate(${px + T / 2} ${py + T / 2})${flip ? ' scale(-1 1)' : ''}">${FIGURES[kind]}</g>`); };
  for (const t of s.things) if (seen(t.x, t.y)) put(t.kind, t.x, t.y);
  for (const b of s.beasts) if (canSee(s, b.x, b.y)) put(b.kind, b.x, b.y, b.x > s.hero.x);
  put('hero', s.hero.x, s.hero.y, s.hero.facing === 'west');

  const h = s.hero;
  const [hx, hy] = at(h.x + 0.5, h.y + 0.5);
  const foot = HEIGHT - 44;
  const share = h.hp / h.max;
  const ending = s.over && `<rect x="${LEFT}" y="${TOP + 170}" width="${COLS * T}" height="128" fill="${INK}" opacity=".94"/><text x="${WIDTH / 2}" y="${TOP + 226}" text-anchor="middle" font-size="38" fill="${s.over === 'won' ? '#e0b65c' : '#ff5a62'}">${s.over === 'won' ? 'The notebook has been found' : 'The lamp has gone out'}</text><text x="${WIDTH / 2}" y="${TOP + 266}" text-anchor="middle" font-size="19" font-style="italic" fill="#e8e0cf">Run ${s.run} ended on floor ${s.depth}, after ${s.turn} moves</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="${describe(s)}">
<style>.lamp{animation:flicker 1.9s ease-in-out infinite alternate}.flit{animation:flit 1.3s ease-in-out infinite alternate}@keyframes flicker{to{opacity:.62}}@keyframes flit{to{transform:translateY(-4px)}}@media(prefers-reduced-motion:reduce){.lamp,.flit{animation:none}}</style>
<defs><radialGradient id="light" gradientUnits="userSpaceOnUse" cx="${hx}" cy="${hy}" r="${T * 4.4}"><stop offset="0" stop-color="#ffc861" stop-opacity=".62"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs>
<rect width="${WIDTH}" height="${HEIGHT}" rx="8" fill="#141116"/><rect x="9" y="9" width="${WIDTH - 18}" height="${HEIGHT - 18}" rx="3" fill="#ddd2b9"/>
<path d="${Array.from({ length: Math.floor((HEIGHT - 60) / T) }, (_, i) => `M9 ${TOP + (i - 1) * T}h${WIDTH - 18}`).join('')}" stroke="#c9bb9b"/><path d="M${LEFT + 34} 9v${HEIGHT - 18}" stroke="${RED}" opacity=".3"/>
${out.join('\n')}
${ending || ''}
<g ${SERIF} fill="${INK}"><text x="${LEFT + 48}" y="46" font-size="27">Floor ${s.depth} of ${DEEPEST}</text><text x="${WIDTH - 34}" y="46" font-size="19" font-style="italic" text-anchor="end">Run ${s.run}, move ${s.turn}</text>
<text x="${LEFT + 48}" y="${foot + 7}" font-size="19">Health</text><rect x="${LEFT + 118}" y="${foot - 9}" width="190" height="18" fill="#f8f2e4" stroke="${INK}" stroke-width="2"/><rect x="${LEFT + 120}" y="${foot - 7}" width="${f(186 * share)}" height="14" fill="${RED}"/><text x="${LEFT + 320}" y="${foot + 7}" font-size="19">${h.hp} of ${h.max}</text>
<g transform="translate(${LEFT + 442} ${foot})">${FIGURES.apple}</g><text x="${LEFT + 464}" y="${foot + 7}" font-size="19">${h.apples}</text><g transform="translate(${LEFT + 524} ${foot}) scale(.86)">${FIGURES.blade}</g><text x="${LEFT + 544}" y="${foot + 7}" font-size="19">${h.power}</text><g transform="translate(${LEFT + 604} ${foot}) scale(.86)">${FIGURES.coat}</g><text x="${LEFT + 626}" y="${foot + 7}" font-size="19">${h.guard}</text><text x="${WIDTH - 34}" y="${foot + 7}" font-size="19" text-anchor="end">Level ${h.level}</text></g>
</svg>
`;
}

/** What the picture shows, for people who cannot see it. */
export function describe(s) {
  const h = s.hero;
  const where = (x, y) => [y < h.y ? 'north' : y > h.y ? 'south' : '', x > h.x ? 'east' : x < h.x ? 'west' : ''].filter(Boolean).join('-');
  const names = { rat: 'a bone rat', moth: 'a lamp moth', monk: 'a silent monk', hound: 'a pale hound', clerk: 'a clerk of the dead', warden: 'the Warden', apple: 'an apple', blade: 'a blade', coat: 'a coat', candle: 'a candle', notebook: 'the notebook' };
  const list = [...s.beasts.filter((b) => canSee(s, b.x, b.y)), ...s.things.filter((t) => canSee(s, t.x, t.y))].map((t) => `${names[t.kind]} to the ${where(t.x, t.y)}`);
  s.map.forEach((row, y) => { const x = row.indexOf('>'); if (x >= 0 && canSee(s, x, y)) list.push(`stairs down to the ${where(x, y)}`); });
  return `Dungeon map. Floor ${s.depth} of ${DEEPEST}. The hero has ${h.hp} of ${h.max} health and ${h.apples} apples. ${list.length ? `In sight: ${list.join(', ')}.` : 'Nothing else is in sight.'}`;
}

/* ---------- buttons ---------- */

const ARROW = 'M0-17l15 17h-8v16h-14v-16h-8z';
const button = (inner, { w = 92, off = false, red = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 76" width="${w}" height="76"><rect x="2" y="2" width="${w - 4}" height="72" rx="7" fill="${off ? '#2a262c' : red ? RED : '#141116'}" stroke="${off ? '#3a353d' : '#b98a3a'}" stroke-width="3"/>${inner}</svg>\n`;
const label = (text, w) => `<text x="${w / 2}" y="46" text-anchor="middle" font-size="23" ${SERIF} fill="#f1e8d5">${text}</text>`;
const arrow = (turn) => button(`<g transform="translate(46 38) rotate(${turn})"><path d="${ARROW}" fill="#f1e8d5"/></g>`);

export const BUTTONS = {
  north: arrow(0), east: arrow(90), south: arrow(180), west: arrow(270),
  wall: button('<g stroke="#4b454f" stroke-width="3"><path d="M26 24l12 12M54 24l12 12M26 46l12 12M54 46l12 12"/></g>', { off: true }),
  bite: button(label('Eat an apple', 184), { w: 184 }),
  wait: button(label('Wait', 100), { w: 100 }),
  again: button(label('Begin again', 200), { w: 200, red: true }),
};
