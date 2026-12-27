// Plays every waiting move, redraws the map and README, and answers each issue.
//   node game/turn.js            in GitHub Actions: plays all open "descent:" issues
//   node game/turn.js --draw     redraws the current state, playing nothing
//   node game/turn.js --new      starts a fresh game
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { MOVES, newRun, options, play, restart } from './engine.js';
import { BUTTONS, drawMap, describe } from './draw.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const STATE = path.join(HERE, 'state.json');
const README = path.join(ROOT, 'README.md');
const [OPEN, CLOSE] = ['<!-- descent:start -->', '<!-- descent:end -->'];

/** "descent: north" -> "north". Titles are typed by strangers, so nothing else gets through. */
export function parseTitle(title) {
  const m = /^descent:\s*([a-z]{3,6})\s*$/i.exec(String(title));
  const move = m?.[1].toLowerCase();
  return move === 'again' || (move && Object.hasOwn(MOVES, move)) ? move : null;
}

export const cleanName = (login) => (/^[a-z\d](?:[a-z\d-]{0,38})(?:\[bot\])?$/i.test(login) ? login : 'someone');

export function applyMove(state, move, who) {
  if (move === 'again') return state.over ? { state: restart(state), ok: true, line: 'lit the lamp and went back down.' } : { state, ok: false, line: 'This run is not over yet.' };
  if (state.over) return { state, ok: false, line: 'This run is over. Someone has to begin again first.' };
  return play(state, move, who);
}

/* ---------- the README ---------- */

const mapFile = (s) => `map-${s.run}-${s.turn}.svg`;

export function section(s, repo) {
  const link = (move) => `https://github.com/${repo}/issues/new?title=${encodeURIComponent(`descent: ${move}`)}&body=${encodeURIComponent('Press Create and the hero moves, for everyone, in about half a minute. You can leave this text as it is.')}`;
  const can = new Set(options(s));
  const key = (move, alt, w = 92) => (can.has(move) ? `<a href="${link(move)}"><img src="game/ui/${move}.svg" width="${w * 0.8}" alt="${alt}"></a>` : `<img src="game/ui/wall.svg" width="${92 * 0.8}" alt="A wall to the ${move}">`);
  const lines = [
    `<img src="game/${mapFile(s)}" width="100%" alt="${describe(s)}">`, '',
  ];
  if (s.over) lines.push('<p align="center">', `  <a href="${link('again')}"><img src="game/ui/again.svg" width="200" alt="Begin again"></a>`, '</p>', '');
  else {
    lines.push(
      '<table align="center">',
      `  <tr><td></td><td>${key('north', 'Go north')}</td><td></td></tr>`,
      `  <tr><td>${key('west', 'Go west')}</td><td>${key('south', 'Go south')}</td><td>${key('east', 'Go east')}</td></tr>`,
      '</table>', '',
      '<p align="center">',
      ...(can.has('bite') ? [`  <a href="${link('bite')}"><img src="game/ui/bite.svg" width="147" alt="Eat an apple"></a>`] : []),
      `  <a href="${link('wait')}"><img src="game/ui/wait.svg" width="80" alt="Wait"></a>`,
      '</p>', '',
    );
  }
  if (s.log.length) lines.push('**Lately**', '', ...s.log.map((e) => `- [${e.who}](https://github.com/${e.who.replace('[bot]', '')}) ${e.text}`), '');
  const top = Object.entries(s.scores).sort((a, b) => b[1].books - a[1].books || b[1].kills - a[1].kills || b[1].moves - a[1].moves).slice(0, 5);
  if (top.length) lines.push('| Who came down | Moves | Defeated | Notebooks |', '| --- | --: | --: | --: |', ...top.map(([who, t]) => `| [${who}](https://github.com/${who.replace('[bot]', '')}) | ${t.moves} | ${t.kills} | ${t.books} |`), '');
  return lines.join('\n');
}

export function writeAll(s, repo) {
  mkdirSync(path.join(HERE, 'ui'), { recursive: true });
  for (const [name, svg] of Object.entries(BUTTONS)) {
    const file = path.join(HERE, 'ui', `${name}.svg`);
    if (!existsSync(file) || readFileSync(file, 'utf8') !== svg) writeFileSync(file, svg);
  }
  // A new file name each turn, because GitHub keeps old images in its cache.
  for (const f of readdirSync(HERE)) if (/^map-\d+-\d+\.svg$/.test(f)) rmSync(path.join(HERE, f));
  writeFileSync(path.join(HERE, mapFile(s)), drawMap(s));
  writeFileSync(STATE, `${JSON.stringify(s, null, 1)}\n`);
  const text = readFileSync(README, 'utf8');
  const [a, b] = [text.indexOf(OPEN), text.indexOf(CLOSE)];
  if (a < 0 || b < a) throw new Error(`README.md needs ${OPEN} and ${CLOSE}`);
  writeFileSync(README, `${text.slice(0, a + OPEN.length)}\n${section(s, repo)}\n${text.slice(b)}`);
}

/* ---------- in GitHub Actions ---------- */

async function api(method, url, body) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${url}`, {
    method,
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${await res.text()}`);
  return res.json();
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

async function main() {
  const repo = process.env.GITHUB_REPOSITORY || 'keyoneeri/keyoneeri';
  if (process.argv.includes('--new')) return writeAll(newRun((Date.now() ^ 0x5eed) >>> 0), repo);
  let state = JSON.parse(readFileSync(STATE, 'utf8'));
  if (process.argv.includes('--draw')) return writeAll(state, repo);

  // Take every open move, oldest first. If several people click at once, GitHub may
  // skip some workflow runs, and this way the next one picks up what they missed.
  const issues = (await api('GET', '/issues?state=open&sort=created&direction=asc&per_page=100')).filter((i) => !i.pull_request && /^descent:/i.test(i.title));
  const answers = [];
  let changed = false;
  for (const issue of issues) {
    const who = cleanName(issue.user?.login ?? '');
    const move = parseTitle(issue.title);
    const result = move ? applyMove(state, move, who) : { state, ok: false, line: 'That is not a move this dungeon knows.' };
    state = result.state;
    changed ||= result.ok;
    answers.push({ issue, text: result.ok ? `The hero ${result.line}` : `Nothing happened. ${result.line}` });
  }
  if (changed) {
    writeAll(state, repo);
    git('config', 'user.name', 'github-actions[bot]');
    git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
    git('add', '--all', 'README.md', 'game');
    git('commit', '-m', `Descent: run ${state.run}, move ${state.turn}`);
    git('pull', '--rebase', '--quiet');
    git('push', '--quiet');
  }
  const home = `https://github.com/${repo.split('/')[0]}`;
  for (const { issue, text } of answers) {
    await api('POST', `/issues/${issue.number}/comments`, { body: `${text}\n\n[Back to the map](${home})` });
    await api('PATCH', `/issues/${issue.number}`, { state: 'closed' });
  }
  console.log(`${answers.length} moves answered.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
