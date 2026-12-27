// The rules of the descent. Pure functions: a state and a move go in, a new state comes out.
// Every visitor to the profile controls the same hero.

export const COLS = 21;
export const ROWS = 13;
export const DEEPEST = 4;
const SIGHT = 4.6;
const STRIDE = 7;   // one click walks this far, unless something interesting happens first

export const MOVES = {
  north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
  bite: null, wait: null,
};

const BEASTS = {
  rat: { name: 'a bone rat', hp: 4, hit: 2, xp: 2, from: 1 },
  moth: { name: 'a lamp moth', hp: 2, hit: 3, xp: 3, from: 1 },
  monk: { name: 'a silent monk', hp: 8, hit: 3, xp: 6, from: 2 },
  hound: { name: 'a pale hound', hp: 7, hit: 4, xp: 7, from: 2 },
  clerk: { name: 'a clerk of the dead', hp: 12, hit: 5, xp: 11, from: 3 },
  warden: { name: 'the Warden', hp: 22, hit: 6, xp: 40, from: 99 },
};
export const beast = (kind) => BEASTS[kind];

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.state = () => a >>> 0;
  return next;
}

/* ---------- digging a floor ---------- */

/** Every cell that can be reached from `start` without crossing `end`. */
function walkOut(map, start, end) {
  const found = [start];
  const seen = new Set([String(start), String(end)]);
  for (const [x, y] of found) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const at = [x + dx, y + dy];
      if (map[at[1]]?.[at[0]] !== '.' || seen.has(String(at))) continue;
      seen.add(String(at));
      found.push(at);
    }
  }
  return found;
}

/** Rooms joined by corridors. Always connected, because each room is dug through to the last. */
export function digFloor(depth, seed) {
  const r = rng(seed);
  const map = Array.from({ length: ROWS }, () => Array(COLS).fill('#'));
  const rooms = [];
  for (let tries = 0; tries < 80 && rooms.length < 6; tries++) {
    const [w, h] = [r.int(3, 6), r.int(2, 4)];
    const room = { x: r.int(1, COLS - w - 1), y: r.int(1, ROWS - h - 1), w, h };
    if (rooms.some((o) => room.x < o.x + o.w + 1 && room.x + w + 1 > o.x && room.y < o.y + o.h + 1 && room.y + h + 1 > o.y)) continue;
    rooms.push(room);
  }
  if (rooms.length < 4) return digFloor(depth, seed + 1);
  const middle = (q) => [q.x + Math.floor(q.w / 2), q.y + Math.floor(q.h / 2)];
  for (const q of rooms) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) map[y][x] = '.';
  for (let i = 1; i < rooms.length; i++) {
    let [x, y] = middle(rooms[i - 1]);
    const [tx, ty] = middle(rooms[i]);
    const sidewaysFirst = r() < 0.5;
    const across = () => { while (x !== tx) { x += Math.sign(tx - x); map[y][x] = '.'; } };
    const along = () => { while (y !== ty) { y += Math.sign(ty - y); map[y][x] = '.'; } };
    if (sidewaysFirst) { across(); along(); } else { along(); across(); }
  }
  const start = middle(rooms[0]);
  const end = middle(rooms.at(-1));
  // Nothing is ever put behind the stairs, where taking it would mean leaving first.
  const near = new Set(walkOut(map, start, end).map(String));
  const taken = new Set([String(start), String(end)]);
  if (near.size < 26) return digFloor(depth, seed + 1);
  const free = () => {
    for (;;) {
      const q = r.pick(rooms.slice(1));
      const at = [r.int(q.x, q.x + q.w - 1), r.int(q.y, q.y + q.h - 1)];
      if (near.has(String(at)) && !taken.has(String(at))) { taken.add(String(at)); return at; }
    }
  };
  const things = [];
  const beasts = [];
  if (depth < DEEPEST) map[end[1]][end[0]] = '>';
  else {
    things.push({ kind: 'notebook', x: end[0], y: end[1] });
    const guard = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [end[0] + dx, end[1] + dy]).find(([x, y]) => map[y]?.[x] === '.' && !taken.has(String([x, y])));
    if (guard) { taken.add(String(guard)); beasts.push({ kind: 'warden', x: guard[0], y: guard[1], hp: BEASTS.warden.hp }); }
  }
  for (let i = 0; i < 2; i++) { const [x, y] = free(); things.push({ kind: 'apple', x, y }); }
  { const [x, y] = free(); things.push({ kind: depth % 2 ? 'blade' : 'coat', x, y }); }
  { const [x, y] = free(); things.push({ kind: 'candle', x, y }); }
  const kinds = Object.keys(BEASTS).filter((k) => BEASTS[k].from <= depth);
  for (let i = 0; i < 2 + depth; i++) { const [x, y] = free(); const kind = r.pick(kinds); beasts.push({ kind, x, y, hp: BEASTS[kind].hp }); }
  return { map: map.map((row) => row.join('')), start, things, beasts };
}

