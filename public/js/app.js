// Codel: the daily ASCII code puzzle. Single-page app, hash routes, every view fits one screen.
import { h, win, btn, bigText, bar, typeInto, decode, countUp } from './ui.js';
import { startPlasma } from './bg.js';
import { MAX_RUNS, MAX_CODE, renderRef, score, diff, countChars, tile, tierName, TIERS_FESTIVE, TIERS_STANDARD } from './engine.js';
import { ADVENT, ADVENT_YEAR, getPuzzle, doorOpenDate, isAdvent, ymd } from './puzzles.js';

/* ================================================================== */
/*  state                                                              */
/* ================================================================== */
const KEY = 'codel:v1';
const store = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
  s.progress ||= {}; s.likes ||= {}; s.studio ||= {};
  if (!/^[a-f0-9]{32}$/.test(s.player || '')) s.player = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return s;
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } };
save();

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
function today() {
  const q = new URLSearchParams(location.search).get('date');
  if (LOCAL && q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  return ymd(new Date());
}
const seasonal = () => today() >= `${ADVENT_YEAR}-12-01` && today() <= `${ADVENT_YEAR + 1}-01-06`;
const prog = (id) => (store.progress[id] ||= { runs: [], best: 0, code: '', done: false });

/* ---------- API (configurable base so the static site can live on GitHub Pages) ---------- */
const API_META = document.querySelector('meta[name="codel-api"]');
const API_BASE = (API_META && API_META.content.trim()) || '';
const API_OFF = API_BASE === 'off' || (!API_BASE && /github\.io$/.test(location.hostname));
async function api(path, data) {
  if (API_OFF) return null;
  try {
    const base = API_BASE ? API_BASE.replace(/\/$/, '') + '/' : '';
    const r = await fetch(`${base}api/${path}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {});
    if (!(r.headers.get('content-type') || '').includes('json')) return null;
    const j = await r.json();
    return r.ok ? j : { error: j.error || 'error' };
  } catch (e) { return null; }
}

/* ---------- sandboxed runner ---------- */
function runCode(code, W, H) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    let w;
    try { w = new Worker('js/runner.js'); } catch (e) { return resolve({ ok: false, error: 'could not start sandbox', rows: [], logs: [] }); }
    const kill = setTimeout(() => { w.terminate(); resolve({ ok: false, error: 'timed out after 1.5s (infinite loop?)', rows: Array(H).fill(' '.repeat(W)), logs: [], ms: 1500 }); }, 1500);
    w.onmessage = (e) => { clearTimeout(kill); w.terminate(); resolve({ ...e.data, ms: Math.round(performance.now() - t0) }); };
    w.onerror = (e) => { e.preventDefault(); clearTimeout(kill); w.terminate(); resolve({ ok: false, error: e.message || 'syntax error', rows: Array(H).fill(' '.repeat(W)), logs: [] }); };
    w.postMessage({ code, W, H });
  });
}

/* ================================================================== */
/*  shell: theme, nav, status, toast                                   */
/* ================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const main = $('#main');
let plasma = null;
let cleanup = [];
const onCleanup = (f) => cleanup.push(f);

function setTheme(festive, inner) {
  document.body.classList.toggle('xmas', !!festive);
  document.body.classList.toggle('inner', !!inner);
  plasma && plasma.setFestive(!!festive);
  $('meta[name="theme-color"]').setAttribute('content', festive ? '#07100a' : '#03060a');
  $('#tierRef').textContent = (festive ? TIERS_FESTIVE : TIERS_STANDARD).map(([m, n]) => `${String(m).padStart(3)}%+  ${n}`).join('\n');
}
function setNav(key, host) {
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === key));
  $('#host').textContent = host;
}
const setMode = (m) => { $('#mode').textContent = `-- ${m} --`; };
const setStatus = (s) => { $('#status').textContent = s; };
let toastT = 0;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ================================================================== */
/*  ASCII grids, auto-fitted to their box (width AND height)           */
/* ================================================================== */
let CH_RATIO = 0.6;
function measureRatio() {
  const p = h('span', { class: 'grid', text: 'MMMMMMMMMM' });
  p.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;line-height:1';
  document.body.append(p);
  CH_RATIO = p.getBoundingClientRect().width / 1000 || 0.6;
  p.remove();
}

function charClass(c) {
  if ('*+o@'.includes(c)) return 'xy';
  if ('#%=X|_'.includes(c)) return 'xg';
  if ('()O\\/[]^v<>'.includes(c)) return 'xr';
  return 'xw';
}
/** rows → <pre class="grid">. marks: diff matrix. tint: festive per-char colours. */
function gridEl(rows, { cls = '', marks = null, tint = false } = {}) {
  const pre = h('pre', { class: `grid ${cls}`, 'aria-label': rows.join('\n') });
  rows.forEach((r, y) => {
    const line = h('span', { class: 'gr' });
    if (!marks && !tint) { line.textContent = r.replace(/ /g, ' '); }
    else {
      for (let x = 0; x < r.length; x++) {
        const c = r[x], m = marks ? marks[y][x] : undefined;
        if (c === ' ' && (m == null)) { line.append(h('span', { class: 'dt', text: '·' })); continue; }
        let k = '';
        if (marks) k = m === 2 ? 'c2' : m === 1 ? 'c1' : m === -1 ? 'cm' : m === 0 ? 'c0' : '';
        else k = charClass(c);
        line.append(h('span', { class: k, text: m === 0 ? '·' : c }));
      }
    }
    pre.append(line);
  });
  return pre;
}

/** Put a grid inside a box and keep it scaled to fit. */
function fitInto(box, grid, w, h, { max = 22, min = 4 } = {}) {
  box.classList.add('fitbox');
  box.replaceChildren(grid);
  const fit = () => {
    const bw = box.clientWidth, bh = box.clientHeight;
    if (!bw || !bh) return;
    const f = Math.max(min, Math.min(max, bw / (w * CH_RATIO + 0.5), bh / (h * 1.15 + 0.2)));
    grid.style.setProperty('--cell', `${Math.floor(f * 10) / 10}px`);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); onCleanup(() => ro.disconnect());
  fit();
  return (g) => { grid = g; box.replaceChildren(g); fit(); };
}

/* ================================================================== */
/*  boot splash + logo                                                 */
/* ================================================================== */
const LETTERS = [
  [' ██████╗', '██╔════╝', '██║     ', '██║     ', '╚██████╗', ' ╚═════╝'],
  [' ██████╗ ', '██╔═══██╗', '██║   ██║', '██║   ██║', '╚██████╔╝', ' ╚═════╝ '],
  ['██████╗ ', '██╔══██╗', '██║  ██║', '██║  ██║', '██████╔╝', '╚═════╝ '],
  ['███████╗', '██╔════╝', '█████╗  ', '██╔══╝  ', '███████╗', '╚══════╝'],
  ['██╗     ', '██║     ', '██║     ', '██║     ', '███████╗', '╚══════╝'],
];
const LOGO_W = LETTERS.reduce((a, L) => a + L[0].length, 0);

function boot() {
  return new Promise((resolve) => {
    if (sessionStorage.getItem('codel:boot') || matchMedia('(prefers-reduced-motion: reduce)').matches) return resolve();
    sessionStorage.setItem('codel:boot', '1');
    const el = $('#boot'), pre = $('#bootText');
    el.classList.add('on');
    const lines = [
      'CODEL BIOS v2026.12  ·  a small thing by binning.ai',
      '',
      'mem check .............. 640K OK',
      'ascii plasma ........... OK',
      `mount /advent .......... ${ADVENT.length} doors`,
      'mount /classic ......... 3 dailies',
      'sandbox worker ......... net:none  timeout:1500ms',
      '',
      '> ready_',
    ];
    let done = false;
    const finish = () => { if (done) return; done = true; el.classList.add('off'); setTimeout(() => { el.classList.remove('on', 'off'); resolve(); }, 350); };
    el.onclick = finish;
    addEventListener('keydown', finish, { once: true });
    let i = 0;
    const next = () => {
      if (done) return;
      if (i >= lines.length) return setTimeout(finish, 280);
      pre.textContent += lines[i++] + '\n';
      setTimeout(next, i < 2 ? 160 : 95);
    };
    next();
  });
}

function logoEl(festive) {
  const pre = h('pre', { class: 'logo', 'aria-label': 'CODEL', role: 'img' });
  const rows = [];
  if (festive) {
    const cap = h('span', { class: 'cap' });
    rows.push(cap);
    pre.append(cap, '\n');
  }
  const lines = LETTERS[0].map(() => {
    const line = h('span');
    pre.append(line, '\n');
    return line;
  });
  // type the letters in column by column with a little glitch at the cursor
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GL = '░▒▓█<>/\\#*';
  let col = reduce ? LOGO_W : 0;
  const paint = () => {
    lines.forEach((line, r) => {
      line.replaceChildren();
      let x = 0;
      LETTERS.forEach((L, k) => {
        let s = '';
        for (let j = 0; j < L[r].length; j++, x++) {
          if (x < col) s += L[r][j];
          else if (x < col + 2 && L[r][j] !== ' ') s += GL[(Math.random() * GL.length) | 0];
          else s += ' ';
        }
        line.append(h('span', { class: `l${k}`, text: s }));
      });
    });
    if (rows[0]) {
      const stars = '   *    .    *     +    .   *    .    *    +   .  ';
      rows[0].textContent = stars.slice(0, Math.min(LOGO_W, Math.max(0, col)));
    }
  };
  paint();
  if (!reduce) {
    const iv = setInterval(() => { col += 1; paint(); if (col > LOGO_W + 2) clearInterval(iv); }, 22);
    onCleanup(() => clearInterval(iv));
  }
  return pre;
}
function fitLogo(logo, box) {
  const fit = () => {
    const f = Math.max(5, Math.min(17, (box.clientWidth * 0.88) / (LOGO_W * CH_RATIO + 1)));
    logo.style.setProperty('--logo', `${f.toFixed(1)}px`);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); onCleanup(() => ro.disconnect());
  fit();
}

/* ================================================================== */
/*  shared bits                                                        */
/* ================================================================== */
function countdownTo(el, { big = true } = {}) {
  const upd = () => {
    const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0);
    const s = Math.max(0, Math.floor((m - n) / 1000));
    const t = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    el.textContent = big ? bigText(t) : t;
  };
  upd();
  const iv = setInterval(upd, 1000); onCleanup(() => clearInterval(iv));
}
function streaks() {
  // a day counts if any puzzle that day was finished
  const days = new Set();
  for (const [id, p] of Object.entries(store.progress)) {
    if (!p.done) continue;
    const q = getPuzzle(id); if (q) days.add(p.day || q.date);
  }
  const sorted = [...days].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    const gap = prev ? (Date.parse(d) - Date.parse(prev)) / 864e5 : 1;
    run = gap === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d;
  }
  let cur = 0;
  const t = today(), y = ymd(new Date(Date.parse(t) - 864e5));
  if (prev === t || prev === y) cur = run;
  return { cur, best, played: Object.values(store.progress).filter((p) => p.runs.length).length, solved: Object.values(store.progress).filter((p) => p.done).length, perfect: Object.values(store.progress).filter((p) => p.best === 100).length };
}
const pad2 = (n) => String(n).padStart(2, '0');
const adventId = (n) => `advent-${ADVENT_YEAR}-${pad2(n)}`;
const doorOpen = (n) => doorOpenDate(n) <= today();

/* ================================================================== */
/*  ADVENT HOME: hero + a Christmas tree built from tiny terminals     */
/* ================================================================== */
const TREE_ROWS = [[25], [1, 2], [3, 4, 5], [6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20], [21, 22, 23, 24]];

function center(s, w, fill = ' ') {
  s = s.slice(0, w);
  const l = Math.floor((w - s.length) / 2);
  return fill.repeat(l) + s + fill.repeat(w - s.length - l);
}
/** One door, drawn as a mini terminal window. size: 'full' (15x5) or 'mini' (7x3). */
function doorEl(n, size) {
  const id = adventId(n), d = ADVENT[n - 1], p = store.progress[id], open = doorOpen(n);
  const isToday = doorOpenDate(n) === today();
  const done = p && p.done, best = p ? p.best : 0, started = p && p.runs.length;
  const el = h(open ? 'a' : 'span', {
    class: `door ${open ? 'open' : 'locked'} ${done ? 'done' : ''} ${best === 100 ? 'perfect' : ''} ${n === 25 ? 'star' : ''} ${open && isToday && !done ? 'today' : ''}`,
    href: open ? `#/play/${id}` : null,
    'aria-label': open ? `Door ${n}: ${d.title}${done ? `, best ${best}%` : started ? ', in progress' : ', open'}` : `Door ${n}, opens ${doorOpenDate(n)}`,
    title: open ? `${n}. ${d.title}` : `opens ${doorOpenDate(n)}`,
  });
  const S = (cls, t) => h('span', { class: cls, text: t });
  const nn = pad2(n);
  if (size === 'mini') {
    const W = 5;
    el.append(S('fr', `┌─${nn}${'─'.repeat(W - 3)}┐\n│`));
    if (!open) el.append(S('sh', '░░░░░'));
    else if (done) el.append(S(best === 100 ? 'pc' : 'pr', center(best === 100 ? '***' : `${best}%`, W)));
    else el.append(S('ico', center(d.icon, W)));
    el.append(S('fr', `│\n└${'─'.repeat(W)}┘`));
    return el;
  }
  const W = 13;
  const tag = open && !done && !started ? (isToday ? 'NEW' : '') : done ? (best === 100 ? '***' : 'ok') : '';
  const topFill = W - 6 - (tag ? tag.length + 2 : 0);
  el.append(S('fr', '┌─['), S('num', nn), S('fr', ']' + '─'.repeat(Math.max(0, topFill))));
  if (tag) el.append(S('fr', '['), S(tag === 'NEW' ? 'nw' : 'pc', tag), S('fr', ']'));
  el.append(S('fr', '─┐\n│'));
  if (!open) {
    el.append(S('sh', '░'.repeat(W)), S('fr', '│\n│'), S('sh', '░░'), S('', center('locked', W - 4)), S('sh', '░░'), S('fr', '│\n│'),
      S('sh', '░░'), S('', center(`dec ${nn}`, W - 4)), S('sh', '░░'));
  } else {
    el.append(S('ico', center(d.icon, W)), S('fr', '│\n│'), S('', center(d.title.toLowerCase(), W)), S('fr', '│\n│'));
    if (done) {
      const b = bar(best, 7);
      el.append(S('', ' '), S('pr', b), S('pc', ` ${String(best).padStart(3)}%`), S('', ' '.repeat(Math.max(0, W - 13))));
    } else if (started) {
      el.append(S('pr', center(`> ${p.runs.length}/${MAX_RUNS} runs`, W)));
    } else {
      el.append(S('pr', ' > open'), S('cu', '_'), S('', ' '.repeat(W - 8)));
    }
  }
  el.append(S('fr', `│\n└${'─'.repeat(W)}┘`));
  return el;
}

function treeEl(size) {
  const tree = h('div', { class: 'tree', role: 'list', 'aria-label': 'Advent calendar' });
  tree.append(h('pre', { class: 'acc3', text: size === 'mini' ? '\\ | /\n- * -' : '  .  \\ | /  .\n  -- * --  \n  .  / | \\  .', 'aria-hidden': 'true' }));
  TREE_ROWS.forEach((row, i) => {
    const r = h('div', { class: 'trow', role: 'presentation' });
    if (i > 0) r.append(h('span', { class: 'edge l', 'aria-hidden': 'true' }));
    row.forEach((n) => { const d = doorEl(n, size); d.setAttribute('role', 'listitem'); r.append(d); });
    if (i > 0) r.append(h('span', { class: 'edge r', 'aria-hidden': 'true' }));
    tree.append(r);
  });
  tree.append(h('pre', { class: 'trunk', 'aria-hidden': 'true', text: size === 'mini' ? '|###|' : '|#####|\n|#####|' }));
  tree.append(h('pre', { class: 'ground', 'aria-hidden': 'true', text: size === 'mini' ? '~~~^~~~~^~~~' : ' ~~~ ^ ~~~~~ ^^ ~~~~~ ^ ~~~~ ~~~ ^ ~~~~~ ' }));
  return tree;
}

/** Pick door size + font so the whole tree fits the box without scrolling. */
function fitTree(box) {
  let size = null, tree = null;
  const build = (s) => { size = s; tree = treeEl(s); box.replaceChildren(tree, legend()); };
  const legend = () => h('p', { class: 'cal-legend', text: '░ locked   > open   █ solved   *** perfect' });
  const fit = () => {
    const bw = box.clientWidth, bh = box.clientHeight - 18;
    if (!bw || !bh) return;
    // full tree: ~102ch wide, ~44 lines tall. mini: ~56ch x ~27 lines
    const fFull = Math.min(bw / (104 * CH_RATIO), bh / (44 * 1.1 + 6 * 0.4));
    const want = fFull >= 8.2 ? 'full' : 'mini';
    if (want !== size) build(want);
    const f = want === 'full' ? fFull : Math.min(bw / (58 * CH_RATIO), bh / (27 * 1.1 + 6 * 0.3));
    tree.style.setProperty('--door', `${Math.max(5, Math.min(15, f)).toFixed(1)}px`);
    tree.style.setProperty('--tgap', `${Math.max(1, f * 0.25).toFixed(1)}px`);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); onCleanup(() => ro.disconnect());
  fit();
}

function heroEl({ festive, tagline, sub, primary, extra = [], stat }) {
  const hero = h('div', { class: 'hero' });
  const logoBox = h('div', { style: null });
  logoBox.style.width = '100%'; logoBox.style.textAlign = 'center';
  const logo = logoEl(festive);
  logoBox.append(logo);
  const tag = h('p', { class: 'tagline acc2' });
  const cd = h('pre', { class: 'countdown', 'aria-label': 'time until the next puzzle' });
  hero.append(logoBox, tag, h('p', { class: 'sub-tag', text: sub }),
    h('div', { class: 'muted small', text: festive ? 'next door opens in' : 'new puzzles in' }), cd,
    h('div', { class: 'row center' }, primary, ...extra),
    stat ? h('div', { class: 'stat-line', text: stat }) : '');
  countdownTo(cd);
  const stop = typeInto(tag, tagline, { cps: 40 }); onCleanup(stop);
  requestAnimationFrame(() => fitLogo(logo, logoBox));
  return hero;
}

function adventHome() {
  setTheme(true, false); setNav('advent', 'advent'); setMode('NORMAL');
  const t = today();
  const openN = ADVENT.filter((d) => doorOpen(d.n)).length;
  const st = streaks();
  const solved = ADVENT.filter((d) => store.progress[adventId(d.n)]?.done).length;
  // today's door, or the first unfinished open one
  let target = null;
  if (isAdvent(t)) target = Math.min(25, +t.slice(8));
  const unf = ADVENT.find((d) => doorOpen(d.n) && !store.progress[adventId(d.n)]?.done);
  if (target && store.progress[adventId(target)]?.done && unf) target = unf.n;
  if (!target) target = unf ? unf.n : 25;
  const before = t < doorOpenDate(1);
  setStatus(`${openN}/25 doors open · ${solved} solved · streak ${st.cur}`);

  const hero = heroEl({
    festive: true,
    tagline: 'code the picture. 25 doors till christmas.',
    sub: `advent edition · ${openN} of 25 doors open`,
    primary: before ? btn('DOORS OPEN 3 DEC', null, { href: '#/classic', primary: true }) : btn(`OPEN DOOR ${target}`, null, { href: `#/play/${adventId(target)}`, primary: true }),
    extra: [btn('classic', null, { href: '#/classic' }), btn('studio', null, { href: '#/studio' })],
    stat: `streak ${st.cur}  ·  solved ${solved}/25  ·  perfect ${ADVENT.filter((d) => store.progress[adventId(d.n)]?.best === 100).length}`,
  });
  const calBox = h('div', { style: null });
  calBox.style.cssText = '';
  const cal = win('ADVENT.SH', calBox, { cls: 'calwin', right: `dec ${ADVENT_YEAR}`, foot: 'one door a day · 6 runs each' });
  calBox.style.width = '100%'; calBox.style.height = '100%';
  main.replaceChildren(h('div', { class: 'home' }, hero, cal));
  requestAnimationFrame(() => fitTree(calBox));
}

/* ================================================================== */
/*  CLASSIC HOME: the true daily Codel, 3 puzzles, cyan                */
/* ================================================================== */
function classicIds(t = today()) { return [1, 2, 3].map((k) => `daily-${t}-${k}`); }

function classicHome() {
  setTheme(false, false); setNav('classic', 'classic'); setMode('NORMAL');
  const t = today();
  const ids = classicIds(t).filter((id) => getPuzzle(id));
  const st = streaks();
  const doneN = ids.filter((id) => store.progress[id]?.done).length;
  setStatus(`daily ${t} · ${doneN}/3 solved · streak ${st.cur}`);
  const first = ids.find((id) => !store.progress[id]?.done) || ids[0];
  const hero = heroEl({
    festive: false,
    tagline: 'code the picture. three a day.',
    sub: `classic · ${t} · easy / medium / hard`,
    primary: first ? btn('PLAY TODAY', null, { href: `#/play/${first}`, primary: true }) : btn('STUDIO', null, { href: '#/studio', primary: true }),
    extra: seasonal() ? [btn('advent', null, { href: '#/' }), btn('studio', null, { href: '#/studio' })] : [btn('studio', null, { href: '#/studio' })],
    stat: `streak ${st.cur}  ·  best ${st.best}  ·  today ${doneN}/3`,
  });
  const cards = h('div', { class: 'dailies' });
  if (!ids.length) cards.append(win('DAILY', h('p', { class: 'muted', text: 'Daily puzzles start on launch day.' })));
  ids.forEach((id, i) => {
    const p = getPuzzle(id), pr = store.progress[id];
    const art = h('div', { class: 'art' });
    const info = h('div', {},
      h('div', { class: `tier-${p.tier}`, text: `${['■□□', '■■□', '■■■'][i]} ${p.tier}` }),
      h('div', { class: 'small muted', text: `${p.w} x ${p.h} · ${pr?.done ? `best ${pr.best}%` : pr?.runs?.length ? `${pr.runs.length}/${MAX_RUNS} runs` : 'unplayed'}` }),
      h('div', { class: 'row', style: null }, btn(pr?.done ? 'REVIEW' : pr?.runs?.length ? 'CONTINUE' : 'PLAY', null, { href: `#/play/${id}`, primary: !pr?.done })));
    const body = h('div', { class: 'daily-in' });
    body.append(art, info);
    const w = win(`${i + 1}/3 ${p.title}`, [art, info], { cls: 'daily', right: pr?.done ? `${tile(pr.best, false)} ${pr.best}%` : p.tier });
    cards.append(w);
    requestAnimationFrame(() => fitInto(art, gridEl(renderRef(p), { cls: 'target' }), p.w, p.h, { max: 12 }));
  });
  main.replaceChildren(h('div', { class: 'home' }, hero, cards));
}

/* ================================================================== */
/*  PLAY                                                               */
/* ================================================================== */
function starter(p) {
  return `// ${p.kind === 'advent' ? `Door ${p.n} · ${p.title}` : `${p.title} (${p.tier})`}   ${p.w} x ${p.h}
// return one character for every cell, ' ' = empty
function draw(x, y) {
  return ' '
}
`;
}

const SYMS = ['(', ')', '{', '}', '[', ']', "'", '=', '<', '>', '?', ':', '+', '-', '*', '/', '%', '|', '&', '!', ';', 'x', 'y', 'W', 'H', 'abs'];
function codeEditor(value, { onRun, onChange } = {}) {
  const ta = h('textarea', { class: 'code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': 'Your code', maxlength: MAX_CODE });
  ta.value = value;
  const gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' });
  const syncG = () => {
    const n = ta.value.split('\n').length;
    gutter.textContent = Array.from({ length: Math.max(n, 1) }, (_, i) => String(i + 1)).join('\n');
    gutter.scrollTop = ta.scrollTop;
  };
  ta.addEventListener('input', () => { syncG(); onChange && onChange(ta.value); });
  ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; });
  ta.addEventListener('focus', () => setMode('INSERT'));
  ta.addEventListener('blur', () => setMode('NORMAL'));
  ta.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); onRun && onRun(); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); ta.setSelectionRange(0, ta.value.length); }
    else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ins('  '); }
    else if (e.key === 'Escape') ta.blur();
  });
  const ins = (s) => {
    const a = ta.selectionStart, b = ta.selectionEnd;
    ta.setRangeText(s, a, b, 'end'); ta.dispatchEvent(new Event('input')); ta.focus();
  };
  syncG();
  const box = h('div', { class: 'editor' }, gutter, ta);
  const syms = h('div', { class: 'symbols', 'aria-label': 'Insert symbol' }, ...SYMS.map((s) => h('button', { type: 'button', text: s, onmousedown: (e) => e.preventDefault(), onclick: () => ins(s) })));
  return { ta, box, syms, set: (v) => { ta.value = v; syncG(); } };
}

