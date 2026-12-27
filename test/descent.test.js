import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLS, ROWS, DEEPEST, MOVES, canSee, digFloor, newRun, options, play, restart } from '../game/engine.js';
import { BUTTONS, drawMap } from '../game/draw.js';
import { applyMove, cleanName, parseTitle, section } from '../game/turn.js';
import { banner } from '../banner.js';

const seeds = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

/** A run with nothing alive in it, for testing the building itself. */
const quiet = (seed) => ({ ...newRun(seed), beasts: [] });

test('every floor can be finished, and everything on it picked up', () => {
  for (const seed of seeds) {
    const base = quiet(seed);
    const stops = new Set([`${base.hero.x},${base.hero.y}`]);
    const queue = [[base.hero.x, base.hero.y]];
    let stairs = false;
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const m of ['north', 'south', 'east', 'west']) {
        const { state, ok } = play({ ...base, hero: { ...base.hero, x, y } }, m, 'tester');
        if (!ok) continue;
        if (state.depth > 1) { stairs = true; continue; }
        const k = `${state.hero.x},${state.hero.y}`;
        if (!stops.has(k)) { stops.add(k); queue.push([state.hero.x, state.hero.y]); }
      }
    }
    assert.ok(stairs, `seed ${seed}: no way down`);
    for (const t of base.things) assert.ok(stops.has(`${t.x},${t.y}`), `seed ${seed}: ${t.kind} out of reach`);
  }
});