/* ---------- a run ---------- */

export function newRun(seed, { run = 1, scores = {}, history = [] } = {}) {
  const r = rng(seed);
  const floor = digFloor(1, r.int(1, 2 ** 31));
  const state = {
    version: 1, seed: r.state(), run, turn: 0, depth: 1, over: null,
    hero: { x: floor.start[0], y: floor.start[1], hp: 14, max: 14, power: 2, guard: 0, level: 1, xp: 0, apples: 1, facing: 'east' },
    map: floor.map, seen: Array(ROWS).fill('0'.repeat(COLS)), things: floor.things, beasts: floor.beasts,
    log: [], scores, history,
  };
  look(state);
  return state;
}

const cell = (s, x, y) => s.map[y]?.[x] ?? '#';

/** Straight line of sight, stopped by walls. */
export function canSee(s, x, y) {
  const [dx, dy] = [x - s.hero.x, y - s.hero.y];
  if (Math.hypot(dx, dy) > SIGHT) return false;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 1; i < n; i++) if (cell(s, Math.round(s.hero.x + (dx * i) / n), Math.round(s.hero.y + (dy * i) / n)) === '#') return false;
  return true;
}

function look(s) {
  s.seen = s.seen.map((row, y) => [...row].map((c, x) => (c === '1' || canSee(s, x, y) ? '1' : '0')).join(''));
}

/** Things worth stopping for that the hero can see from here. */
function landmarks(s) {
  const list = s.things.map((t) => [t.x, t.y]);
  s.map.forEach((row, y) => { const x = row.indexOf('>'); if (x >= 0) list.push([x, y]); });
  return list.filter(([x, y]) => canSee(s, x, y));
}

/** Walks on until there is something to decide: a foe, a find, a wall, a turning, or something level with the hero. */
function walk(s, dx, dy) {
  const h = s.hero;
  // How far it is to the wall on either hand. When that grows, there is a way through.
  const room = () => [[dy, dx], [-dy, -dx]].map(([a, b]) => { let n = 0; while (n < 5 && cell(s, h.x + a * (n + 1), h.y + b * (n + 1)) !== '#') n++; return n; });
  const foes = () => s.beasts.filter((b) => canSee(s, b.x, b.y)).length;
  const before = foes();
  let around = room();
  for (let i = 0; i < STRIDE; i++) {
    h.x += dx;
    h.y += dy;
    look(s);
    if (s.things.some((t) => t.x === h.x && t.y === h.y) || cell(s, h.x, h.y) === '>') return;
    if (before || foes() || cell(s, h.x + dx, h.y + dy) === '#') return;
    if (landmarks(s).some(([x, y]) => (dx ? x === h.x : y === h.y))) return;
    const now = room();
    if (now[0] > around[0] || now[1] > around[1]) return;
    around = now;
  }
}

function descend(s, r) {
  s.depth++;
  const floor = digFloor(s.depth, r.int(1, 2 ** 31));
  Object.assign(s, { map: floor.map, things: floor.things, beasts: floor.beasts, seen: Array(ROWS).fill('0'.repeat(COLS)) });
  [s.hero.x, s.hero.y] = floor.start;
  look(s);
}

function gain(s, xp, says) {
  s.hero.xp += xp;
  while (s.hero.xp >= s.hero.level * 12) {
    s.hero.xp -= s.hero.level * 12;
    s.hero.level++;
    s.hero.max += 3;
    s.hero.hp = Math.min(s.hero.max, s.hero.hp + 5);
    s.hero.power++;
    says.push(`The hero is now level ${s.hero.level}.`);
  }
}

const FOUND = {
  apple: (h) => { h.apples++; return 'picked up a red apple'; },
  blade: (h) => { h.power += 1; return 'found a better blade'; },
  coat: (h) => { h.guard += 1; return 'found a heavier coat'; },
  candle: (h) => { h.hp = Math.min(h.max, h.hp + 4); return 'rested by a candle'; },
};