function runsEl(runs, festive) {
  const el = h('div', { class: 'runs', 'aria-label': `${runs.length} of ${MAX_RUNS} runs used` });
  for (let i = 0; i < MAX_RUNS; i++) {
    const v = runs[i];
    const k = v == null ? 'r' : v >= 100 ? 't4' : v >= 85 ? 't3' : v >= 60 ? 't2' : v >= 30 ? 't1' : 't0';
    el.append(h('span', { class: k, text: v == null ? '[ ]' : v >= 100 ? (festive ? '[*]' : '[#]') : '[■]' }));
  }
  return el;
}

function playView(id) {
  const p = getPuzzle(id);
  if (!p) return notFound();
  const festive = p.festive;
  setTheme(festive, true);
  setNav(p.kind === 'advent' ? 'advent' : 'classic', p.kind === 'advent' ? `door-${pad2(p.n)}` : `daily-${p.tier}`);
  if (p.date > today()) {
    setStatus('locked');
    main.replaceChildren(h('div', { class: 'page center', style: null },
      win('LOCKED', [h('pre', { class: 'acc3', text: bigText(p.date.slice(5).replace('-', '/')) }), h('p', { text: `This door opens on ${p.date}. No peeking!` }), btn('back to the calendar', null, { href: '#/', primary: true })], { cls: 'solid' })));
    return;
  }
  const target = renderRef(p);
  const pr = prog(id);
  if (!pr.code) pr.code = starter(p);
  const finished = () => pr.done;

  // --- header
  const runsBox = h('div');
  const head = h('div', { class: 'ghead' },
    h('div', { style: null },
      h('div', { class: 'path', html: null }, h('b', { text: p.kind === 'advent' ? `~/advent/door-${pad2(p.n)}` : `~/classic/${p.date}/${p.tier}` }), ` · ${p.w}x${p.h}`),
      h('h1', { text: p.kind === 'advent' ? `${pad2(p.n)} · ${p.title}` : p.title })),
    runsBox);

  // --- target + yours
  const tBox = h('div'), yBox = h('div');
  const tWin = win('TARGET', tBox, { right: `${p.w}x${p.h}` });
  const yWin = win('YOURS', yBox, { right: '' });
  const blank = Array(p.h).fill(' '.repeat(p.w));
  const showYours = (rows, marks) => setY(gridEl(rows, { marks }));
  let setY = null;

  // --- score
  const big = h('pre', { class: 'bigscore', 'aria-hidden': 'true' });
  const pctTxt = h('span', { class: 'acc', text: '' });
  const tierTxt = h('span', { class: 'tier' });
  const meter = h('pre', { class: 'meter' });
  const tiers = h('div', { class: 'tiers', text: (festive ? TIERS_FESTIVE : TIERS_STANDARD).slice().reverse().map(([m, n]) => n.toLowerCase()).join(' > ') });
  const scoreWin = win('SCORE', h('div', { class: 'scorebox' }, big, h('div', { style: null }, h('div', {}, pctTxt, ' ', tierTxt), meter, tiers)), { right: 'best run counts' });
  const paintScore = (pct, animate) => {
    const fmt = (v) => bigText(`${v}%`);
    if (animate) countUp(big, 0, pct, 650, fmt); else big.textContent = fmt(pct);
    pctTxt.textContent = `${pct}%`;
    tierTxt.textContent = pr.runs.length ? tierName(pct, festive) : 'NO RUNS YET';
    meter.textContent = `[${bar(pct, 24)}]`;
  };

  // --- editor
  const ed = codeEditor(pr.code, { onRun: () => run(), onChange: (v) => { pr.code = v; save(); charsEl.textContent = `${countChars(v)} chars`; } });
  const charsEl = h('span', { class: 'muted small', text: `${countChars(pr.code)} chars` });
  const runBtn = btn('RUN', () => run(), { primary: true, title: 'Run (Ctrl/Cmd + Enter)' });
  const finBtn = btn('SUBMIT BEST', () => finish(true), { title: 'Lock in your best run now' });
  const resBtn = btn('RESULTS', () => showResult(), {});
  const hintBtn = btn('hint', () => { log(`hint: ${p.hint || 'Look at which cells are inked. Find the rule.'}`, 'you'); }, {});
  const resetBtn = btn('reset', () => { ed.set(starter(p)); pr.code = ed.ta.value; save(); toast('code reset to the starter'); }, {});
  const actions = h('div', { class: 'actions' }, runBtn, finBtn, resBtn, p.hint ? hintBtn : '', resetBtn, h('span', { style: null }), charsEl);
  const edWin = win('DRAW.JS', [ed.box, ed.syms, actions], { cls: 'flex', right: '⌘/ctrl + enter = run' });

  // --- stdout
  const out = h('div', { class: 'stdout', 'aria-live': 'polite' });
  const log = (s, cls = '') => { out.append(h('div', { class: cls, text: s })); while (out.childNodes.length > 40) out.firstChild.remove(); out.scrollTop = out.scrollHeight; };
  const stdWin = win('STDOUT', out, { cls: 'stdwin' });

  const left = h('div', { class: 'left' }, h('div', { class: 'boards' }, tWin, yWin), scoreWin);
  const right = h('div', { class: 'right' }, edWin, stdWin);
  main.replaceChildren(h('div', { class: 'play' }, head, left, right));

  const refresh = () => {
    runsBox.replaceChildren(runsEl(pr.runs, festive));
    finBtn.classList.toggle('hidden', finished() || !pr.runs.length);
    resBtn.classList.toggle('hidden', !finished());
    const left = MAX_RUNS - pr.runs.length;
    runBtn.querySelector('.bl').textContent = finished() ? 'RUN (practice)' : `RUN ${left}/${MAX_RUNS}`;
    setStatus(`${p.label} · ${finished() ? `done · best ${pr.best}%` : `${left} runs left`} · ${countChars(ed.ta.value)} chars`);
  };

  requestAnimationFrame(() => {
    fitInto(tBox, gridEl(target, { cls: 'target', tint: festive }), p.w, p.h);
    setY = fitInto(yBox, gridEl(blank, { tint: true }), p.w, p.h);
    if (pr.bestRows) showYours(pr.bestRows, diff(target, pr.bestRows));
  });
  paintScore(pr.best || 0, false);
  refresh();
  log(`$ codel open ${id}`, 'you');
  log(finished() ? `already finished: best ${pr.best}%. runs now are practice.` : `${MAX_RUNS} runs. your best run is your score.`);
  if (!pr.runs.length && !finished() && matchMedia('(min-width: 761px)').matches) setTimeout(() => { ed.ta.focus(); const i = ed.ta.value.indexOf("return ' '"); if (i > 0) ed.ta.setSelectionRange(i + 7, i + 10); }, 60);

  let busy = false;
  async function run() {
    if (busy) return;
    const code = ed.ta.value;
    if (code.length > MAX_CODE) return toast(`code is over ${MAX_CODE} chars`);
    busy = true; runBtn.disabled = true; setMode('RUN');
    log(`$ node draw.js`, 'you');
    const r = await runCode(code, p.w, p.h);
    (r.logs || []).forEach((l) => log(l));
    if (!r.ok) log(`error: ${r.error}`, 'err');
    const rows = (r.rows && r.rows.length === p.h) ? r.rows : blank;
    const pct = score(target, rows);
    const practice = finished();
    if (!practice) {
      pr.runs.push(pct);
      if (pct >= pr.best || !pr.bestRows) { pr.best = Math.max(pr.best, pct); pr.bestRows = rows; pr.bestCode = code; }
    }
    save();
    // decode the output into the "yours" window, then colour it by match
    const g = gridEl(rows);
    setY(g);
    await decode([...g.querySelectorAll('.gr')], rows, 480);
    showYours(rows, diff(target, rows));
    paintScore(pct, true);
    tierTxt.textContent = tierName(pct, festive);
    log(`${pct}%  ${tierName(pct, festive)}  (${r.ms ?? '?'}ms)${practice ? '  [practice]' : ''}`, pct === 100 ? 'ok' : '');
    busy = false; runBtn.disabled = false; setMode(document.activeElement === ed.ta ? 'INSERT' : 'NORMAL');
    if (!practice && (pct === 100 || pr.runs.length >= MAX_RUNS)) await finish(false);
    else refresh();
  }

  async function finish(ask) {
    if (finished()) return showResult();
    if (ask && !confirm(`Lock in your best run (${pr.best}%)? You won't be able to improve it.`)) return;
    pr.done = true; pr.day = today(); pr.chars = pr.best === 100 ? countChars(pr.bestCode || '') : 0;
    save(); refresh();
    log(`submitted: ${pr.best}% in ${pr.runs.length} runs`, 'ok');
    pr.stats = null; pr.statsErr = null;
    showResult();
    const res = await api('result', { puzzle: id, player: store.player, output: pr.bestRows || blank, runs: pr.runs.length, code: pr.bestCode || '', nick: store.nick || '' });
    if (res && !res.error) { pr.stats = res.stats; pr.statsErr = null; }
    else { pr.statsErr = res ? res.error : 'offline'; if (res) log(`server: ${res.error}`, 'err'); }
    save();
    if ($('#resDlg').open) showResult();
  }

  function showResult() { resultDialog(p, pr); }
  onCleanup(() => { pr.code = ed.ta.value; save(); });
}