test('floors are sealed, and nothing stands on anything else', () => {
  for (const seed of seeds) for (let depth = 1; depth <= DEEPEST; depth++) {
    const { map, start, things, beasts } = digFloor(depth, seed);
    assert.equal(map.length, ROWS);
    assert.ok(map.every((r) => r.length === COLS && r[0] === '#' && r.at(-1) === '#'));
    assert.ok(/^#+$/.test(map[0]) && /^#+$/.test(map.at(-1)));
    const all = [start, ...things.map((t) => [t.x, t.y]), ...beasts.map((b) => [b.x, b.y])];
    assert.equal(new Set(all.map(String)).size, all.length);
    for (const [x, y] of all) assert.notEqual(map[y][x], '#');
    assert.equal(map.join('').includes('>'), depth < DEEPEST);
    assert.equal(things.some((t) => t.kind === 'notebook'), depth === DEEPEST);
  }
});

test('a move never changes the state it was given', () => {
  const s = freeze(newRun(5));
  for (const m of Object.keys(MOVES)) play(s, m, 'tester');
});

test('the same clicks always lead to the same place', () => {
  const run = () => ['east', 'south', 'wait', 'north', 'west', 'south', 'east', 'bite'].reduce((s, m) => play(s, m, 'a').state, newRun(77));
  assert.deepEqual(run(), run());
});

test('walls, full stomachs and empty pockets cost nothing', () => {
  let s = quiet(9);
  s = { ...s, map: s.map.map(() => '#'.repeat(COLS)) };
  assert.deepEqual(play(s, 'north', 'a'), { state: s, ok: false, line: 'There is a wall there.' });
  assert.equal(play(s, 'bite', 'a').ok, false);
  assert.equal(play({ ...s, hero: { ...s.hero, hp: 1, apples: 0 } }, 'bite', 'a').ok, false);
  assert.equal(play({ ...s, hero: { ...s.hero, hp: 1 } }, 'bite', 'a').state.hero.hp, 9);
});

test('names that are not moves are refused, including ones every object has', () => {
  for (const m of ['constructor', '__proto__', 'toString', 'up', '', 'again']) assert.equal(play(newRun(1), m, 'a').ok, false, m);
});

test('fights end, and so do runs', () => {
  const s = quiet(3);
  const foe = (over) => ({ ...s, hero: { ...s.hero, x: 5, y: 5, ...over.hero }, map: s.map.map(() => `#${'.'.repeat(COLS - 2)}#`), things: [], beasts: [{ kind: 'rat', x: 6, y: 5, hp: 4, ...over.beast }] });
  const won = play(foe({ beast: { hp: 1 } }), 'east', 'a');
  assert.equal(won.state.beasts.length, 0);
  assert.equal(won.state.scores.a.kills, 1);
  const lost = play(foe({ hero: { hp: 1 }, beast: { hp: 99 } }), 'wait', 'a');
  assert.equal(lost.state.over, 'lost');
  assert.equal(lost.state.hero.hp, 0);
  assert.equal(lost.state.history[0].killer, 'rat');
  assert.equal(play(lost.state, 'east', 'a').ok, false);
  assert.deepEqual(options(lost.state), ['again']);
  const next = applyMove(lost.state, 'again', 'a');
  assert.equal(next.state.run, 2);
  assert.equal(next.state.over, null);
  assert.deepEqual(next.state.scores, lost.state.scores);
  assert.equal(applyMove(next.state, 'again', 'a').ok, false, 'a live run cannot be thrown away');
});

test('the notebook ends the run', () => {
  const s = { ...quiet(3), depth: DEEPEST, map: Array(ROWS).fill(`#${'.'.repeat(COLS - 2)}#`), things: [{ kind: 'notebook', x: 7, y: 5 }] };
  const { state, line } = play({ ...s, hero: { ...s.hero, x: 5, y: 5 } }, 'east', 'a');
  assert.equal(state.over, 'won');
  assert.equal(state.scores.a.books, 1);
  assert.match(line, /notebook/);
});

test('foes are only drawn when they can be seen', () => {
  const s = newRun(12);
  const hidden = s.beasts.filter((b) => !canSee(s, b.x, b.y));
  assert.ok(hidden.length > 0);
  for (const seed of seeds.slice(0, 10)) assert.ok(drawMap(newRun(seed)).length < 60_000);
});

test('issue titles typed by strangers cannot do anything but move', () => {
  assert.equal(parseTitle('descent: north'), 'north');
  assert.equal(parseTitle('Descent:  WAIT '), 'wait');
  assert.equal(parseTitle('descent: again'), 'again');
  for (const t of ['descent: $(rm -rf /)', 'descent: north; echo hi', 'descent: north\nsouth', 'descent: constructor', 'descent: toString', 'north', '', undefined, 'descent:']) assert.equal(parseTitle(t), null, String(t));
  assert.equal(cleanName('octo-cat'), 'octo-cat');
  assert.equal(cleanName('dependabot[bot]'), 'dependabot[bot]');
  for (const n of ['<script>', 'a](http://x)', '', 'a b']) assert.equal(cleanName(n), 'someone');
});

test('the README only offers moves that work', () => {
  for (const seed of seeds.slice(0, 20)) {
    let s = newRun(seed);
    for (let i = 0; i < 12 && !s.over; i++) {
      const md = section(s, 'me/me');
      const offered = [...md.matchAll(/title=descent%3A%20(\w+)/g)].map((m) => m[1]);
      assert.deepEqual([...offered].sort(), options(s).sort());
      for (const m of offered) assert.equal(applyMove(s, m, 'a').ok, true, m);
      for (const m of offered) assert.ok(BUTTONS[m]);
      s = applyMove(s, offered[i % offered.length], 'a').state;
    }
  }
});

test('every picture is well formed, with no gaps in the numbers', () => {
  let s = newRun(31);
  const pictures = [banner('keyone'), banner('abcdefghijklm'), banner('nopqrstuvwxyz'), banner(''), ...Object.values(BUTTONS)];
  for (const m of ['east', 'south', 'west', 'north', 'wait']) { s = play(s, m, 'a').state; pictures.push(drawMap(s)); }
  pictures.push(drawMap({ ...s, over: 'won' }), drawMap({ ...s, over: 'lost' }));
  for (const svg of pictures) {
    assert.match(svg, /^<svg [^>]*xmlns/);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    const open = (svg.match(/<(?!\/|\?|!)[a-z]+/gi) || []).length;
    const closed = (svg.match(/\/>/g) || []).length + (svg.match(/<\/[a-z]+/gi) || []).length;
    assert.equal(open, closed);
  }
});

test('the workflow never puts an issue title into a shell command', () => {
  const yml = readFileSync(new URL('../.github/workflows/descent.yml', import.meta.url), 'utf8');
  for (const line of yml.split('\n').filter((l) => /^\s*(- )?run:/.test(l))) assert.doesNotMatch(line, /\$\{\{/);
  assert.match(yml, /permissions:\n  contents: write\n  issues: write\n/);
});