/** Plays one move. Returns { state, line, ok }; an impossible move changes nothing and costs nothing. */
export function play(before, move, who) {
  if (!Object.hasOwn(MOVES, move)) return { state: before, ok: false, line: 'That is not a move.' };
  const s = structuredClone(before);
  if (s.over) return { state: s, ok: false, line: 'This run is over.' };
  const r = rng(s.seed);
  const h = s.hero;
  const says = [];
  const score = (s.scores[who] ??= { moves: 0, kills: 0, floors: 0, books: 0 });

  if (move === 'bite') {
    if (!h.apples) return { state: before, ok: false, line: 'There are no apples left.' };
    if (h.hp === h.max) return { state: before, ok: false, line: 'The hero is not hungry.' };
    h.apples--;
    const healed = Math.min(h.max - h.hp, 8);
    h.hp += healed;
    says.push(`ate an apple and healed ${healed}`);
  } else if (move === 'wait') says.push('stood still and listened');
  else {
    const [dx, dy] = MOVES[move];
    const [x, y] = [h.x + dx, h.y + dy];
    if (dx) h.facing = move;
    const foe = s.beasts.find((b) => b.x === x && b.y === y);
    if (foe) {
      const hit = h.power + r.int(0, 2);
      foe.hp -= hit;
      if (foe.hp <= 0) {
        s.beasts = s.beasts.filter((b) => b !== foe);
        score.kills++;
        says.push(`defeated ${BEASTS[foe.kind].name}`);
        gain(s, BEASTS[foe.kind].xp, says);
      } else says.push(`hit ${BEASTS[foe.kind].name} for ${hit}`);
    } else if (cell(s, x, y) === '#') return { state: before, ok: false, line: 'There is a wall there.' };
    else {
      walk(s, dx, dy);
      const thing = s.things.find((t) => t.x === h.x && t.y === h.y);
      if (thing?.kind === 'notebook') {
        s.over = 'won';
        score.books++;
        says.push('picked up the black notebook');
      } else if (thing) {
        s.things = s.things.filter((t) => t !== thing);
        says.push(FOUND[thing.kind](h));
      } else if (cell(s, h.x, h.y) === '>') {
        descend(s, r);
        score.floors++;
        says.push(`went down to floor ${s.depth}`);
      } else says.push(`walked ${move}`);
    }
  }

  // Everything that has noticed the hero takes its turn.
  const arrived = says.some((t) => t.startsWith('went down'));
  if (!s.over && !arrived) {
    for (const b of s.beasts) {
      const [dx, dy] = [h.x - b.x, h.y - b.y];
      if (Math.abs(dx) + Math.abs(dy) === 1) {
        const hurt = Math.max(1, BEASTS[b.kind].hit + r.int(-1, 1) - h.guard);
        h.hp -= hurt;
        says.push(`${BEASTS[b.kind].name} hit back for ${hurt}`);
        if (h.hp <= 0) { h.hp = 0; s.over = 'lost'; s.killer = b.kind; break; }
      } else if (canSee(s, b.x, b.y) && b.kind !== 'warden' && r() < 0.75) {
        const steps = (Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]]).filter(([a, c]) => a || c);
        for (const [a, c] of steps) {
          const [x, y] = [b.x + a, b.y + c];
          if (cell(s, x, y) === '#' || (x === h.x && y === h.y) || s.beasts.some((o) => o !== b && o.x === x && o.y === y)) continue;
          [b.x, b.y] = [x, y];
          break;
        }
      }
    }
  }

  look(s);
  s.turn++;
  score.moves++;
  s.seed = r.state();
  const line = says.map((t, i) => (i && /^[a-z]/.test(t) ? `and ${t}` : t)).join(', ').replace(/, (The hero)/g, '. $1').replace(/([^.])$/, '$1.');
  s.log = [{ who, text: line }, ...s.log].slice(0, 6);
  if (s.over) s.history = [{ run: s.run, end: s.over, depth: s.depth, turns: s.turn, who, killer: s.killer || null }, ...s.history].slice(0, 8);
  return { state: s, ok: true, line };
}

/** After an ending, the next click starts again. Scores and past runs are kept. */
export function restart(state) {
  const r = rng(state.seed ^ 0x9e3779b9);
  return newRun(r.int(1, 2 ** 31), { run: state.run + 1, scores: state.scores, history: state.history });
}

/** Moves that would do something right now. */
export function options(state) {
  if (state.over) return ['again'];
  const h = state.hero;
  const open = Object.entries(MOVES).filter(([, d]) => d && cell(state, h.x + d[0], h.y + d[1]) !== '#').map(([m]) => m);
  if (h.apples && h.hp < h.max) open.push('bite');
  open.push('wait');
  return open;
}