/* ---------- result dialog ---------- */
function shareText(p, pr) {
  const tiles = pr.runs.map((v) => tile(v, p.festive)).join('');
  const name = p.kind === 'advent' ? `Codel 🎄 Door ${p.n}` : `Codel ${p.date} ${p.tier}`;
  const golf = pr.best === 100 && pr.chars ? ` · ${pr.chars} chars` : '';
  return `${name} · ${tierName(pr.best, p.festive)}\n${tiles} ${pr.best}% in ${pr.runs.length}/${MAX_RUNS}${golf}\n${location.origin}${location.pathname}`;
}
async function doShare(text) {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('copied to clipboard'); } catch (e) { toast('copy failed: select the text instead'); }
}
function histEl(stats, mine) {
  const max = Math.max(1, ...stats.hist);
  const lines = stats.hist.map((c, i) => {
    const label = i === 10 ? '100' : `${i * 10}`.padStart(3);
    const me = mine != null && Math.min(10, Math.floor(mine / 10)) === i;
    return h('div', { class: me ? 'me' : '', text: `${label}% │${'█'.repeat(Math.round((c / max) * 20)).padEnd(20)} ${c}${me ? '  < you' : ''}` });
  });
  return h('div', { class: 'hist' }, ...lines);
}
function nextLink(p) {
  if (p.kind === 'advent') {
    const nx = ADVENT.find((d) => d.n > p.n && doorOpen(d.n) && !store.progress[adventId(d.n)]?.done) || ADVENT.find((d) => doorOpen(d.n) && !store.progress[adventId(d.n)]?.done);
    return nx ? btn(`door ${nx.n}`, () => { closeRes(); location.hash = `#/play/${adventId(nx.n)}`; }) : btn('calendar', () => { closeRes(); location.hash = '#/'; });
  }
  const nx = classicIds(p.date).find((id) => id !== p.id && !store.progress[id]?.done);
  return nx ? btn('next puzzle', () => { closeRes(); location.hash = `#/play/${nx}`; }) : btn('classic', () => { closeRes(); location.hash = '#/classic'; });
}
const closeRes = () => { const d = $('#resDlg'); if (d.open) d.close(); };
function resultDialog(p, pr) {
  const dlg = $('#resDlg'), body = $('#resBody');
  const text = shareText(p, pr);
  const big = h('pre', { class: 'bigscore', style: null, text: bigText(`${pr.best}%`) });
  big.style.fontSize = '10px';
  const s = pr.stats;
  const global = API_OFF
    ? h('p', { class: 'muted small', text: 'global board is offline on this mirror.' })
    : pr.statsErr ? h('p', { class: 'muted small', text: pr.statsErr === 'puzzle not open yet' ? 'this door is not open worldwide yet, so it is not on the global board.' : `global board unavailable (${pr.statsErr}). your score is saved on this device.` })
    : !s ? h('p', { class: 'loading small', text: 'syncing with the global board' })
      : h('div', {},
        h('p', { class: 'small', html: null }, h('b', { text: `${s.players}` }), ` players · avg ${s.avg}% · ${s.perfect} perfect`, s.you ? h('span', { class: 'acc2', text: ` · you beat ${s.you.beat}%` }) : ''),
        histEl(s, pr.best),
        s.top && s.top.length ? h('div', { class: 'tbl' }, h('div', { class: 'acc', text: 'shortest perfect solutions' }), ...s.top.slice(0, 5).map((r, i) => h('div', { text: `${i + 1}. ${r.nick.padEnd(16)} ${String(r.chars).padStart(4)} chars  ${r.runs} runs` }))) : '');
  const inner = h('div', {},
    h('div', { class: 'res-grid' },
      h('div', {},
        h('div', { class: 'scorebox' }, big, h('div', {}, h('div', { class: 'tier', text: tierName(pr.best, p.festive) }), runsEl(pr.runs, p.festive))),
        h('pre', { class: 'share-pre', text: text }),
        h('div', { class: 'row' }, btn('SHARE', () => doShare(text), { primary: true }), nextLink(p), btn('close', () => dlg.close()))),
      h('div', {}, h('p', { class: 'acc', text: '# global' }), global,
        pr.best < 100 && p.hint ? h('p', { class: 'hint', text: `hint for next time: ${p.hint}` }) : '',
        h('details', { class: 'peek' }, h('summary', { text: 'peek at the reference solution' }), h('pre', { text: p.src.replace(/^\(x, y(, W, H(, P)?)?\) =>\s*/, 'draw = (x, y) => ') })))));
  body.replaceChildren(win(p.kind === 'advent' ? `DOOR ${pad2(p.n)} · RESULT` : 'RESULT', inner, { cls: 'solid hot', right: p.title }));
  if (!dlg.open) dlg.showModal();
}

/* ================================================================== */
/*  STUDIO (free roam)                                                 */
/* ================================================================== */
const SIZES = [[24, 10], [32, 12], [40, 16], [48, 20], [64, 24], [64, 32]];
const STUDIO_START = `// free roam: draw anything, then share it to the gallery
function draw(x, y) {
  const cx = W / 2, cy = H / 2
  const d = hypot((x - cx) / 2, y - cy)
  return ' .:-=+*#%@'[floor(d) % 10]
}
`;
function studioView() {
  const festive = seasonal();
  setTheme(festive, true); setNav('studio', 'studio');
  const st = store.studio;
  st.code ||= STUDIO_START; st.size ||= 2;
  const [W0, H0] = SIZES[st.size];
  let size = [W0, H0], rows = Array(H0).fill(' '.repeat(W0));
  const canvasBox = h('div');
  const sizeSel = h('select', { 'aria-label': 'Canvas size', onchange: () => { st.size = +sizeSel.value; size = SIZES[st.size]; save(); run(); } },
    ...SIZES.map(([w, hh], i) => h('option', { value: i, text: `${w} x ${hh}` })));
  sizeSel.value = st.size;
  const ed = codeEditor(st.code, { onRun: () => run(), onChange: (v) => { st.code = v; save(); } });
  const out = h('div', { class: 'stdout' });
  const log = (s, cls = '') => { out.append(h('div', { class: cls, text: s })); while (out.childNodes.length > 30) out.firstChild.remove(); out.scrollTop = out.scrollHeight; };
  const title = h('input', { maxlength: 40, placeholder: 'title', 'aria-label': 'Title', value: st.title || '' });
  const nick = h('input', { maxlength: 16, placeholder: 'your name (optional)', 'aria-label': 'Name', value: store.nick || '' });
  title.addEventListener('input', () => { st.title = title.value; save(); });
  nick.addEventListener('input', () => { store.nick = nick.value.replace(/[^A-Za-z0-9_-]/g, ''); save(); });
  const pubBtn = btn('PUBLISH', () => publish(), { title: 'Share to the community gallery' });
  const runBtn = btn('RUN', () => run(), { primary: true });
  const edWin = win('STUDIO.JS', [ed.box, ed.syms, h('div', { class: 'actions' }, runBtn, h('span', { class: 'muted small', text: 'size' }), sizeSel)], { cls: 'flex', right: 'free roam' });
  const pubWin = win('PUBLISH', [h('div', { class: 'row' }, title, nick, pubBtn), out], { cls: 'pubwin', right: API_OFF ? 'gallery offline here' : 'gallery is public' });
  const cWin = win('CANVAS', canvasBox, { right: `${size[0]}x${size[1]}` });
  main.replaceChildren(h('div', { class: 'play studio' },
    h('div', { class: 'ghead' }, h('div', {}, h('div', { class: 'path' }, h('b', { text: '~/studio' }), ' · free roam'), h('h1', { text: 'Code anything' })), h('span', { class: 'muted small', text: 'remix, run, share' })),
    h('div', { class: 'left' }, cWin, h('div')), h('div', { class: 'right' }, edWin, pubWin)));
  let setY = null;
  let busy = false;
  async function run() {
    if (busy) return; busy = true;
    const r = await runCode(ed.ta.value, size[0], size[1]);
    (r.logs || []).forEach((l) => log(l));
    if (!r.ok) log(`error: ${r.error}`, 'err');
    rows = r.rows && r.rows.length === size[1] ? r.rows : Array(size[1]).fill(' '.repeat(size[0]));
    cWin.querySelector('.wr').textContent = `${size[0]}x${size[1]}`;
    const g = gridEl(rows, { cls: 'target', tint: festive });
    if (!setY) setY = fitInto(canvasBox, g, size[0], size[1]);
    else { setY(g); canvasBox.dispatchEvent(new Event('x')); }
    // refit for size change
    const f = Math.max(4, Math.min(22, canvasBox.clientWidth / (size[0] * CH_RATIO + 0.5), canvasBox.clientHeight / (size[1] * 1.15 + 0.2)));
    g.style.setProperty('--cell', `${f.toFixed(1)}px`);
    log(`ran in ${r.ms ?? '?'}ms`, r.ok ? 'ok' : 'err');
    busy = false;
  }
  async function publish() {
    if (API_OFF) return toast('the gallery is offline on this mirror');
    if (!title.value.trim()) return toast('add a title first');
    pubBtn.disabled = true;
    const res = await api('gallery', { player: store.player, w: size[0], h: size[1], output: rows, code: ed.ta.value, title: title.value, nick: store.nick || '' });
    pubBtn.disabled = false;
    if (!res) return toast('could not reach the server');
    if (res.error) return toast(res.error);
    toast('published!'); location.hash = `#/art/${res.id}`;
  }
  requestAnimationFrame(run);
}

/* ================================================================== */
/*  GALLERY                                                            */
/* ================================================================== */
function artCard(a) {
  const box = h('div');
  box.style.height = '120px';
  const liked = store.likes[a.id];
  const likeB = btn(`♥ ${a.likes}`, async () => {
    const r = await api(`gallery/${a.id}/like`, { player: store.player });
    if (r && !r.error) { store.likes[a.id] = 1; save(); likeB.querySelector('.bl').textContent = `♥ ${r.likes}`; likeB.classList.add('liked'); }
  }, { cls: `small ${liked ? 'liked' : ''}` });
  const card = win(a.title, [box, h('div', { class: 'meta' }, h('span', { class: 'muted', text: `by ${a.nick}` }), h('span', { class: 'acts' }, likeB, btn('view', null, { href: `#/art/${a.id}`, cls: 'small' })))], { cls: 'art', right: `${a.w}x${a.h}` });
  requestAnimationFrame(() => fitInto(box, gridEl(a.output, { cls: 'target' }), a.w, a.h, { max: 9, min: 2 }));
  return card;
}
async function galleryView(sort = 'new') {
  const festive = seasonal();
  setTheme(festive, true); setNav('gallery', 'gallery'); setStatus('community gallery');
  const list = h('div', { class: 'gallery' }, h('p', { class: 'loading', text: 'loading' }));
  const tabs = h('div', { class: 'row' }, btn('new', () => (location.hash = '#/gallery'), { cls: sort === 'new' ? 'on' : '' }), btn('top 30d', () => (location.hash = '#/gallery/top'), { cls: sort === 'top' ? 'on' : '' }), btn('make one', null, { href: '#/studio', primary: true }));
  const w = win('GALLERY', list, { cls: 'scroll', right: 'made by players' });
  w.style.flex = '1';
  main.replaceChildren(h('div', { class: 'page' }, tabs, w));
  const res = await api(`gallery?sort=${sort}`);
  if (!res || res.error) { list.replaceChildren(h('p', { class: 'muted', text: API_OFF ? 'The community gallery is offline on this mirror. The studio still works.' : 'Could not load the gallery. Try again in a moment.' })); return; }
  if (!res.items.length) { list.replaceChildren(h('p', { class: 'muted', text: 'Nothing here yet. Be the first: open the studio and publish something.' })); return; }
  list.replaceChildren(...res.items.map(artCard));
}
async function artView(id) {
  const festive = seasonal();
  setTheme(festive, true); setNav('gallery', `art-${id}`);
  main.replaceChildren(h('p', { class: 'loading', text: 'loading' }));
  const a = await api(`gallery/${id}`);
  if (!a || a.error) return notFound();
  setStatus(`${a.title} by ${a.nick}`);
  const box = h('div'); box.style.height = '100%';
  const likeB = btn(`♥ ${a.likes}`, async () => {
    const r = await api(`gallery/${a.id}/like`, { player: store.player });
    if (r && !r.error) { store.likes[a.id] = 1; save(); likeB.querySelector('.bl').textContent = `♥ ${r.likes}`; likeB.classList.add('liked'); }
  }, { cls: store.likes[a.id] ? 'liked' : '' });
  const rep = btn('report', async () => {
    const reason = prompt('What is wrong with this art? (sent to moderators)');
    if (reason == null) return;
    const r = await api(`gallery/${a.id}/report`, { player: store.player, reason });
    toast(r && !r.error ? 'reported. thank you.' : 'could not report');
  });
  const remix = btn('remix in studio', () => { store.studio.code = a.code; const i = SIZES.findIndex(([w, hh]) => w === a.w && hh === a.h); if (i >= 0) store.studio.size = i; save(); location.hash = '#/studio'; });
  main.replaceChildren(h('div', { class: 'page' },
    h('div', { class: 'row' }, btn('back', null, { href: '#/gallery' }), likeB, remix, rep, h('span', { class: 'muted small', text: `by ${a.nick} · ${new Date(a.created).toLocaleDateString()}` })),
    (() => { const w = win(a.title, box, { right: `${a.w}x${a.h}` }); w.style.flex = '1'; return w; })(),
    h('details', { class: 'peek' }, h('summary', { text: 'view code (it never runs unless you remix it)' }), h('pre', { text: a.code }))));
  requestAnimationFrame(() => fitInto(box, gridEl(a.output, { cls: 'target', tint: festive }), a.w, a.h));
}

/* ================================================================== */
/*  STATS                                                              */
/* ================================================================== */
function statsView() {
  const festive = seasonal();
  setTheme(festive, true); setNav('stats', 'stats');
  const st = streaks();
  setStatus(`player ${store.player.slice(0, 6)} · ${store.nick || 'anon'}`);
  const cell = (v, k) => h('div', {}, h('pre', { class: 'v', text: bigText(String(v)) }), h('div', { class: 'k', text: k }));
  const top = win('STATS', h('div', { class: 'bigstats' }, cell(st.played, 'played'), cell(st.solved, 'solved'), cell(st.perfect, 'perfect'), cell(st.cur, 'streak'), cell(st.best, 'best streak')), { right: 'stored on this device' });
  top.style.gridColumn = '1 / -1';
  const adv = h('div', { class: 'hist' }, ...ADVENT.map((d) => {
    const pr = store.progress[adventId(d.n)];
    const open = doorOpen(d.n);
    return h('div', { class: pr?.best === 100 ? 'me' : '', text: `${pad2(d.n)} ${d.title.padEnd(18).slice(0, 18)} ${open ? `${bar(pr?.best || 0, 12)} ${String(pr?.best || 0).padStart(3)}%${pr?.done ? '' : pr?.runs?.length ? ' ..' : ''}` : '░ locked'}` });
  }));
  const hist = Object.entries(store.progress).filter(([id, p]) => id.startsWith('daily') && p.runs.length).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const daily = h('div', { class: 'hist' }, ...(hist.length ? hist.map(([id, p]) => { const q = getPuzzle(id); return h('div', { text: `${q.date} ${q.tier.padEnd(6)} ${p.runs.map((v) => tile(v, false)).join('')} ${p.best}%` }); }) : [h('div', { class: 'muted', text: 'no classic puzzles played yet' })]));
  const nickIn = h('input', { maxlength: 16, value: store.nick || '', placeholder: 'leaderboard name', 'aria-label': 'Leaderboard name' });
  nickIn.addEventListener('change', () => { store.nick = nickIn.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16); nickIn.value = store.nick; save(); toast('name saved'); });
  const advW = win('ADVENT', adv, { cls: 'scroll', right: `${ADVENT.filter((d) => store.progress[adventId(d.n)]?.done).length}/25` });
  const dayW = win('CLASSIC', [daily, h('label', { class: 'field' }, h('span', { class: 'acc', text: '> leaderboard name' }), nickIn)], { cls: 'scroll', right: 'history' });
  main.replaceChildren(h('div', { class: 'stats' }, top, advW, dayW));
}

function notFound() {
  setTheme(seasonal(), true); setNav('', '404');
  main.replaceChildren(h('div', { class: 'page center' }, win('404', [h('pre', { class: 'acc', text: bigText('404') }), h('p', { text: 'bash: no such picture or directory' }), btn('home', null, { href: '#/', primary: true })], { cls: 'solid' })));
}

/* ================================================================== */
/*  router                                                             */
/* ================================================================== */
function route() {
  cleanup.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); cleanup = [];
  closeRes();
  const hash = location.hash.replace(/^#\/?/, '');
  const [a, b] = hash.split('/');
  setMode('NORMAL');
  if (!a) seasonal() || today() <= `${ADVENT_YEAR}-12-31` ? adventHome() : classicHome();
  else if (a === 'advent') adventHome();
  else if (a === 'classic') classicHome();
  else if (a === 'play' && b) playView(b);
  else if (a === 'studio') studioView();
  else if (a === 'gallery') galleryView(b === 'top' ? 'top' : 'new');
  else if (a === 'art' && /^\d+$/.test(b || '')) artView(b);
  else if (a === 'stats') statsView();
  else notFound();
  main.scrollTop = 0;
}

addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const go = { 1: '#/', 2: '#/classic', 3: '#/studio', 4: '#/gallery', 5: '#/stats' }[e.key];
  if (go) { location.hash = go; e.preventDefault(); }
  else if (e.key === '?') { openHelp(); e.preventDefault(); }
});

function openHelp() {
  $('#nickInput').value = store.nick || '';
  $('#helpDlg').showModal();
}

/* ================================================================== */
/*  start                                                              */
/* ================================================================== */
(async function start() {
  measureRatio();
  $('#host').textContent = 'advent';
  plasma = startPlasma($('#plasma'));
  setTheme(seasonal(), false);
  $('#helpBtn').addEventListener('click', openHelp);
  $('#helpDlg').addEventListener('close', () => {
    const v = $('#nickInput').value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16);
    store.nick = v; store.seenHelp = 1; save();
  });
  $('#resDlg').addEventListener('click', (e) => { if (e.target.id === 'resDlg') e.target.close(); });
  addEventListener('hashchange', route);
  await boot();
  route();
  if (!store.seenHelp) setTimeout(openHelp, 400);
})();
