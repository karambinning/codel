// Codel: the daily ASCII code puzzle. Single-page app, hash routes, every view fits one screen.
import { h, win, btn, bigText, bar, typeInto, decode, countUp } from './ui.js?v=20261207zl';
import { startPlasma, compileFormula } from './bg.js?v=20261207zl';
import { MAX_RUNS, MAX_CODE, STUDIO_MAX_CODE, renderRef, renderFrames, scoreFrames, score, diff, countChars, codeScore, tile, tierName, TIERS_FESTIVE, TIERS_STANDARD } from './engine.js?v=20261207zl';
import { ADVENT, ADVENT_YEAR, getPuzzle, doorOpenDate, isAdvent, ymd, CAMPAIGN, CHAPTERS, SEASON, campaignId, LESSONS, lessonId, TIERS, TIER_NAME } from './puzzles.js?v=20261207zl';
import { BIT, ITEMS, item, TYPE_NAMES, TYPE_ONE, BADGES, BADGE_BITS, CLEAR, cleared, levelOpen, lessonDone, lessonOpen, earnedBadges, wallet, owns, shopFor, rarityOf, isStarter, lastSeen, nextSeen, nextDrop, FREE_BELOW, puzzleBits } from './meta.js?v=20261207zl';
import { NEWS } from './news.js?v=20261207zl';
import { FEATURED, featuredById } from './featured.js?v=20261207zl';
import { music } from './music.js?v=20261207zl';
import { weekKey, themeFor } from './weekly.js?v=20261207zl';
import { BOOK, SNIPPETS, RECIPES } from './codebook.js?v=20261207zl';
import { ERAS, HITS } from './history.js?v=20261207zl';
import { DEEP } from './history-deep.js?v=20261207zl';
import { TRY } from './tryit.js?v=20261207zl';
import { encodeWall, decodeWall } from './wall.js?v=20261207zl';
import { cleanAvatar, isClean, AV_MAX } from './clean.js?v=20261207zl';

/* ================================================================== */
/*  state                                                              */
/* ================================================================== */
const KEY = 'codel:v1';
const store = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
  s.progress ||= {}; s.likes ||= {}; s.studio ||= {}; s.challenges ||= {};
  // public friend id for versus (the player id stays private: it signs results)
  if (!/^[a-z0-9]{10}$/.test(s.fid || '')) s.fid = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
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
function runCode(code, W, H, frames = 1) {
  const limit = frames > 1 ? 6000 : 1500; // an animated (mega) puzzle draws every frame, so it gets longer
  return new Promise((resolve) => {
    const t0 = performance.now();
    let w;
    try { w = new Worker('js/runner.js'); } catch (e) { return resolve({ ok: false, error: 'could not start sandbox', rows: [], logs: [] }); }
    const kill = setTimeout(() => { w.terminate(); resolve({ ok: false, error: `timed out after ${limit / 1000}s (infinite loop?)`, rows: Array(H).fill(' '.repeat(W)), logs: [], ms: limit }); }, limit);
    w.onmessage = (e) => { clearTimeout(kill); w.terminate(); resolve({ ...e.data, ms: Math.round(performance.now() - t0) }); };
    w.onerror = (e) => { e.preventDefault(); clearTimeout(kill); w.terminate(); resolve({ ok: false, error: e.message || 'syntax error', rows: Array(H).fill(' '.repeat(W)), logs: [] }); };
    w.postMessage({ code, W, H, frames });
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

const CTHEMES = [['signal', '#00d4ff'], ['amber', '#ffb000'], ['phosphor', '#33ff66'], ['synth', '#ff4fd8'], ['mono', '#e0e4e8'], ['custom', null]];
const customHex = () => (/^#[0-9a-f]{6}$/i.test(store.customColor || '') ? store.customColor : '#ff7a2f');
const hexRgb = (hx) => [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16));
/** Colour the whole interface from one colour (custom theme and shop themes). null = back to the stylesheet. */
function applyCustom(hex) {
  const st = document.body.style, keys = ['--acc', '--acc2', '--frame', '--dim', '--glow'];
  if (!hex) return keys.forEach((k) => st.removeProperty(k));
  const [r, g, b] = hexRgb(hex), mix = (k, base) => [r, g, b].map((v) => Math.round(v * k + base * (1 - k)));
  st.setProperty('--acc', hex);
  st.setProperty('--acc2', `rgb(${mix(.55, 255)})`);
  st.setProperty('--frame', `rgb(${mix(.8, 0)})`);
  st.setProperty('--dim', `rgb(${mix(.28, 8)})`);
  st.setProperty('--glow', `0 0 4px rgba(${r},${g},${b},.7), 0 0 14px rgba(${r},${g},${b},.28)`);
}
/** Rewards state, worked out fresh from progress (cheap). */
function rewards() { const badges = earnedBadges(store, streaks()); return { badges, w: wallet(store, badges), has: (id) => owns(store, badges, id) }; }
const shopTheme = (k) => ITEMS.find((i) => i.type === 'theme' && i.name === k);
/** Themes this player can pick: the five free ones, any bought in the shop, then custom. */
function themeList() {
  const R = rewards();
  return [...CTHEMES.filter(([k]) => k !== 'custom'), ...ITEMS.filter((i) => i.type === 'theme' && R.has(i.id)).map((i) => [i.name, i.hex]), ['custom', null]];
}
const ctheme = () => {
  const k = store.ctheme;
  if (CTHEMES.some(([c]) => c === k)) return k;
  const t = shopTheme(k);
  return t && rewards().has(t.id) ? k : 'signal';
};
/** The song for this screen: the player's pick if they have one, otherwise christmas or classic. */
function songFor(festive) {
  const pick = store.song && store.song !== 'auto' ? ITEMS.find((i) => i.type === 'song' && i.song === store.song) : null;
  return pick && rewards().has(pick.id) ? pick.song : festive ? 'xmas' : 'classic';
}
function setTheme(festive, inner) {
  document.body.classList.toggle('xmas', !!festive);
  const ct = ctheme(), inline = festive ? null : ct === 'custom' ? customHex() : shopTheme(ct)?.hex || null;
  document.body.dataset.ct = festive ? '' : ct;
  applyCustom(inline);
  document.body.classList.toggle('inner', !!inner);
  plasma && plasma.setFestive(!!festive, inline ? 'custom' : ct, hexRgb(inline || customHex()));
  music.setSong(songFor(festive));
  $('meta[name="theme-color"]').setAttribute('content', festive ? '#07100a' : '#03060a');
  document.querySelectorAll('.ctheme button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === ctheme())));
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
function fitInto(box, grid, w, h, { max = 22, min = 1 } = {}) {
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

/**
 * Loop the frames of an animated picture through a fitInto setter, about 7 frames a second.
 * With reduced motion it holds still on frame 1; a click or Enter on the box steps a frame either way.
 * Returns a stop function.
 */
function playFrames(set, els, box, ms = 140) {
  let f = 0, id = 0;
  set(els[0]);
  if (els.length < 2) return () => {};
  const step = () => { f = (f + 1) % els.length; set(els[f]); };
  if (box) {
    box.tabIndex = 0; box.title = `animated: ${els.length} frames · click to step`;
    box.onclick = step; box.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } };
  }
  if (!reduceMo()) id = setInterval(() => { if (!document.hidden) step(); }, ms);
  const stop = () => { clearInterval(id); if (box) { box.onclick = null; box.onkeydown = null; } };
  onCleanup(stop);
  return stop;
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

// Refuse to run inside someone else's frame (GitHub Pages cannot send frame-ancestors, so do it here).
function framedByOthers() {
  if (window.top === window.self) return false;
  try { return window.top.location.origin !== location.origin; } catch (e) { return true; }
}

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
      `mount /classic ......... ${TIERS.length} dailies`,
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
    if (!p.done || p.assisted || /^(s1|learn)-/.test(id)) continue; // old hand-painted solves and campaign levels do not build streaks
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
    // measure the real tree at 10px, then scale it to fill the box (no upper cap, so big screens get a big tree)
    tree.style.setProperty('--door', '10px'); tree.style.setProperty('--tgap', '2.5px');
    const leg = box.querySelector('.cal-legend'), lh = leg ? leg.offsetHeight + 6 : 18;
    const f = Math.max(5, 10 * Math.min(bw / tree.scrollWidth, (box.clientHeight - lh) / tree.scrollHeight) * .97);
    tree.style.setProperty('--door', `${f.toFixed(2)}px`);
    // a tall, narrow box: spread the rows out so the tree fills the height too (keeps its shape; rows at most 4 lines apart)
    const gaps = tree.children.length - 1, base = f * 0.25;
    tree.style.setProperty('--tgap', `${base}px`);
    const spare = box.clientHeight - lh - tree.scrollHeight;
    tree.style.setProperty('--tgap', `${(base + Math.max(0, Math.min(f * 4, (spare * .97) / gaps))).toFixed(2)}px`);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); onCleanup(() => ro.disconnect());
  fit();
}

/* ---------- hero side panel: icon tiles, news log, community pulse ---------- */
const TILES = [
  { key: 'gallery', label: 'gallery', art: '▚▞▚', href: '#/gallery' },
  { key: 'zen', label: 'zen', art: '~≈~', href: '#/zen' },
  { key: 'campaign', label: 'campaign', art: '>>>', href: '#/campaign', locked: true },
  { key: 'learn', label: 'learn', art: '{ }', href: '#/learn', locked: true },
  { key: 'versus', label: 'versus', art: '<×>', href: '#/versus' },
  { key: 'stats', label: 'stats', art: '▁▃▇', href: '#/stats' },
  { key: 'history', label: 'history', art: '1→0', href: '#/history' },
  { key: 'help', label: 'help', art: ' ? ', action: () => openHelp() },
  { key: 'share', label: 'share', art: '<·>', action: () => doShare(`Codel: the daily ASCII code puzzle. ${location.origin}${location.pathname}`) },
];
function tilesEl() {
  return h('nav', { class: 'tiles', 'aria-label': 'More' }, ...TILES.map((t) => {
    // locked tiles: same icon in yellow with a padlock shackle on top; they still open so people can look inside
    const inner = [h('pre', { class: 'tart', 'aria-hidden': 'true', text: t.locked ? ` ╭─╮\n┌┴─┴┐\n│${t.art}│\n└───┘` : `┌───┐\n│${t.art}│\n└───┘` }), h('span', { class: 'tlab', text: t.label })];
    return t.href
      ? h('a', { class: `tile ${t.locked ? 'locked' : ''}`, href: t.href, title: t.locked ? `${t.label}: coming soon, have a look inside` : t.label, 'aria-label': t.locked ? `${t.label} (coming soon)` : null }, ...inner)
      : h('button', { class: 'tile', type: 'button', onclick: t.action, title: t.label }, ...inner);
  }));
}
function newsEl() {
  const body = h('div', { class: 'newslog' }, ...NEWS.slice(0, 7).map((n) =>
    h('div', { class: 'nl' }, h('span', { class: 'nd', text: n.date.slice(5).replace('-', '/') }), ' ', h('span', { class: `nt t-${n.tag}`, text: n.tag.padEnd(5) }), ' ', h('span', { text: n.text }))));
  return win('NEWS.LOG', body, { cls: 'news', right: 'updates' });
}
function pulseEl(puzzleId) {
  const [wt] = themeFor(weekKey(today()));
  const el = h('div', { class: 'pulse' }, h('span', { class: 'dotlive', text: '●' }), ' ', h('span', { class: 'ptxt', text: API_OFF ? 'community: share what you make in the studio' : 'community: syncing' }),
    ' · ', h('a', { href: '#/gallery/week', text: `this week: "${wt}"` }));
  if (!API_OFF) {
    Promise.all([puzzleId ? api(`stats?puzzle=${puzzleId}`) : null, api('gallery?sort=new')]).then(([s, g]) => {
      const parts = [];
      if (s && !s.error) parts.push(`${s.players} played today`);
      const a = g && !g.error && g.items && g.items[0];
      el.querySelector('.ptxt').replaceChildren(document.createTextNode(`community: ${parts.join(' · ')}${parts.length && a ? ' · ' : ''}`), a ? h('a', { href: `#/art/${a.id}`, text: `new: "${a.title}" by ${byName(a)}` }) : (parts.length ? '' : 'be the first to publish'));
    });
  }
  return el;
}
// Horizontal is the layout. ?layout=v shows the vertical one for that visit only (never saved).
const homeCls = () => `home ${new URLSearchParams(location.search).get('layout') === 'v' ? 'vert' : ''}`;

function themePicker() {
  const el = h('div', { class: 'ctheme', role: 'group', 'aria-label': 'Colour theme' }, h('span', { class: 'muted', text: 'theme ' }),
    ...themeList().map(([k, c]) => {
      const b = h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(k === ctheme()), title: k === 'custom' ? 'pick your own colour' : `${k} theme` }, h('span', { class: 'sw', text: '█' }), k);
      b.querySelector('.sw').style.color = c || customHex();
      const pick = () => { store.ctheme = k; save(); swapTheme(() => setTheme(false, document.body.classList.contains('inner'))); };
      if (k === 'custom') {
        // your own colour: the system colour picker, then everything (logo, buttons, background) follows it
        const inp = h('input', { type: 'color', class: 'cpick', value: customHex(), 'aria-label': 'Custom theme colour', tabindex: '-1' });
        inp.addEventListener('input', () => { store.customColor = inp.value; b.querySelector('.sw').style.color = inp.value; pick(); });
        b.addEventListener('click', () => { pick(); inp.click(); });
        b.append(inp);
      } else b.addEventListener('click', () => { pick(); toast(`${k} theme`); });
      return b;
    }));
  return el;
}
function heroEl({ festive, tagline, sub, primary, extra = [], stat, puzzleId }) {
  const hero = h('div', { class: 'hero' });
  const logoBox = h('div', { class: 'logobox' });
  const logo = logoEl(festive);
  logoBox.append(logo);
  const tag = h('p', { class: 'tagline acc2' });
  const cd = h('pre', { class: 'countdown', 'aria-label': 'time until the next puzzle' });
  const mainCol = h('div', { class: 'hero-main' }, logoBox, tag, h('p', { class: 'sub-tag', text: sub }),
    h('div', { class: 'muted small', text: festive ? 'next door opens in' : 'new puzzles in' }), cd,
    h('div', { class: 'row center' }, primary, ...extra),
    stat ? h('div', { class: 'stat-line', text: stat }) : '');
  const side = h('div', { class: 'hero-side' }, tilesEl(), newsEl(), pulseEl(puzzleId), festive ? '' : themePicker());
  hero.append(mainCol, side);
  countdownTo(cd);
  const stop = typeInto(tag, tagline, { cps: 40 }); onCleanup(stop);
  requestAnimationFrame(() => fitLogo(logo, logoBox));
  return hero;
}

/* ================================================================== */
/*  LEARN: locked until public release                                 */
/* ================================================================== */
const LOCK_ART = `      .-""-.
     / .--. \\
    / /    \\ \\
    | |    | |
    | |.-""-.|
   ///\`.::::.\`\\
  ||| ::/  \\:: ;
  ||; ::\\__/:: ;
   \\\\\\ '::::' /
    \`=':-..-'\``;
const LESSON_ICONS = ['###', '---', '| |', '+-+', '#.#'];
const CAMPAIGN_OPEN = false; // season 1 is paused: chapters 1-6 are written, 7-10 wait in campaign-drafts/

function learnView() {
  setTheme(false, true); setNav('learn', 'learn'); setStatus('learn · locked · 5 beta lessons open');
  const tracks = [['01', 'first light'], ['02', 'shapes'], ['03', 'patterns'], ['04', 'motion'], ['05', 'play']];
  const done = LESSONS.filter((c) => lessonDone(store, c.n)).length;
  const icons = h('nav', { class: 'tiles lessons', 'aria-label': 'Beta lessons' }, ...LESSONS.map((c, i) => {
    const open = lessonOpen(store, c.n), ok = lessonDone(store, c.n);
    const inner = [h('pre', { class: 'tart', 'aria-hidden': 'true', text: `┌───┐\n│${LESSON_ICONS[i]}│\n└───┘` }), h('span', { class: 'tlab', text: `${c.n}. ${c.title}` }), h('span', { class: `tstate ${ok ? 'acc3' : open ? 'acc' : 'muted'}`, text: ok ? '✓ done' : open ? '▶ start' : '· locked' })];
    return open ? h('a', { class: `tile ${ok ? 'done' : ''}`, href: `#/play/${lessonId(c.n)}`, title: c.title }, ...inner) : h('div', { class: 'tile locked', title: 'finish the lesson before it first' }, ...inner);
  }));
  main.replaceChildren(h('div', { class: 'page center learn' }, win('LEARN.SH', [
    h('pre', { class: 'acc3 lockart', text: LOCK_ART, 'aria-hidden': 'true' }),
    h('p', { class: 'acc', text: '> learn mode is locked' }),
    h('p', { text: 'Learn to code one picture at a time: short lessons that end in something you drew yourself.' }),
    h('pre', { class: 'ref', text: tracks.map(([n, a2]) => `${n}  ${a2.padEnd(12)} ░░░░░░ locked`).join('\n') }),
    h('p', { class: 'acc2', text: `# beta: try the first 5 lessons now  (${done}/5)` }),
    icons,
    h('p', { class: 'muted small', text: `never coded? start with lesson 1. +15 ${BIT} each.` }),
  ], { cls: 'solid', right: 'locked · beta' })));
}

/** Season 1 is on its way: a release countdown, and the level list as scrambled, locked text (nothing final leaks). */
const CAMPAIGN_RELEASE = '2026-12-16';
const GLITCH = '!@#$%&*<>/\\|=+?~^0123456789ABCDEFXZ░▒▓';
function glitchText(n, seed) {
  let s = '', v = seed * 7919 + 13;
  for (let i = 0; i < n; i++) { v = (v * 1103515245 + 12345) & 0x7fffffff; s += GLITCH[v % GLITCH.length]; }
  return s;
}
function campaignLocked() {
  setTheme(false, true); setNav('campaign', 'campaign');
  const rel = new Date(`${CAMPAIGN_RELEASE}T00:00:00`);
  const clock = h('pre', { class: 'countdown camp-cd', 'aria-live': 'off' });
  const left = h('p', { class: 'acc2 small' });
  const tick = () => {
    const s = Math.max(0, Math.floor((rel - Date.now()) / 1000)), d = Math.floor(s / 86400);
    const t = `${String(d).padStart(2, '0')}:${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    clock.textContent = bigText(t);
    clock.setAttribute('aria-label', s ? `${d} days, ${Math.floor(s / 3600) % 24} hours, ${Math.floor(s / 60) % 60} minutes until season 1` : 'season 1 is unlocking');
    left.textContent = s ? 'days : hours : mins : secs' : 'season 1 is unlocking: watch the news log';
    setStatus(s ? `campaign · season 1 in ${d}d ${Math.floor(s / 3600) % 24}h` : 'campaign · unlocking');
  };
  tick();
  // ten chapters, ten levels each: names and numbers scrambled, re-scrambling a few cells at a time
  const lines = Array.from({ length: 10 }, (_, i) => ({ el: h('div', { class: 'gl-row' }), seed: i + 1, len: 8 + (i * 3) % 5 }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frameN = 0;
  const paint = () => {
    frameN++;
    lines.forEach((L, i) => {
      const k = reduce ? L.seed : L.seed + (Math.random() < .35 ? frameN : 0);
      L.el.replaceChildren(
        h('span', { class: 'cm-n', text: `${glitchText(3, k + 50)} ` }),
        h('span', { class: 'gl-name', text: glitchText(L.len, k).padEnd(13) }),
        h('span', { class: 'cm-lock', text: '░'.repeat(10) }),
        h('span', { class: 'muted', text: ' locked' }));
    });
  };
  paint();
  const iv = setInterval(() => { if (document.hidden) return; tick(); if (!reduce) paint(); }, reduce ? 1000 : 140); onCleanup(() => clearInterval(iv));
  const list = h('div', { class: 'glitch', 'aria-label': 'Season 1 chapters: locked until release' }, ...lines.map((L) => L.el));
  main.replaceChildren(h('div', { class: 'page center learn camp-lock' }, win('CAMPAIGN.SH', [
    h('p', { class: 'acc', text: '> season 1 unlocks in' }),
    clock, left,
    h('p', {}, h('b', { text: '16 december 2026' }), '. a campaign of real coding puzzles: chapters, bosses and gear to earn.'),
    list,
    h('p', { class: 'muted small', text: 'levels are still encrypted. the news log will say when they decode.' }),
    h('div', { class: 'row center' }, btn('play today', null, { href: '#/', primary: true }), btn('versus', null, { href: '#/versus' }), btn('studio', null, { href: '#/studio' })),
  ], { cls: 'solid', right: `release ${CAMPAIGN_RELEASE}` })));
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
    puzzleId: doorOpen(target) ? adventId(target) : null,
  });
  const calBox = h('div', { style: null });
  calBox.style.cssText = '';
  const cal = win('ADVENT.SH', calBox, { cls: 'calwin', right: `dec ${ADVENT_YEAR}`, foot: 'one door a day · 6 runs each' });
  calBox.style.width = '100%'; calBox.style.height = '100%';
  main.replaceChildren(h('div', { class: homeCls() }, hero, cal));
  requestAnimationFrame(() => fitTree(calBox));
}

/* ================================================================== */
/*  CLASSIC HOME: the true daily Codel, 3 puzzles, cyan                */
/* ================================================================== */
function classicIds(t = today()) { return TIERS.map((_, k) => `daily-${t}-${k + 1}`); }

function classicHome() {
  setTheme(false, false); setNav('classic', 'classic'); setMode('NORMAL');
  const t = today();
  const ids = classicIds(t).filter((id) => getPuzzle(id));
  const st = streaks();
  const doneN = ids.filter((id) => store.progress[id]?.done).length;
  setStatus(`daily ${t} · ${doneN}/${ids.length} solved · streak ${st.cur}`);
  const first = ids.find((id) => !store.progress[id]?.done) || ids[0];
  const hero = heroEl({
    festive: false,
    tagline: 'code the picture. three a day, plus a bonus.',
    sub: `classic · ${t} · ${TIERS.map((k) => TIER_NAME[k]).join(' / ')}`,
    primary: first ? btn('PLAY TODAY', null, { href: `#/play/${first}`, primary: true }) : btn('STUDIO', null, { href: '#/studio', primary: true }),
    extra: seasonal() ? [btn('advent', null, { href: '#/' }), btn('studio', null, { href: '#/studio' })] : [btn('studio', null, { href: '#/studio' })],
    stat: `streak ${st.cur}  ·  best ${st.best}  ·  today ${doneN}/${ids.length}`,
    puzzleId: ids[0],
  });
  const cards = h('div', { class: 'dailies' });
  if (!ids.length) cards.append(win('DAILY', h('p', { class: 'muted', text: 'Daily puzzles start on launch day.' })));
  ids.forEach((id, i) => {
    const p = getPuzzle(id), pr = store.progress[id];
    const art = h('div', { class: 'art' });
    const N = ids.length * 3, mega = p.tier === 'mega';
    const lv = h('div', { class: `lvl tier-${p.tier}` }, h('span', { class: 'on', text: '█'.repeat((i + 1) * 3) }), h('span', { class: 'off', text: '░'.repeat(N - (i + 1) * 3) }), ` ${p.tierName.toUpperCase()}`);
    const label = pr?.done ? 'REVIEW' : pr?.runs?.length ? 'CONTINUE' : 'PLAY';
    const info = h('div', { class: 'dinfo' },
      lv,
      h('div', { class: 'desc', text: p.desc }),
      h('div', { class: 'meta2', text: `${p.w} x ${p.h} · ${pr?.done ? `best ${pr.best}%` : pr?.runs?.length ? `${pr.runs.length}/${MAX_RUNS} runs` : 'unplayed'}` }),
      h('span', { class: `abtn ${pr?.done ? '' : 'pri'}`, 'aria-hidden': 'true' }, h('span', { class: 'bb', text: '[ ' }), h('span', { class: 'bl', text: label }), h('span', { class: 'bb', text: ' ]' })));
    // the whole terminal window is the link: click anywhere on it to play
    const card = win(mega ? `BONUS · ${p.title}` : `${i + 1}/${ids.length - (ids.length > 3 ? 1 : 0)} ${p.title}`, [art, info], { cls: `daily dlink ${mega ? 'mega' : ''}`, right: pr?.done ? `${tile(pr.best, false)} ${pr.best}%` : p.tierName, tag: 'a' });
    card.href = `#/play/${id}`; card.setAttribute('aria-label', `${label} ${p.tierName}: ${p.title}`);
    cards.append(card);
    requestAnimationFrame(() => {
      const els = renderFrames(p).map((r) => gridEl(r, { cls: 'target', tint: true }));
      playFrames(fitInto(art, els[0], p.w, p.h, { max: 12 }), els, null, 180);
    });
  });
  main.replaceChildren(h('div', { class: homeCls() }, hero, cards));
}

/* ================================================================== */
/*  PLAY                                                               */
/* ================================================================== */
function starter(p) {
  const wrap = (t) => t.replace(/(.{1,70})(\s|$)/g, '$1\n// ').trim().replace(/\/\/$/, '').trim();
  if (p.kind === 'versus') return `// versus · round ${p.round} · "${p.title}" by ${p.from.n || 'a friend'}   ${p.w} x ${p.h}
// they made this in ${p.made} chars. your budget: ${p.budget}. 80% wins the round.
function draw(x, y) {
  return ' '
}
`;
  if (p.kind === 'lesson') return `// Lesson ${p.n} · ${p.title}   ${p.w} x ${p.h}
// ${wrap(p.lesson)}
function draw(x, y) {
  return ' '
}
`;
  if (p.kind === 'campaign') return `// Level ${p.n}${p.boss ? ' · BOSS' : ''} · ${p.title}   ${p.w} x ${p.h}
// ${wrap(p.lesson)}${p.budget ? `\n// budget: ${p.budget} chars (spaces and comments are free)` : ''}
${p.given ? `${p.given}\n\n` : ''}function draw(x, y) {
  return ' '
}
`;
  return `// ${p.kind === 'advent' ? `Door ${p.n} · ${p.title}` : `${p.title} (${p.tierName})`}   ${p.w} x ${p.h}
// return one character for every cell, ' ' = empty${p.budget ? `
// budget: ${p.budget} chars (spaces and comments are free)` : ''}${p.frames ? `
// ANIMATED: ${p.frames} frames. t goes 0 → ${p.frames - 1}/${p.frames}; every frame is scored` : ''}
function draw(x, y${p.frames ? ', t' : ''}) {
  return ' '
}
`;
}

/** Saved code that still starts with an old starter header (a puzzle that grew, e.g. the bonus went 80x32 → 100x40
    and 8 → 12 frames) gets the current header; the player's own code below it is kept as it is. */
function freshHeader(p, code) {
  const m = /^\/\/ .*?(\d+) x (\d+)\n((?:\/\/.*\n)*)/.exec(code);
  if (!m) return code;
  const stale = +m[1] !== p.w || +m[2] !== p.h || (p.frames && !m[3].includes(`${p.frames} frames`));
  if (!stale) return code;
  const head = /^((?:\/\/.*\n)+)/.exec(starter(p))[1];
  return head + code.slice(m[0].length);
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
  const p = /^vs-/.test(id) ? vsPuzzle(id) : getPuzzle(id);
  if (!p) return notFound();
  const festive = p.festive;
  setTheme(festive, true);
  const camp = p.kind === 'campaign', lesson = p.kind === 'lesson', vsP = p.kind === 'versus';
  setNav(p.kind === 'advent' ? 'advent' : camp ? 'campaign' : lesson ? 'learn' : vsP ? 'versus' : 'classic', p.kind === 'advent' ? `door-${pad2(p.n)}` : camp ? `level-${p.n}` : lesson ? `lesson-${p.n}` : vsP ? `vs-${p.from.n || 'friend'}` : `daily-${p.tierName}`);
  if (camp && !CAMPAIGN_OPEN && !(LOCAL && new URLSearchParams(location.search).has('campaign'))) return campaignLocked();
  if ((camp && !levelOpen(store, p.n)) || (lesson && !lessonOpen(store, p.n))) {
    setStatus('locked');
    main.replaceChildren(h('div', { class: 'page center' },
      win('LOCKED', [h('p', { text: `Clear ${camp ? 'level' : 'lesson'} ${p.n - 1} first (${CLEAR}% or better).` }), btn(camp ? 'back to the campaign' : 'back to learn', null, { href: camp ? '#/campaign' : '#/learn', primary: true })], { cls: 'solid' })));
    return;
  }
  if (p.date > today()) {
    setStatus('locked');
    main.replaceChildren(h('div', { class: 'page center', style: null },
      win('LOCKED', [h('pre', { class: 'acc3', text: bigText(p.date.slice(5).replace('-', '/')) }), h('p', { text: `This door opens on ${p.date}. No peeking!` }), btn('back to the calendar', null, { href: '#/', primary: true })], { cls: 'solid' })));
    return;
  }
  const tFrames = renderFrames(p), target = tFrames[0], anim = tFrames.length > 1;
  const pr = prog(id);
  if (!pr.code) pr.code = starter(p);
  else pr.code = freshHeader(p, pr.code);
  // the no-code draw mode is gone: every picture is made with code. Old saves still load:
  // painted cells are dropped (they used to stay on YOURS after going back to code), and an
  // unfinished hand-painted attempt starts fresh so its runs count again.
  if ('drawMode' in pr || 'paint' in pr) { delete pr.drawMode; delete pr.paint; }
  if (pr.assisted && !pr.done) { pr.assisted = false; pr.runs = []; pr.best = 0; pr.bestRows = null; pr.bestCode = ''; }
  save();
  const finished = () => pr.done;

  // --- header
  const runsBox = h('div');
  const head = h('div', { class: 'ghead' },
    h('div', { style: null },
      h('div', { class: 'path', html: null }, h('b', { text: p.kind === 'advent' ? `~/advent/door-${pad2(p.n)}` : camp ? `~/campaign/s1/level-${String(p.n).padStart(3, '0')}` : lesson ? `~/learn/lesson-${p.n}` : vsP ? `~/versus/${p.from.n || 'friend'}/round-${p.round}` : `~/classic/${p.date}/${p.tierName}` }), ` · ${p.w}x${p.h}`),
      h('h1', { text: p.kind === 'advent' ? `${pad2(p.n)} · ${p.title}` : camp ? `level ${p.n}${p.boss ? ' · boss' : ''} · ${p.title}` : lesson ? `lesson ${p.n} · ${p.title}` : vsP ? `${p.from.n || 'a friend'}: ${p.title}` : p.title })),
    runsBox);

  // --- target + yours
  const tBox = h('div'), yBox = h('div');
  const tWin = win('TARGET', tBox, { right: anim ? `${p.w}x${p.h} · ${tFrames.length} frames` : `${p.w}x${p.h}`, foot: "· = empty: return ' '" });
  const yWin = win('YOURS', yBox, { right: '' });
  const blank = Array(p.h).fill(' '.repeat(p.w));
  let setY = null, stopY = () => {}, bestFrames = null;
  const showYours = (rows, marks) => { stopY(); setY(gridEl(rows, { marks })); };
  /** An animated run: loop every frame, each coloured by how it matches that frame of the target. */
  const showYoursAnim = (frames) => { stopY(); stopY = playFrames(setY, frames.map((r, f) => gridEl(r, { marks: diff(tFrames[f], r) })), yBox); };

  // --- score: two traffic-light lamps (visual, code)
  const vLamp = lamp('visual accuracy'), cLamp = lamp('code accuracy');
  const tierTxt = h('span', { class: 'tier' });
  const tiers = h('div', { class: 'tiers', text: (festive ? TIERS_FESTIVE : TIERS_STANDARD).slice().reverse().map(([m, n]) => n.toLowerCase()).join(' > ') });
  const codeTxt = h('div', { class: 'small muted codeacc' });
  const scoreWin = win('SCORE', h('div', { class: 'lamps' }, vLamp.el, cLamp.el, h('div', { class: 'small' }, tierTxt), codeTxt, tiers), { right: 'your best run' });
  const paintCode = () => {
    const c = codePct(p, pr), par = parOf(p);
    cLamp.set(pr.runs.length && c != null ? c : null);
    codeTxt.textContent = pr.runs.length && c != null ? codeLine(p, pr) : `par ${par || '?'} chars · fewer runs is better`;
  };
  const paintScore = (pct, animate) => {
    if (!pr.runs.length && !pr.best) vLamp.set(null); else if (animate) tweenLamp(vLamp, pct); else vLamp.set(pct);
    tierTxt.textContent = pr.runs.length ? tierName(pct, festive) : 'NO RUNS YET';
    paintCode();
  };

  // --- editor
  const charTxt = (v) => { const n = countChars(v); return p.budget ? `${n} / ${p.budget} chars` : `${n} chars`; };
  const ed = codeEditor(pr.code, { onRun: () => run(), onChange: (v) => { pr.code = v; save(); charsEl.textContent = charTxt(v); charsEl.classList.toggle('over', !!p.budget && countChars(v) > p.budget); } });
  const charsEl = h('span', { class: 'muted small chars', text: charTxt(pr.code) });
  const runBtn = btn('RUN', () => run(), { primary: true, title: 'Run (Ctrl/Cmd + Enter)' });
  const finBtn = btn('SUBMIT BEST', () => finish(true), { title: 'Lock in your best run now' });
  const resBtn = btn('results', () => showResult(), { title: 'Open the result screen again' });
  const nextBtn = btn('next ▶', () => { const t = nextTarget(p); location.hash = t.href; }, { primary: true, title: 'Go on (N)' });
  const nKey = (e) => {
    if (e.key !== 'n' && e.key !== 'N') return;
    if (e.target.closest?.('textarea, input, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]') || !finished()) return;
    e.preventDefault(); location.hash = nextTarget(p).href;
  };
  addEventListener('keydown', nKey); onCleanup(() => removeEventListener('keydown', nKey));
  const hintBtn = btn('hint', () => { log(`hint: ${p.hint || 'Look at which cells are inked. Find the rule.'}`, 'you'); }, {});
  const resetBtn = btn('reset', () => { ed.set(starter(p)); pr.code = ed.ta.value; save(); toast('code reset to the starter'); }, {});
  const studioBtn = btn('studio', () => openInStudio(ed.ta.value, p.w, p.h, `your ${p.title} code`), { title: 'Take this code to the studio: no runs, no budget, no score, just make it' });
  const actions = h('div', { class: 'actions' }, nextBtn, runBtn, finBtn, resBtn, p.hint ? hintBtn : '', resetBtn, studioBtn, h('span', { style: null }), charsEl);
  const edWin = win('DRAW.JS', [ed.box, ed.syms, actions], { cls: 'flex', right: '⌘/ctrl + enter = run' });

  // --- stdout
  const out = h('div', { class: 'stdout', 'aria-live': 'polite' });
  const log = (s, cls = '') => { out.append(h('div', { class: cls, text: s })); while (out.childNodes.length > 40) out.firstChild.remove(); out.scrollTop = out.scrollHeight; };
  const stdWin = win('STDOUT', out, { cls: 'stdwin' });
  if (p.lesson) { log(`${camp ? `level ${p.n}${p.boss ? ' (boss)' : ''}` : `lesson ${p.n}`}: ${p.lesson}`, 'you'); log(`${CLEAR}% or better opens the next ${camp ? 'level' : 'lesson'}.${p.budget ? ` budget: ${p.budget} chars, so find the rule.` : ''}`); }

  const left = h('div', { class: 'left' }, h('div', { class: 'boards' }, tWin, yWin), scoreWin);
  const right = h('div', { class: 'right' }, edWin, stdWin);
  main.replaceChildren(h('div', { class: 'play' }, head, left, right));

  const refresh = () => {
    runsBox.replaceChildren(runsEl(pr.runs, festive));
    finBtn.classList.toggle('hidden', finished() || !pr.runs.length);
    resBtn.classList.toggle('hidden', !finished());
    nextBtn.classList.toggle('hidden', !finished());
    if (finished()) nextBtn.querySelector('.bl').textContent = nextTarget(p).label;
    runBtn.classList.toggle('pri', !finished());
    const left = MAX_RUNS - pr.runs.length;
    runBtn.querySelector('.bl').textContent = finished() ? 'RUN (practice)' : `RUN ${left}/${MAX_RUNS}`;
    setStatus(`${p.label} · ${finished() ? `done · best ${pr.best}%` : `${left} runs left`} · ${countChars(ed.ta.value)} chars`);
  };

  requestAnimationFrame(() => {
    const tEls = tFrames.map((r) => gridEl(r, { cls: 'target', tint: true }));
    playFrames(fitInto(tBox, tEls[0], p.w, p.h), tEls, anim ? tBox : null);
    setY = fitInto(yBox, gridEl(blank, { tint: true }), p.w, p.h);
    if (pr.bestRows) showYours(pr.bestRows, diff(target, pr.bestRows));
  });
  paintScore(pr.best || 0, false);
  refresh();
  log(`$ codel open ${id}`, 'you');
  log(finished() ? `already finished: best ${pr.best}%. runs now are practice.` : `${MAX_RUNS} runs. your best run is your score.`);
  if (anim) log(`this one moves: draw(x, y, t) runs for ${tFrames.length} frames, t = 0, ${1 / tFrames.length} ... ${(tFrames.length - 1) / tFrames.length}. your score is the average over every frame.`);
  if (!pr.runs.length && !finished() && matchMedia('(min-width: 761px)').matches) setTimeout(() => { ed.ta.focus(); const i = ed.ta.value.indexOf("return ' '"); if (i > 0) ed.ta.setSelectionRange(i + 7, i + 10); }, 60);

  let busy = false;
  async function run() {
    if (busy) return;
    const code = ed.ta.value;
    if (code.length > MAX_CODE) return toast(`code is over ${MAX_CODE} chars`);
    if (overBudget(p, code)) log(camp || lesson ? `over the ${p.budget} char budget by ${countChars(code) - p.budget}: this run is practice. get under the budget to clear the level.` : `over the ${p.budget} char budget by ${countChars(code) - p.budget}: it still runs, but code accuracy is capped at 50%. find the pattern to get it under.`);
    busy = true; runBtn.disabled = true; setMode('RUN');
    log(`$ node draw.js`, 'you');
    const r = await runCode(code, p.w, p.h, tFrames.length);
    (r.logs || []).forEach((l) => log(l));
    if (!r.ok) log(`error: ${r.error}`, 'err');
    const rows = (r.rows && r.rows.length === p.h) ? r.rows : blank;
    const frames = anim ? (Array.isArray(r.frames) && r.frames.length === tFrames.length && r.frames.every((g) => g && g.length === p.h) ? r.frames : tFrames.map(() => rows)) : [rows];
    const pct = anim ? scoreFrames(tFrames, frames) : score(target, rows);
    // campaign levels are about fitting the budget: over it, a run is free practice and doesn't count
    const practice = finished() || ((camp || lesson) && overBudget(p, code));
    if (!practice) {
      pr.runs.push(pct);
      if (pct >= pr.best || !pr.bestRows) { pr.best = Math.max(pr.best, pct); pr.bestRows = rows; pr.bestCode = code; bestFrames = anim ? frames : null; }
    }
    save();
    // decode the output into the "yours" window, then colour it by match
    const g = gridEl(rows);
    setY(g);
    await decode([...g.querySelectorAll('.gr')], rows, 480);
    if (anim) showYoursAnim(frames); else showYours(rows, diff(target, rows));
    paintScore(pr.best, true); // the panel always shows your best run (visual and code from the same run); this run is in the log
    const runC = capBudget(p, code, codeScore({ chars: countChars(code), par: parOf(p), runs: practice ? 1 : pr.runs.length, visual: pct }));
    log(`visual ${pct}%  ${tierName(pct, festive)}  ·  code ${runC}% (${countChars(code)} chars${parOf(p) ? ` / par ${parOf(p)}` : ''})  (${r.ms ?? '?'}ms)${practice ? '  [practice]' : ''}`, pct === 100 ? 'ok' : '');
    busy = false; runBtn.disabled = false; setMode(document.activeElement === ed.ta ? 'INSERT' : 'NORMAL');
    if (!practice && (pct === 100 || pr.runs.length >= MAX_RUNS)) await finish(false);
    else refresh();
  }

  async function finish(ask) {
    if (p.kind === 'versus') { pr.done = true; pr.day = today(); save(); refresh(); vsScored(p, pr.best); return showResult(); }
    if (camp || lesson) { pr.done = true; pr.day = today(); save(); refresh(); return showResult(); } // campaign is played on this device
    if (finished()) return showResult();
    if (ask && !confirm(`Lock in your best run (${pr.best}%)? You won't be able to improve it.`)) return;
    pr.done = true; pr.day = today(); pr.chars = pr.best === 100 ? countChars(pr.bestCode || '') : 0;
    save(); refresh();
    log(`submitted: visual ${pr.best}% · code ${codePct(p, pr) ?? '--'}% in ${pr.runs.length} runs`, 'ok');
    pr.stats = null; pr.statsErr = null;
    showResult();
    // an animated puzzle sends every frame. Frames aren't saved (too big for the device), so re-run the best code if needed
    let output = pr.bestRows || blank;
    if (anim) output = bestFrames || ((await runCode(pr.bestCode || '', p.w, p.h, tFrames.length)).frames) || tFrames.map(() => output);
    const res = await api('result', { puzzle: id, player: store.player, output, runs: pr.runs.length, code: pr.bestCode || '', nick: store.nick || '' });
    if (res && !res.error) { pr.stats = res.stats; pr.statsErr = null; if (res.streak) store.srvStreak = res.streak; }
    else { pr.statsErr = res ? res.error : 'offline'; if (res) log(`server: ${res.error}`, 'err'); }
    save();
    if ($('#resDlg').open) showResult();
  }

  function showResult() { resultDialog(p, pr); }
  onCleanup(() => { pr.code = ed.ta.value; save(); });
}

/* ---------- traffic lights: every score reads red (low) · amber (getting there) · green (clears) · glowing green (perfect) ---------- */
const TL_WORD = { red: 'low', amber: 'getting there', green: 'clear', perfect: 'perfect' };
const tlOf = (v) => (v == null ? 'none' : v >= 100 ? 'perfect' : v >= CLEAR ? 'green' : v >= 50 ? 'amber' : 'red');
const reduceMo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A score as three ascii lamps ( ● ● ● ), the number, a ▮▮▮▯▯ meter and a word, so colour is never the only signal. */
function lamp(label, size = '') {
  const lights = h('span', { class: 'tlights', 'aria-hidden': 'true' }, ...['r', 'a', 'g'].map((k) => h('span', { class: `tl tl${k}`, text: '●' })));
  const num = h('b', { class: 'tlnum' }), meter = h('span', { class: 'tlmeter', 'aria-hidden': 'true' }), word = h('span', { class: 'tlword' });
  const el = h('div', { class: `lamp ${size}`, role: 'img' }, h('div', { class: 'tlhead' }, lights, h('span', { text: label })), h('div', { class: 'tlrow' }, num, meter, word));
  const set = (v) => {
    const c = tlOf(v), n = v == null ? 0 : Math.max(0, Math.min(10, Math.round(v / 10)));
    el.className = `lamp ${size} tl-${c}`;
    num.textContent = v == null ? '--' : `${v}%`;
    meter.textContent = '▮'.repeat(n) + '▯'.repeat(10 - n);
    word.textContent = v == null ? 'no runs yet' : TL_WORD[c];
    el.setAttribute('aria-label', v == null ? `${label}: no score yet` : `${label} ${v}%: ${c === 'perfect' ? 'green, perfect' : `${c}, ${TL_WORD[c]}`}`);
  };
  set(null);
  return { el, set };
}
/** Count a lamp up to its score (the lamps change colour as it climbs). Resolves when done or skipped. */
function tweenLamp(l, to, ms = 700, skipped = () => false) {
  if (to == null) { l.set(null); return Promise.resolve(); }
  if (reduceMo() || skipped()) { l.set(to); return Promise.resolve(); }
  return new Promise((res) => {
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      if (skipped() || k >= 1) { l.set(to); return res(); }
      l.set(Math.round(to * (1 - Math.pow(1 - k, 3))));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- the two scores: visual accuracy (how right the picture is) and code accuracy (how well it is made) ---------- */
/** Par: the character count to beat. The reference solution, or in versus the friend's own code. */
const parOf = (p) => (p.kind === 'versus' ? +p.made || 0 : p.src ? countChars(p.src) : 0);
/** Code accuracy of the best run, or null for old hand-painted solves (they had no code). */
/** Over a puzzle's budget, code still runs and is scored for the picture: only code accuracy is capped, at 50%. */
const overBudget = (p, code) => !!p.budget && countChars(code || '') > p.budget;
const capBudget = (p, code, c) => (overBudget(p, code) ? Math.min(c, 50) : c);
const codePct = (p, pr) => (pr.assisted ? null : capBudget(p, pr.bestCode, codeScore({ chars: countChars(pr.bestCode || ''), par: parOf(p), runs: pr.runs.length, visual: pr.best })));
const codeLine = (p, pr) => {
  const c = codePct(p, pr), n = countChars(pr.bestCode || ''), par = parOf(p);
  if (c == null) return 'code accuracy: none (solved by hand before draw mode was retired)';
  return `${n} chars${par ? ` vs par ${par}` : ''} · ${pr.runs.length} run${pr.runs.length === 1 ? '' : 's'}`;
};

/* ---------- result dialog ---------- */
function shareText(p, pr) {
  const tiles = pr.runs.map((v) => tile(v, p.festive)).join('');
  const name = p.kind === 'advent' ? `Codel 🎄 Door ${p.n}` : p.kind === 'campaign' ? `Codel season 1 · level ${p.n}` : p.kind === 'lesson' ? `Codel learn · lesson ${p.n}` : `Codel ${p.date} ${p.tierName}`;
  const c = codePct(p, pr), n = countChars(pr.bestCode || '');
  return `${name} · ${tierName(pr.best, p.festive)}\n${tiles} visual ${pr.best}% · code ${c ?? '--'}%\n${pr.runs.length}/${MAX_RUNS} runs${n ? ` · ${n} chars` : ''}\n${location.origin}${location.pathname}`;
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
/** Where "next" goes from a puzzle: the next lesson, level, door or tier, or back to its list. */
function nextTarget(p) {
  if (p.kind === 'campaign') { const nx = CAMPAIGN.find((c) => c.n === p.n + 1); return nx && levelOpen(store, nx.n) ? { label: `level ${nx.n} ▶`, href: `#/play/${campaignId(nx.n)}` } : { label: 'campaign ▶', href: '#/campaign' }; }
  if (p.kind === 'lesson') { const nx = LESSONS.find((c) => c.n === p.n + 1); return nx && lessonOpen(store, nx.n) ? { label: `lesson ${nx.n} ▶`, href: `#/play/${lessonId(nx.n)}` } : { label: 'learn ▶', href: '#/learn' }; }
  if (p.kind === 'advent') {
    const nx = ADVENT.find((d) => d.n > p.n && doorOpen(d.n) && !store.progress[adventId(d.n)]?.done) || ADVENT.find((d) => doorOpen(d.n) && !store.progress[adventId(d.n)]?.done);
    return nx ? { label: `door ${nx.n} ▶`, href: `#/play/${adventId(nx.n)}` } : { label: 'calendar ▶', href: '#/' };
  }
  if (p.kind === 'versus') return { label: 'friends ▶', href: '#/versus/friends' };
  const nx = classicIds(p.date).find((id) => id !== p.id && !store.progress[id]?.done);
  return nx ? { label: `${getPuzzle(nx)?.tierName || 'next'} ▶`, href: `#/play/${nx}` } : { label: 'classic ▶', href: '#/classic' };
}
function nextLink(p) { const t = nextTarget(p); return btn(t.label, () => { closeRes(); location.hash = t.href; }, { primary: true, title: 'Next (N)' }); }
const closeRes = () => { const d = $('#resDlg'); if (d.open) d.close(); };
function challengeUrl(p, pr) {
  const nick = (store.nick || 'a friend').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16) || 'friend';
  return `${location.origin}${location.pathname}#/c/${p.id}/${pr.best}/${pr.runs.length}/${nick}`;
}
/** 1 = you win, -1 = they win, 0 = tie. Higher score wins, then fewer runs. */
const vs = (a, b) => Math.sign(a.pct - b.pct) || Math.sign(b.runs - a.runs);
function versusEl(p, pr) {
  const c = store.challenges[p.id];
  if (!c) return '';
  const r = vs({ pct: pr.best, runs: pr.runs.length }, c);
  return h('p', { class: `vs ${r > 0 ? 'win' : r < 0 ? 'lose' : ''}` },
    h('b', { text: r > 0 ? 'YOU WIN' : r < 0 ? 'THEY WIN' : 'DRAW' }),
    ` · you ${pr.best}% in ${pr.runs.length} vs ${c.nick} ${c.pct}% in ${c.runs}`);
}
function resultDialog(p, pr) {
  if (p.kind === 'versus') return vsResultDialog(p, pr);
  const text = shareText(p, pr), cp = codePct(p, pr), s = pr.stats;
  const camp = p.kind === 'campaign' || p.kind === 'lesson', isLesson = p.kind === 'lesson';
  const again = () => { pr.runs = []; pr.done = false; save(); closeRes(); route(); };
  const bits = puzzleBits(p.id, pr), par = parOf(p), n = countChars(pr.bestCode || '');
  const global = camp
    ? (pr.best >= CLEAR
      ? h('div', {}, h('p', { class: 'tlt-green', text: `${isLesson ? 'lesson' : 'level'} cleared!` }),
        isLesson ? h('p', { class: 'small', text: p.n === LESSONS.length ? 'that was the last beta lesson. you are ready for the campaign!' : `lesson ${p.n + 1} is open.` })
          : p.n === 10 ? h('p', { class: 'acc2', text: 'chapter 1 cleared: arcade song, an avatar, a title and a badge unlocked. see your profile.' })
          : h('p', { class: 'small', text: p.n % 10 === 0 ? `boss beaten! chapter ${p.chapter + 1} is open.` : `level ${p.n + 1} is open.` }),
        pr.best < 100 ? btn('go for 100%', again) : '')
      : h('div', {}, h('p', { class: 'tlt-amber', text: `${CLEAR}% clears it. so close!` }), h('p', { class: 'small', text: 'read the lesson and the hint, then go again.' }), btn('try again', again, { primary: true })))
    : API_OFF
    ? h('p', { class: 'muted small', text: 'global board is offline on this mirror.' })
    : pr.statsErr ? h('p', { class: 'muted small', text: pr.statsErr === 'puzzle not open yet' ? 'this door is not open worldwide yet, so it is not on the global board.' : `global board unavailable (${pr.statsErr}). your score is saved on this device.` })
    : !s ? h('p', { class: 'loading small', text: 'syncing with the global board' })
      : h('div', {},
        h('p', { class: 'small', html: null }, h('b', { text: `${s.players}` }), ` players · avg ${s.avg}% · ${s.perfect} perfect`, s.you ? h('span', { class: 'acc2', text: ` · you beat ${s.you.beat}%` }) : ''),
        store.srvStreak ? h('p', { class: 'small acc3', text: `global streak: ${store.srvStreak.streak} day${store.srvStreak.streak === 1 ? '' : 's'} · best ${store.srvStreak.best}` }) : '',
        histEl(s, pr.best),
        s.top && s.top.length ? h('div', { class: 'tbl' }, h('div', { class: 'acc', text: 'shortest perfect solutions' }), ...s.top.slice(0, 5).map((r, i) => h('div', { text: `${i + 1}. ${r.nick.padEnd(16)} ${String(r.chars).padStart(4)} chars  ${r.runs} runs` }))) : '');
  const side = h('div', {}, h('p', { class: 'acc', text: camp ? (isLesson ? '# learn' : '# campaign') : '# global' }), global,
    pr.best < 100 && p.hint ? h('p', { class: 'hint', text: `hint for next time: ${p.hint}` }) : '',
    h('details', { class: 'peek' }, h('summary', { text: 'peek at the reference solution' }), h('pre', { text: p.src.replace(/^\(x, y(, W, H(, P)?)?\) =>\s*/, 'draw = (x, y) => ') })));
  resultTerminal({
    p, pr,
    title: p.kind === 'advent' ? `DOOR ${pad2(p.n)} · RESULT` : camp ? `${isLesson ? 'LESSON' : 'LEVEL'} ${p.n} · RESULT` : 'RESULT',
    cmd: `codel submit ${p.id}`,
    done: `run complete · ${tierName(pr.best, p.festive).toLowerCase()}`,
    scores: [['visual accuracy', pr.best], ['code accuracy', cp]],
    facts: [
      cp == null ? 'code      solved by hand before draw mode was retired' : `code      ${n} chars${par ? ` · par ${par}` : ''}${p.budget ? ` · budget ${p.budget}` : ''}`,
      `runs      ${'▮'.repeat(pr.runs.length)}${'▯'.repeat(Math.max(0, MAX_RUNS - pr.runs.length))} ${pr.runs.length}/${MAX_RUNS}`,
      `bits      +${bits} ${BIT}`,
    ],
    extra: [versusEl(p, pr), h('pre', { class: 'share-pre', text })],
    buttons: [nextLink(p), btn('share', () => doShare(text)), btn('share video', (e) => shareVideo(p, pr, e.currentTarget), { title: 'A short video of your picture being built, with both scores' }),
      camp && pr.best < 100 ? btn('try again', again) : '',
      camp ? '' : btn('challenge a friend', () => doShare(`Can you beat my ${pr.best}% visual · ${cp ?? 0}% code on ${p.kind === 'advent' ? `Codel door ${p.n}` : `today's ${p.tierName} Codel`}?\n${challengeUrl(p, pr)}`), { title: 'Send a link: they play the same picture and see your score to beat' }),
      pr.bestRows ? btn('set as wallpaper', () => wallpaperDialog({ rows: pr.bestRows, code: pr.bestCode || '', w: p.w, h: p.h, title: p.title })) : '',
      btn('close', () => closeRes())],
    side,
  });
}
/**
 * The result is a terminal that pops onto the screen: a CRT open from a line, a typed command,
 * "run complete", your picture rendering in, both scores counting up through the traffic lights,
 * the facts printing line by line, then the buttons. Any key or click skips to the end.
 * Reduced motion (or re-rendering an open result) shows the finished screen at once.
 */
function resultTerminal({ p, pr, title, cmd, done, scores, facts, extra = [], buttons, side }) {
  const dlg = $('#resDlg'), animate = !dlg.open;
  let skipped = !animate || reduceMo(), finished = false;
  const waits = [];
  const wait = (ms) => (skipped ? Promise.resolve() : new Promise((r) => { const t = setTimeout(r, ms); waits.push(() => { clearTimeout(t); r(); }); }));
  const pend = (el) => { if (el && el.classList) el.classList.add('pend'); return el; };
  const show = (el) => { if (el && el.classList && el.classList.contains('pend')) { el.classList.remove('pend'); el.classList.add('shown'); } };
  const cmdEl = h('span', { class: 'tcmd' }), cmdLine = h('div', { class: 'tline' }, h('span', { class: 'tprompt', text: '$ ' }), cmdEl, h('span', { class: 'tcur', 'aria-hidden': 'true', text: '▌' }));
  const doneLine = pend(h('div', { class: `tline tdone tlt-${tlOf(pr.best)}`, text: `> ${done}` }));
  const pic = pend(h('div', { class: 'respic' }));
  const lamps = scores.map(([label]) => lamp(label, 'big'));
  const lampLines = lamps.map((l) => pend(h('div', { class: 'tline' }, l.el)));
  const factLines = facts.map((f) => pend(h('pre', { class: 'tline tfact', text: f })));
  const extraBox = pend(h('div', {}, ...extra));
  const btnRow = pend(h('div', { class: 'row tbtns' }, ...buttons));
  const sideBox = pend(h('div', { class: 'tside' }, side || ''));
  const hint = h('div', { class: 'tskip muted small', text: 'press any key to skip' });
  const body = h('div', { class: 'res-grid term' }, h('div', {}, cmdLine, doneLine, pic, ...lampLines, ...factLines, extraBox, btnRow), sideBox);
  const rows = pr.bestRows;
  const finalPic = () => { if (rows && rows.length) fitInto(pic, gridEl(rows, { tint: true, marks: diff(renderRef(p), rows) }), p.w, p.h, { max: 12 }); };
  const finish = () => {
    if (finished) return; finished = true; skipped = true;
    waits.splice(0).forEach((f) => f());
    cmdEl.textContent = cmd; finalPic();
    lamps.forEach((l, i) => l.set(scores[i][1]));
    body.querySelectorAll('.pend').forEach(show); hint.remove();
    dlg.removeEventListener('keydown', onKey, true); dlg.removeEventListener('pointerdown', onClick, true);
    if (animate) btnRow.querySelector('.abtn.pri, .abtn')?.focus({ preventScroll: true });
  };
  const skip = () => { if (!skipped) { skipped = true; waits.splice(0).forEach((f) => f()); } };
  const onKey = (e) => { if (finished || e.key === 'Escape' || e.key === 'Tab') return; e.preventDefault(); e.stopPropagation(); skip(); };
  const onClick = (e) => { if (!finished) skip(); };
  const winEl = win(title, [body, animate && !skipped ? hint : ''], { cls: `solid hot termpop ${animate && !reduceMo() ? 'crt' : ''}`, right: p.title });
  $('#resBody').replaceChildren(winEl);
  if (!dlg.open) dlg.showModal();
  if (skipped) return finish();
  dlg.addEventListener('keydown', onKey, true); dlg.addEventListener('pointerdown', onClick, true);
  (async () => {
    await wait(380); // the CRT opens
    await new Promise((res) => { const stop = typeInto(cmdEl, cmd, { cps: 120, done: res }); waits.push(() => { stop(); res(); }); });
    await wait(160); show(doneLine);
    await wait(180); show(pic);
    if (rows && rows.length && !skipped) {
      const live = gridEl(rows.map((r) => ' '.repeat(r.length)));
      fitInto(pic, live, p.w, p.h, { max: 12 });
      await Promise.race([decode([...live.querySelectorAll('.gr')], rows, Math.min(900, 280 + rows.length * 30)), new Promise((r) => waits.push(r))]);
    }
    finalPic();
    for (let i = 0; i < lamps.length; i++) { show(lampLines[i]); await tweenLamp(lamps[i], scores[i][1], 650, () => skipped); await wait(120); }
    for (const f of factLines) { show(f); await wait(110); }
    show(extraBox); await wait(120);
    finish();
  })();
}
/* ---------- the result as a short video: the picture builds, then both scores count up ---------- */
function resultFilm(p, pr) {
  const W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { alpha: false }), rows = pr.bestRows || [], cs = getComputedStyle(document.body);
  const acc = cs.getPropertyValue('--acc').trim() || '#00d4ff', acc2 = cs.getPropertyValue('--acc2').trim() || '#ffb000', acc3 = cs.getPropertyValue('--acc3').trim() || '#33ff66';
  const font = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const cols = Math.max(1, ...rows.map((r) => r.length)), n = Math.max(1, rows.length);
  g.font = `100px ${font}`; const cw = g.measureText('M').width / 100;
  const size = Math.min((W * 0.86) / (cols * cw), (H * 0.5) / (n * 1.15)), x0 = (W - cols * cw * size) / 2, y0 = 170;
  const cp = codePct(p, pr) ?? 0, title = p.kind === 'advent' ? `door ${p.n} · ${p.title}` : p.kind === 'versus' ? `versus · ${p.title}` : `${p.title}`;
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  /** Draw frame at time t (seconds). The film is 6 seconds. */
  const frame = (t) => {
    g.fillStyle = '#04080f'; g.fillRect(0, 0, W, H);
    g.textBaseline = 'top'; g.font = `44px ${font}`; g.fillStyle = acc; g.fillText('codel', 60, 60);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `32px ${font}`; g.fillText(title.slice(0, 42), 60, 116);
    const shown = Math.floor(ease(t / 2.4) * n * cols);
    g.font = `${size}px ${font}`; g.fillStyle = acc; g.shadowColor = acc; g.shadowBlur = size * 0.35;
    rows.forEach((r, y) => { const k = Math.max(0, Math.min(cols, shown - y * cols)); if (k) g.fillText(r.slice(0, k), x0, y0 + y * size * 1.15); });
    g.shadowBlur = 0;
    const big = (label, v, col, x) => { g.font = `30px ${font}`; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(label, x, 760); g.font = `120px ${font}`; g.fillStyle = col; g.fillText(`${v}%`, x, 800); };
    big('VISUAL ACCURACY', Math.round(ease((t - 2.6) / 0.9) * pr.best), acc3, 60);
    big('CODE ACCURACY', Math.round(ease((t - 3.4) / 0.9) * cp), acc2, 580);
    if (t > 4.4) { g.font = `30px ${font}`; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(`${countChars(pr.bestCode || '')} chars · ${pr.runs.length} run${pr.runs.length === 1 ? '' : 's'} · can you beat it?`, 60, 980); }
  };
  return { canvas: c, frame, seconds: 6 };
}
async function shareVideo(p, pr, button) {
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find((t) => self.MediaRecorder && MediaRecorder.isTypeSupported(t));
  const film = resultFilm(p, pr);
  if (!type || !film.canvas.captureStream) return toast('this browser cannot make videos: share the text instead');
  const label = button && button.querySelector('.bl'); if (button) button.disabled = true;
  if (label) label.textContent = 'filming...';
  const rec = new MediaRecorder(film.canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((res) => { rec.onstop = () => res(new Blob(parts, { type: type.split(';')[0] })); });
  film.frame(0); rec.start(250);
  const t0 = performance.now();
  await new Promise((res) => { const tick = (now) => { const t = (now - t0) / 1000; film.frame(Math.min(t, film.seconds)); if (t < film.seconds + 0.4) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  rec.stop();
  const blob = await done, ext = blob.type.includes('mp4') ? 'mp4' : 'webm', name = `codel-${p.id}.${ext}`;
  if (button) button.disabled = false; if (label) label.textContent = 'share video';
  const file = new File([blob], name, { type: blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: shareText(p, pr) }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  download(blob, name); toast('video saved: check your downloads');
}

/* ================================================================== */
/*  LIVE CANVAS: sandboxed iframe + worker (see sandbox.js)            */
/* ================================================================== */
function liveCanvas({ onLog, onError, onStatus, onSize } = {}) {
  const frame = h('iframe', { class: 'live', src: 'sandbox.html', sandbox: 'allow-scripts', title: 'Live canvas', allow: 'autoplay' });
  let ready = false, queued = null, snapWait = null;
  const send = (m) => frame.contentWindow && frame.contentWindow.postMessage(m, '*');
  const onMsg = (e) => {
    if (e.source !== frame.contentWindow) return;
    const m = e.data || {};
    if (m.type === 'ready') { ready = true; if (queued) { send(queued); queued = null; } }
    else if (m.type === 'log') onLog && onLog(String(m.text).slice(0, 300));
    else if (m.type === 'error') onError && onError(String(m.text).slice(0, 300));
    else if (m.type === 'status') onStatus && onStatus(String(m.state).slice(0, 20));
    else if (m.type === 'size') onSize && onSize(Math.max(8, Math.min(160, m.w | 0)), Math.max(4, Math.min(90, m.h | 0)));
    else if (m.type === 'snap' && snapWait) { snapWait(m); snapWait = null; }
  };
  addEventListener('message', onMsg);
  onCleanup(() => removeEventListener('message', onMsg));
  return {
    el: frame,
    run(code, w, h) { const m = { type: 'run', code, w, h }; if (ready) send(m); else queued = m; },
    stop() { send({ type: 'stop' }); },
    focus() { frame.focus(); send({ type: 'focus' }); },
    snap() { return new Promise((res) => { snapWait = res; send({ type: 'snap' }); setTimeout(() => { if (snapWait) { snapWait({ rows: null }); snapWait = null; } }, 1500); }); },
  };
}

/* ================================================================== */
/*  STUDIO (free roam: full capability, sandboxed)                     */
/* ================================================================== */
const SIZES = [[40, 20], [64, 32], [80, 40], [120, 60], [160, 90]];
const EXAMPLES = {
  plasma: `// LIVE PLASMA · draw(x, y, t) runs for every cell, every frame
// return a character, or [character, colour]
function draw(x, y, t) {
  const v = sin(x / 6 + t) + sin(y / 3 - t * 1.3) + sin((x + y) / 9 + t * 0.7)
  const i = floor((v + 3) / 6 * 9)
  return [' .:-=+*#%@'[i], hsl(190 + v * 25, 100, 35 + i * 6)]
}
`,
  snake: `// SNAKE · click the canvas, then arrow keys or WASD
size(40, 20)
let snake, dir, food, score, dead, acc
function setup() {
  snake = [[20, 10], [19, 10], [18, 10]]; dir = [1, 0]
  food = [rnd(W - 2) + 1, rnd(H - 3) + 2]; score = 0; dead = false; acc = 0
}
function keydown(k) {
  k = k.toLowerCase()
  if ((k == 'arrowup' || k == 'w') && dir[1] == 0) dir = [0, -1]
  if ((k == 'arrowdown' || k == 's') && dir[1] == 0) dir = [0, 1]
  if ((k == 'arrowleft' || k == 'a') && dir[0] == 0) dir = [-1, 0]
  if ((k == 'arrowright' || k == 'd') && dir[0] == 0) dir = [1, 0]
  if (dead && k == ' ') setup()
}
function click(x, y) { // tap to steer on a phone
  const [hx, hy] = snake[0], dx = x - hx, dy = (y - hy) * 2
  if (abs(dx) > abs(dy)) { if (dir[0] == 0) dir = [sign(dx), 0] } else if (dir[1] == 0) dir = [0, sign(dy)]
  if (dead) setup()
}
function step() {
  const [hx, hy] = snake[0], nx = hx + dir[0], ny = hy + dir[1]
  if (nx < 1 || ny < 2 || nx >= W - 1 || ny >= H - 1 || snake.some(([x, y]) => x == nx && y == ny)) { dead = true; beep(110, 300); return }
  snake.unshift([nx, ny])
  if (nx == food[0] && ny == food[1]) { score++; beep(880, 60); food = [rnd(W - 2) + 1, rnd(H - 3) + 2] } else snake.pop()
}
function frame(t, dt) {
  acc += dt
  if (!dead && acc > 0.09) { acc = 0; step() }
  clear()
  box(0, 1, W, H - 1, '#1aa8d8')
  text(1, 0, 'SNAKE  score ' + score, '#f5c518')
  put(food[0], food[1], '@', '#ff3355')
  snake.forEach(([x, y], i) => put(x, y, i ? 'o' : 'O', i ? '#3ef08a' : '#e6f6ff'))
  if (dead) text(W / 2 - 10, H / 2, ' GAME OVER · space ', '#ff3355')
}
`,
  starfield: `// WARP · the pixel layer (ctx, PW x PH) under an ASCII overlay
const stars = Array.from({ length: 320 }, () => [rand(-1, 1), rand(-1, 1), rand(0.1, 1)])
function frame(t, dt) {
  ctx.fillStyle = 'rgba(4, 8, 15, 0.35)'; ctx.fillRect(0, 0, PW, PH)
  for (const s of stars) {
    s[2] -= dt * 0.3
    if (s[2] < 0.05) { s[0] = rand(-1, 1); s[1] = rand(-1, 1); s[2] = 1 }
    const x = PW / 2 + s[0] / s[2] * PW / 2, y = PH / 2 + s[1] / s[2] * PH / 2, r = (1 - s[2]) * 5
    ctx.fillStyle = hsl(195, 100, 55 + (1 - s[2]) * 45); ctx.fillRect(x, y, r, r)
  }
  clear(); box(1, 1, 22, 3, '#1aa8d8'); text(3, 2, 'WARP ' + String(floor(t * 37) % 1000).padStart(3, '0') + ' ly/s', '#f5c518')
}
`,
  paint: `// PAINT · drag on the canvas. keys 1-4 change colour, c clears
let col = '#00d4ff'
function frame() {
  if (mouse.down) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc((mouse.x + 0.5) * 8, (mouse.y + 0.5) * 16, 10, 0, TAU); ctx.fill() }
  clear(); box(0, 0, W, H, '#1f3654', 'PAINT · 1-4 colour · c clear')
}
function keydown(k) {
  col = { 1: '#00d4ff', 2: '#f5c518', 3: '#ff3355', 4: '#e6f6ff' }[k] || col
  if (k == 'c') clearPixels()
}
`,
  rings: `// CLASSIC · return a character for every cell (a still picture)
function draw(x, y) {
  const d = hypot((x - W / 2) / 2, y - H / 2)
  return ' .:-=+*#%@'[floor(d) % 10]
}
`,
};

/* ---------- the CODE BOOK: every function and control, recipes and snippets (content in codebook.js) ---------- */
/** Keep the last 10 versions of studio code that a recipe or example replaced. A new key: store.studio is untouched. */
function backupStudio(code) {
  if (!code || !code.trim() || Object.values(EXAMPLES).includes(code) || RECIPES.some((r) => r.code === code)) return false;
  const list = (store.studioBackups ||= []);
  if (list[0] && list[0].code === code) return false;
  list.unshift({ t: Date.now(), code: code.slice(0, STUDIO_MAX_CODE) }); list.length = Math.min(list.length, 10); save();
  return true;
}
let cbState = { tab: 'functions', q: '' };
function codeBook(ed, run) {
  const body = h('div', { class: 'cbook' });
  const search = h('input', { class: 'zin', placeholder: 'search: jump, colour, sound, snow…', 'aria-label': 'Search the code book', value: cbState.q, spellcheck: 'false' });
  const tabs = h('div', { class: 'vstabs', role: 'tablist' });
  const close = () => $('#resDlg').close();
  const fnsIn = (code) => new Set([...code.matchAll(/function\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  const insert = (code) => {
    const clash = [...fnsIn(code)].filter((f) => fnsIn(ed.ta.value).has(f));
    const ta = ed.ta, a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a;
    const pre = a > 0 && ta.value[a - 1] !== '\n' ? '\n' : '';
    ta.setRangeText(pre + code, a, b, 'end'); ta.dispatchEvent(new Event('input')); close(); ta.focus();
    toast(clash.length ? `inserted. your code already had ${clash.map((f) => f + '()').join(', ')}: merge the two, or use "try it alone"` : 'inserted at your cursor: press RUN');
  };
  const load = (code, what) => {
    const saved = backupStudio(ed.ta.value);
    ed.set(code); ed.ta.dispatchEvent(new Event('input')); close(); run();
    toast(saved ? `${what} loaded. your old code is safe: code book > my code` : `${what} loaded`);
  };
  const copy = async (code) => { try { await navigator.clipboard.writeText(code); toast('copied'); } catch (e) { toast('select the code and copy it'); } };
  const codeBox = (code, acts) => h('div', { class: 'cbex' }, h('pre', { class: 'ref', text: code }), h('div', { class: 'row' }, ...acts));
  const match = (...t) => !cbState.q || t.join(' ').toLowerCase().includes(cbState.q.toLowerCase());
  function draw() {
    tabs.replaceChildren(...[['functions', 'functions + controls'], ['recipes', 'recipes'], ['snippets', 'snippets'], ['mine', 'my code']].map(([k, l]) => {
      const b = btn(l, () => { cbState.tab = k; draw(); }); b.classList.toggle('on', cbState.tab === k); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(cbState.tab === k)); return b;
    }));
    const out = [];
    if (cbState.tab === 'functions') {
      for (const sec of BOOK) {
        const items = sec.items.filter((it) => match(sec.name, it.sig, it.what, it.ex || ''));
        if (!items.length) continue;
        out.push(h('h3', { class: 'cbsec', text: `# ${sec.name}` }), h('p', { class: 'muted small', text: sec.blurb }));
        for (const it of items) out.push(h('div', { class: 'cbitem' }, h('div', { class: 'acc', text: it.sig }), h('div', { class: 'small', text: it.what }),
          it.ex ? codeBox(it.ex, [btn('insert', () => insert(it.ex + '\n'), { cls: 'small' }), btn('copy', () => copy(it.ex), { cls: 'small' })]) : ''));
      }
    } else if (cbState.tab === 'recipes') {
      out.push(h('p', { class: 'small', text: 'whole programs. load one, press RUN, then change the numbers and see what happens. your current code is saved first.' }));
      for (const r of RECIPES.filter((r) => match(r.name, r.what, r.level))) out.push(h('div', { class: 'cbitem' },
        h('div', {}, h('b', { class: 'acc', text: r.name }), h('span', { class: `muted small lvl-${r.level}`, text: `  · ${r.level}` })), h('div', { class: 'small', text: r.what }),
        h('details', {}, h('summary', { class: 'small', text: 'see the code' }), h('pre', { class: 'ref', text: r.code })),
        h('div', { class: 'row' }, btn('load + run', () => load(r.code, r.name), { primary: true, cls: 'small' }), btn('copy', () => copy(r.code), { cls: 'small' }))));
    } else if (cbState.tab === 'snippets') {
      out.push(h('p', { class: 'small', text: 'pieces that drop into your own code at the cursor. each one also works on its own: "try it alone".' }));
      for (const sn of SNIPPETS.filter((sn) => match(sn.name, sn.tags, sn.code))) out.push(h('div', { class: 'cbitem' }, h('b', { class: 'acc', text: sn.name }), h('span', { class: 'muted small', text: `  ${sn.tags}` }),
        codeBox(sn.code, [btn('insert', () => insert(sn.code), { cls: 'small' }), btn('try it alone', () => load(sn.code, sn.name), { cls: 'small' }), btn('copy', () => copy(sn.code), { cls: 'small' })])));
    } else {
      const list = store.studioBackups || [];
      out.push(h('p', { class: 'small', text: 'when a recipe or example replaces your code, the old version is kept here (the last 10).' }));
      if (!list.length) out.push(h('p', { class: 'muted', text: 'nothing here yet: your code has never been replaced.' }));
      list.forEach((b, i) => out.push(h('div', { class: 'cbitem' }, h('div', { class: 'acc', text: `${new Date(b.t).toLocaleString()} · ${b.code.split('\n').length} lines` }),
        h('pre', { class: 'ref', text: b.code.split('\n').slice(0, 6).join('\n') + (b.code.split('\n').length > 6 ? '\n…' : '') }),
        h('div', { class: 'row' }, btn('restore', () => { const code = b.code; store.studioBackups.splice(i, 1); load(code, 'your code'); }, { primary: true, cls: 'small' }), btn('copy', () => copy(b.code), { cls: 'small' })))));
    }
    if (!out.length) out.push(h('p', { class: 'muted', text: 'nothing matches. try another word.' }));
    body.replaceChildren(...out);
  }
  search.addEventListener('input', () => { cbState.q = search.value.trim(); draw(); });
  draw();
  $('#resBody').replaceChildren(win('CODE BOOK', [h('p', { class: 'small', text: 'everything the studio can do, like a controls screen. insert puts code at your cursor; nothing here can break your game.' }),
    h('div', { class: 'zrow' }, search), tabs, body, h('div', { class: 'row' }, btn('close', close, { primary: true }))], { cls: 'solid', right: 'esc to close' }));
  $('#resDlg').showModal(); search.focus();
}

function studioView() {
  const festive = seasonal();
  setTheme(false, true); setNav('studio', 'studio');
  const st = store.studio;
  if (!st.v2) { st.v2 = 1; if (!st.code || st.code.includes('free roam: draw anything')) st.code = EXAMPLES.plasma; st.size = 1; }
  st.size = Math.min(SIZES.length - 1, st.size ?? 1);
  let size = SIZES[st.size].slice(), status = 'idle';
  const out = h('div', { class: 'stdout' });
  const log = (s, cls = '') => { out.append(h('div', { class: cls, text: s })); while (out.childNodes.length > 60) out.firstChild.remove(); out.scrollTop = out.scrollHeight; };
  const live = liveCanvas({
    onLog: (s) => log(s),
    onError: (s) => { log(`error: ${s}`, 'err'); setStatus('studio · error'); },
    onStatus: (s) => { status = s; setStatus(`studio · ${s}`); if (s === 'done') log('done (still picture)', 'ok'); if (s === 'hung') log('stopped a hung script', 'err'); },
    onSize: (w, hh) => { size = [w, hh]; cWin.querySelector('.wr').textContent = `${w}x${hh}`; const i = SIZES.findIndex(([a, b]) => a === w && b === hh); if (i >= 0) sizeSel.value = i; },
  });
  const sizeSel = h('select', { 'aria-label': 'Default grid size', onchange: () => { st.size = +sizeSel.value; size = SIZES[st.size].slice(); save(); run(); } },
    ...SIZES.map(([w, hh], i) => h('option', { value: i, text: `${w} x ${hh}` })));
  sizeSel.value = st.size;
  const exSel = h('select', { 'aria-label': 'Load an example', onchange: () => { if (!exSel.value) return; backupStudio(ed.ta.value); ed.set(EXAMPLES[exSel.value]); st.code = ed.ta.value; save(); exSel.value = ''; run(); } },
    h('option', { value: '', text: 'examples…' }), ...Object.keys(EXAMPLES).map((k) => h('option', { value: k, text: k })));
  const ed = codeEditor(st.code, { onRun: () => run(), onChange: (v) => { st.code = v; save(); } });
  ed.ta.setAttribute('maxlength', STUDIO_MAX_CODE);
  const title = h('input', { maxlength: 40, placeholder: 'title', 'aria-label': 'Title', value: st.title || '' });
  const nick = h('input', { maxlength: 16, placeholder: 'your name (optional)', 'aria-label': 'Name', value: store.nick || '' });
  title.addEventListener('input', () => { st.title = title.value; save(); });
  nick.addEventListener('input', () => { store.nick = nick.value.replace(/[^A-Za-z0-9_-]/g, ''); save(); });
  const pubBtn = btn('PUBLISH', () => publish(), { title: 'Share to the community gallery' });
  const runBtn = btn('RUN', () => run(), { primary: true, title: 'Run (Ctrl/Cmd + Enter)' });
  const stopBtn = btn('stop', () => live.stop());
  const apiBtn = btn('code book', () => codeBook(ed, run), { primary: false, title: 'Every function and control, with examples, recipes and snippets you can insert', cls: 'cbbtn' });
  const edWin = win('STUDIO.JS', [ed.box, ed.syms, h('div', { class: 'actions' }, runBtn, stopBtn, exSel, sizeSel, apiBtn)], { cls: 'flex', right: 'games · animation · anything' });
  const [wTheme] = themeFor(weekKey(today()));
  const enter = h('input', { type: 'checkbox', class: 'vh', 'aria-label': `Enter this week's challenge: ${wTheme}` });
  const enterLbl = h('label', { class: 'wkenter small', title: 'Entries show in the gallery under "this week". Most liked wins.' }, enter, h('span', { class: 'tick', 'aria-hidden': 'true' }), ` enter this week's challenge: `, h('b', { class: 'acc3', text: wTheme }));
  const sendBtn = btn('send to a friend', async () => {
    const snap = await live.snap();
    if (!snap.rows) return toast('run your code first');
    if (snap.w > 48 || snap.h > 20) return toast('versus pictures are up to 48x20: pick a smaller canvas size');
    const ink = snap.rows.join('').replace(/ /g, '').length, made = countChars(ed.ta.value), b = Math.max(30, Math.ceil(made * 1.5));
    if (ink < 10) return toast('draw a bit more first');
    if (b >= ink) return toast(`your code is long for this picture: their budget (${b}) would let them paste it in. make it shorter or the picture bigger`);
    const url = `${location.origin}${location.pathname}#/vs/p/${b64e({ ...vsMe(), r: 1, title: (title.value.trim() || 'untitled').slice(0, 30), w: snap.w, h: snap.h, rows: snap.rows.join('\n'), made, b })}`;
    copyLink(url, 'link copied: your friend has to match it in code');
  }, { title: 'Send this picture as a versus challenge: your friend has to recreate it in code' });
  const wallBtn = btn('set as wallpaper', async () => {
    const snap = await live.snap();
    if (!snap.rows) return toast('run your code first');
    wallpaperDialog({ rows: snap.rows, code: ed.ta.value, w: snap.w, h: snap.h, title: title.value.trim() || 'studio' });
  }, { title: 'Make this your phone or desktop wallpaper: a picture, or live so it keeps running' });
  const pubWin = win('PUBLISH', [h('div', { class: 'row' }, title, nick, pubBtn), h('div', { class: 'row' }, sendBtn, wallBtn), enterLbl, out], { cls: 'pubwin', right: API_OFF ? 'gallery offline here' : 'public gallery' });
  const cBox = h('div', { class: 'livebox' }, live.el);
  const cWin = win('CANVAS', cBox, { right: `${size[0]}x${size[1]}`, foot: 'click to focus · keys, mouse, touch' });
  main.replaceChildren(h('div', { class: 'play studio' },
    h('div', { class: 'ghead' }, h('div', {}, h('div', { class: 'path' }, h('b', { text: '~/studio' }), ' · free roam'), h('h1', { text: 'Code anything' })), h('span', { class: 'muted small', text: 'pictures, animations, games' })),
    h('div', { class: 'left' }, cWin, h('div')), h('div', { class: 'right' }, edWin, pubWin)));
  function run() {
    out.replaceChildren();
    log('$ run studio.js', 'you');
    if (ed.ta.value.length > STUDIO_MAX_CODE) { log(`error: code is over ${STUDIO_MAX_CODE} chars (${ed.ta.value.length}). trim it to run.`, 'err'); setStatus('studio · too long'); return; }
    live.run(ed.ta.value, size[0], size[1]);
    setTimeout(() => live.focus(), 50);
  }
  async function publish() {
    if (API_OFF) return toast('the gallery is offline on this mirror');
    if (!title.value.trim()) return toast('add a title first');
    pubBtn.disabled = true;
    const snap = await live.snap();
    if (!snap.rows) { pubBtn.disabled = false; return toast('run your code first'); }
    const res = await api('gallery', { player: store.player, w: snap.w, h: snap.h, output: snap.rows, code: ed.ta.value, title: title.value, nick: store.nick || '', challenge: enter.checked });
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
  const tag = a.featured ? h('span', { class: 'feat', text: '★ featured' }) : h('span', { class: 'acts' }, likeB, h('a', { class: 'abtn small', href: `#/art/${a.id}`, title: `${a.ncom || 0} comments`, 'aria-label': `${a.ncom || 0} comments` }, h('span', { class: 'bl', text: `💬 ${a.ncom || 0}` })));
  const card = win(a.title, [box, h('div', { class: 'meta' }, h('span', { class: 'muted', text: `by ${byName(a)}` }), h('span', { class: 'acts' }, tag, btn(a.featured ? '▶ run' : 'view', null, { href: `#/art/${a.id}`, cls: 'small' })))], { cls: 'art', right: `${a.w}x${a.h}` });
  requestAnimationFrame(() => fitInto(box, gridEl(a.output, { cls: 'target' }), a.w, a.h, { max: 9, min: 2 }));
  // one click anywhere on the card opens it (and it starts running)
  card.classList.add('clickable'); card.tabIndex = 0; card.setAttribute('role', 'link'); card.setAttribute('aria-label', `${a.title} by ${byName(a)}`);
  const go = (e) => { if (e.target.closest('button, a')) return; location.hash = `#/art/${a.id}`; };
  card.addEventListener('click', go);
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
  galleryOrder.includes(a.id) || galleryOrder.push(a.id);
  return card;
}
/** Share a piece: the phone share sheet, or copy the link. Counted once per player on the server. */
async function shareArt(a, b) {
  const url = `${location.origin}${location.pathname}#/art/${a.id}`;
  await doShare(`"${a.title}" by ${byName(a)} · made with code on Codel\n${url}`);
  if (a.featured) return;
  const r = await api(`gallery/${a.id}/share`, { player: store.player });
  if (r && !r.error && b) b.querySelector('.bl').textContent = `share · ${r.shares}`;
}
/** The comment thread under a community piece. The artist can tidy their own thread. */
function commentsWin(a) {
  const list = h('div', { class: 'cmts', 'aria-live': 'polite' }, h('div', { class: 'loading', text: 'loading comments' }));
  const inp = h('input', { class: 'zin', maxlength: 240, placeholder: `say something nice${store.nick ? `, ${store.nick}` : ''}`, 'aria-label': 'Write a comment' });
  const w = win(`COMMENTS · ${a.ncom || 0}`, [list, h('div', { class: 'zrow cform' }, inp, btn('post', () => send(), { primary: true }))], { right: 'be kind', cls: 'cwin' });
  const setCount = (n) => { w.querySelector('.wtt').textContent = `COMMENTS · ${n}`; };
  const load = async () => {
    const r = await api(`gallery/${a.id}/comments?player=${store.player}`);
    if (!r || r.error) return list.replaceChildren(h('div', { class: 'muted', text: API_OFF ? 'comments switch on with the codel server.' : 'comments could not load right now.' }));
    setCount(r.items.length);
    list.replaceChildren(...(r.items.length ? r.items.map((c) => h('div', { class: `cmt ${c.mine ? 'me' : ''}` },
      h('div', {}, c.avatar ? h('span', { class: 'muted cav', text: `${theirAvatar(c.avatar)} ` }) : '', h('span', { class: 'acc', text: c.nick }), h('span', { class: 'muted small', text: `  ${ago(c.created) === 'now' ? 'just now' : `${ago(c.created)} ago`}` }),
        h('span', { class: 'cacts' },
          c.canDelete ? btn('delete', async () => { const r = await api(`comment/${c.id}/delete`, { player: store.player }); if (r && !r.error) load(); else toast('could not delete'); }, { cls: 'small' }) : '',
          c.mine ? '' : btn('report', async () => { if (!confirm('Report this comment to the moderators?')) return; const r = await api(`comment/${c.id}/report`, { player: store.player }); toast(r && !r.error ? 'reported. thank you.' : 'could not report'); }, { cls: 'small' }))),
      h('div', { class: 'ctext', text: c.text })))
      : [h('div', { class: 'muted', text: 'no comments yet. say what you love about it.' })]));
  };
  const send = async () => {
    const text = inp.value.trim();
    if (!text) return inp.focus();
    const r = await api(`gallery/${a.id}/comment`, { player: store.player, nick: store.nick || 'anon', text });
    if (!r || r.error) return toast(r ? r.error : 'offline: try again');
    inp.value = ''; load();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  load();
  return w;
}
/** Pieces made by the team with code (or by a tester) are credited to Claude, which wrote them. */
const byName = (a) => (/^(codel|tester)$/i.test(a.nick || '') ? `${a.nick} (Claude)` : a.nick);
/** The order pieces were shown in, so the art page can step to the previous / next one. */
let galleryOrder = FEATURED.map((f) => f.id);
async function galleryView(sort = 'new') {
  const festive = seasonal();
  setTheme(false, true); setNav('gallery', 'gallery'); setStatus('community gallery');
  const list = h('div', { class: 'gallery' }, h('p', { class: 'loading', text: 'loading' }));
  const [wTheme, wDesc] = themeFor(weekKey(today()));
  const tabs = h('div', { class: 'row' }, btn('new', () => (location.hash = '#/gallery'), { cls: sort === 'new' ? 'on' : '' }), btn('top 30d', () => (location.hash = '#/gallery/top'), { cls: sort === 'top' ? 'on' : '' }),
    btn(`this week: ${wTheme}`, () => (location.hash = '#/gallery/week'), { cls: sort === 'week' ? 'on' : '' }), btn('make one', null, { href: '#/studio', primary: true }));
  galleryOrder = [];
  const pg = pageFit(list);
  const w = win('GALLERY', list, { right: 'click a piece to play it' });
  w.style.flex = '1';
  main.replaceChildren(h('div', { class: 'page' }, tabs, w, pg.bar));
  const fill = (...els) => { list.replaceChildren(...els); pg.reset(); };
  const feat = [h('div', { class: 'ghd', text: '# featured · launch examples coded by the codel team (Claude) · press run to play' }), ...FEATURED.map(artCard)];
  const note = (t) => h('div', { class: 'ghd muted', text: t });
  if (sort === 'week') {
    const ch = await api('challenge');
    const res = await api('gallery?sort=week');
    const head = [h('div', { class: 'ghd', text: `# weekly challenge · "${wTheme}" · ${wDesc} · make it in the studio, tick "enter this week's challenge", most liked by sunday wins` })];
    const w = ch && !ch.error && ch.last && ch.last.winner;
    if (w) head.push(h('div', { class: 'ghd acc3', text: `# last week's winner · "${ch.last.theme}"` }), artCard(w));
    if (!res || res.error) return fill(...head, note(API_OFF ? '# entries are switching on: the online gallery opens very soon. the studio works now.' : '# could not load entries right now.'));
    return fill(...head, ...(res.items.length ? res.items.map(artCard) : [note('# no entries yet this week. be the first!')]));
  }
  const res = await api(`gallery?sort=${sort}`);
  if (!res || res.error) { fill(note(API_OFF ? '# community · player uploads are switching on very soon. the studio works now.' : '# community · could not load right now. try again in a moment.'), ...feat); return; }
  if (!res.items.length) { fill(note('# community · nothing yet. be the first: open the studio and publish something.'), ...feat); return; }
  fill(h('div', { class: 'ghd', text: '# community' }), ...res.items.map(artCard), ...feat);
}
/** One screen, no scroll: shows as many children of `list` as fit its box, with < page n/m > to step through the rest
    (also ← → keys). Call reset() after changing the children. Re-measures when the box changes size. */
function pageFit(list) {
  let page = 0, starts = [0];
  const label = h('span', { class: 'muted small', 'aria-live': 'polite' });
  const prevB = btn('< prev', () => go(page - 1)), nextB = btn('next >', () => go(page + 1));
  const bar = h('div', { class: 'row pgbar hidden' }, prevB, label, nextB);
  const kids = () => [...list.children];
  function measure() {
    const box = list.parentElement; if (!box || !box.clientHeight) return;
    const k = kids(); k.forEach((c) => c.classList.remove('pgoff'));
    const cs = getComputedStyle(box), H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    starts = [0];
    let top = k.length ? k[0].offsetTop : 0;
    k.forEach((c, i) => { if (i > starts[starts.length - 1] && c.offsetTop + c.offsetHeight - top > H + 1) { starts.push(i); top = c.offsetTop; } });
    go(Math.min(page, starts.length - 1));
  }
  function go(p) {
    page = Math.max(0, Math.min(starts.length - 1, p));
    const k = kids(), a = starts[page], b = starts[page + 1] ?? k.length;
    k.forEach((c, i) => c.classList.toggle('pgoff', i < a || i >= b));
    label.textContent = `page ${page + 1} / ${starts.length}`;
    prevB.disabled = page === 0; nextB.disabled = page === starts.length - 1;
    bar.classList.toggle('hidden', starts.length < 2);
  }
  const ro = new ResizeObserver(() => requestAnimationFrame(measure));
  requestAnimationFrame(() => list.parentElement && ro.observe(list.parentElement));
  onCleanup(() => ro.disconnect());
  const keys = (e) => { if (e.target.closest?.('input, textarea, select') || $('dialog[open]')) return; if (e.key === 'ArrowLeft') go(page - 1); else if (e.key === 'ArrowRight') go(page + 1); };
  addEventListener('keydown', keys); onCleanup(() => removeEventListener('keydown', keys));
  return { bar, reset: () => { page = 0; requestAnimationFrame(measure); } };
}
async function artView(id) {
  const festive = seasonal();
  setTheme(false, true); setNav('gallery', `art-${id}`);
  main.replaceChildren(h('p', { class: 'loading', text: 'loading' }));
  const a = id.startsWith('f-') ? featuredById(id) : await api(`gallery/${id}`);
  if (!a || a.error) return notFound();
  setStatus(`${a.title} by ${byName(a)}`);
  const box = h('div'); box.style.height = '100%';
  const likeB = btn(`♥ ${a.likes}`, async () => {
    const r = await api(`gallery/${a.id}/like`, { player: store.player });
    if (r && !r.error) { store.likes[a.id] = 1; save(); likeB.querySelector('.bl').textContent = `♥ ${r.likes}`; likeB.classList.add('liked'); }
  }, { cls: store.likes[a.id] ? 'liked' : '' });
  const rep = btn('report', async () => {
    const reason = prompt('What is wrong with this piece? (sent to moderators)');
    if (reason == null) return;
    const r = await api(`gallery/${a.id}/report`, { player: store.player, reason });
    toast(r && !r.error ? 'reported. thank you.' : 'could not report');
  });
  const shareB = btn(`share${a.shares ? ` · ${a.shares}` : ''}`, () => shareArt(a, shareB), { title: 'Share a link to this piece' });
  const remix = btn('remix', () => { backupStudio(store.studio.code); store.studio.code = a.code; store.studio.v2 = 1; const i = SIZES.findIndex(([w, hh]) => w === a.w && hh === a.h); if (i >= 0) store.studio.size = i; save(); location.hash = '#/studio'; });
  const wallB = btn('set as wallpaper', () => wallpaperDialog({ rows: a.output, code: a.code, w: a.w, h: a.h, title: a.title }));
  const out = h('div', { class: 'stdout' });
  let live = null;
  const runB = btn('▶ RUN LIVE', () => {
    if (!live) {
      const add = (el) => { out.append(el); while (out.childNodes.length > 60) out.firstChild.remove(); };
      live = liveCanvas({ onLog: (s) => add(h('div', { text: s })), onError: (s) => add(h('div', { class: 'err', text: `error: ${s}` })) });
      box.classList.remove('fitbox'); box.classList.add('livebox'); box.replaceChildren(live.el);
    }
    live.run(a.code, a.w, a.h); setTimeout(() => live.focus(), 60);
  }, { primary: true, title: 'Runs this code in a locked sandbox: no network, no storage' });
  const w = win(a.title, box, { right: `${a.w}x${a.h}`, foot: 'live code runs in a locked sandbox · no network · no storage · ← → next piece' }); w.style.flex = '1';
  // step through the gallery without going back
  const order = galleryOrder.length ? galleryOrder : FEATURED.map((f) => f.id), at = order.indexOf(String(a.id));
  const step = (d) => { if (at < 0 || order.length < 2) return; location.hash = `#/art/${order[(at + d + order.length) % order.length]}`; };
  const prevB = btn('< prev', () => step(-1)), nextB = btn('next >', () => step(1));
  const keys = (e) => { if (e.target.closest?.('input, textarea, iframe') || $('dialog[open]')) return; if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); };
  addEventListener('keydown', keys); onCleanup(() => removeEventListener('keydown', keys));
  main.replaceChildren(h('div', { class: 'page' },
    h('div', { class: 'row' }, btn('gallery', null, { href: '#/gallery' }), at >= 0 ? prevB : '', at >= 0 ? nextB : '', runB, ...(a.featured ? [] : [likeB]), shareB, remix, wallB, ...(a.featured ? [] : [rep]), h('span', { class: 'muted small', text: `by ${byName(a)}${a.featured ? ' · featured' : ` · ${new Date(a.created).toLocaleDateString()}`}` })),
    w, out,
    h('details', { class: 'peek' }, h('summary', { text: 'view code' }), h('pre', { text: a.code })),
    a.featured ? '' : commentsWin(a)));
  requestAnimationFrame(() => fitInto(box, gridEl(a.output, { cls: 'target', tint: true }), a.w, a.h));
  setTimeout(() => { if (box.isConnected && !live) runB.click(); }, 350); // start it straight away: no extra click
}

/* ================================================================== */
/*  STATS                                                              */
/* ================================================================== */
function statsView() {
  const festive = seasonal();
  setTheme(false, true); setNav('stats', 'stats');
  const st = streaks();
  setStatus(`player ${store.player.slice(0, 6)} · ${store.nick || 'anon'}`);
  const cell = (v, k) => h('div', {}, h('pre', { class: 'v', text: bigText(String(v)) }), h('div', { class: 'k', text: k }));
  // both scores across every finished puzzle: visual (picture) and code (short code, few runs)
  const fin = Object.entries(store.progress).map(([id, pr]) => [getPuzzle(id), pr]).filter(([q, pr]) => q && pr.done && !pr.assisted);
  const avg = (f) => (fin.length ? Math.round(fin.reduce((s2, x) => s2 + f(x), 0) / fin.length) : 0);
  const avgV = avg(([, pr]) => pr.best), avgC = avg(([q, pr]) => codePct(q, pr) || 0);
  const lv = lamp('visual accuracy · average'), lc = lamp('code accuracy · average');
  lv.set(fin.length ? avgV : null); lc.set(fin.length ? avgC : null);
  const top = win('STATS', [h('div', { class: 'bigstats' }, cell(st.played, 'played'), cell(st.solved, 'solved'), cell(st.perfect, 'perfect'), cell(st.cur, 'streak'), cell(st.best, 'best streak')), h('div', { class: 'lamps two' }, lv.el, lc.el)], { right: 'stored on this device' });
  top.style.gridColumn = '1 / -1';
  const adv = h('div', { class: 'hist' }, ...ADVENT.map((d) => {
    const pr = store.progress[adventId(d.n)];
    const open = doorOpen(d.n);
    return h('div', { class: open && pr?.runs?.length ? `tlt-${tlOf(pr.best || 0)}` : '', text: `${pad2(d.n)} ${d.title.padEnd(18).slice(0, 18)} ${open ? `${bar(pr?.best || 0, 12)} ${String(pr?.best || 0).padStart(3)}%${pr?.done ? '' : pr?.runs?.length ? ' ..' : ''}` : '░ locked'}` });
  }));
  const hist = Object.entries(store.progress).filter(([id, p]) => id.startsWith('daily') && p.runs.length).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const daily = h('div', { class: 'hist' }, ...(hist.length ? hist.map(([id, p]) => { const q = getPuzzle(id); const c = p.done ? codePct(q, p) : null; return h('div', {}, `${q.date} ${(q.tierName || q.tier).padEnd(6)} `, ...p.runs.map((v) => h('span', { class: `tlt-${tlOf(v)}`, text: '■' })), ' ', h('span', { class: `tlt-${tlOf(p.best)}`, text: `v ${String(p.best).padStart(3)}%` }), ' · ', h('span', { class: c == null ? 'muted' : `tlt-${tlOf(c)}`, text: `c ${String(c ?? '--').padStart(3)}%` })); }) : [h('div', { class: 'muted', text: 'no classic puzzles played yet' })]));
  const nickIn = h('input', { maxlength: 16, value: store.nick || '', placeholder: 'leaderboard name', 'aria-label': 'Leaderboard name' });
  nickIn.addEventListener('change', () => { store.nick = nickIn.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16); nickIn.value = store.nick; save(); toast('name saved'); });
  const advW = win('ADVENT', adv, { cls: 'scroll', right: `${ADVENT.filter((d) => store.progress[adventId(d.n)]?.done).length}/25` });
  const dayW = win('CLASSIC', [daily, h('label', { class: 'field' }, h('span', { class: 'acc', text: '> leaderboard name' }), nickIn)], { cls: 'scroll', right: 'history' });
  // narrow screens: the four windows don't fit stacked, so the three lists become tabs under the totals
  const narrow = matchMedia('(max-width: 1000px)');
  const re = () => route(); narrow.addEventListener('change', re); onCleanup(() => narrow.removeEventListener('change', re));
  if (!narrow.matches) return main.replaceChildren(h('div', { class: 'stats' }, top, advW, dayW, boardWin()));
  const doors = h('div', { class: 'doorgrid' }, ...ADVENT.map((d) => {
    const pr = store.progress[adventId(d.n)], open = doorOpen(d.n), pc = pr?.best || 0;
    return h('div', { class: `door ${open && pr?.runs?.length ? `tlt-${tlOf(pc)}` : 'muted'}`, title: `${d.n}. ${d.title}`, text: `${pad2(d.n)}\n${open ? `${String(pc).padStart(3)}%${pr?.done ? '' : pr?.runs?.length ? '.' : ' '}` : '  ░ '}` });
  }));
  const recent = hist.slice(0, 8);
  const dayN = win('CLASSIC', [h('div', { class: 'hist' }, ...(recent.length ? recent.map(([id, p]) => { const q = getPuzzle(id); const c = p.done ? codePct(q, p) : null; return h('div', {}, `${q.date.slice(5)} ${(q.tierName || q.tier).padEnd(6)} `, h('span', { class: `tlt-${tlOf(p.best)}`, text: `v${String(p.best).padStart(3)}%` }), ' ', h('span', { class: c == null ? 'muted' : `tlt-${tlOf(c)}`, text: `c${String(c ?? '--').padStart(3)}%` })); }) : [h('div', { class: 'muted', text: 'no classic puzzles played yet' })])),
    hist.length > recent.length ? h('div', { class: 'muted small', text: `+${hist.length - recent.length} older` }) : '', h('label', { class: 'field' }, h('span', { class: 'acc', text: '> leaderboard name' }), nickIn)], { right: 'last 8' });
  main.replaceChildren(h('div', { class: 'stats narrow' }, top, tabPanel([
    ['advent', 'advent', () => win('ADVENT', doors, { right: `${ADVENT.filter((d) => store.progress[adventId(d.n)]?.done).length}/25` })],
    ['classic', 'classic', () => dayN],
    ['boards', 'leaderboards', boardWin]], 'stats')));
}

/* ---------- leaderboards: global · friends · national, by this week's points, live streaks or perfect pictures ---------- */
const LB = { scope: 'global', metric: 'week' };
const LB_SCOPES = [['global', 'global'], ['friends', 'friends'], ['country', 'national']];
const LB_METRICS = [['week', 'this week'], ['streak', 'streak'], ['perfect', 'perfect']];
const lbUnit = (m, v) => (m === 'week' ? `${v} pts` : m === 'streak' ? `${v} day${v === 1 ? '' : 's'}` : `${v} perfect`);
function boardWin() {
  const body = h('div', { class: 'hist lb', 'aria-live': 'polite' });
  const tabs = h('div', { class: 'vstabs', role: 'tablist', 'aria-label': 'Leaderboard' });
  const mets = h('div', { class: 'lbmet', role: 'group', 'aria-label': 'Ranked by' });
  const chip = (list, key, set) => list.map(([k, l]) => { const b = btn(l, () => { LB[key] = k; draw(); }); b.classList.toggle('on', LB[key] === k); b.setAttribute('aria-pressed', String(LB[key] === k)); return b; });
  const row = (i, n, v, me) => h('div', { class: me ? 'me' : '', text: `${String(i + 1).padStart(2)}. ${String(n).padEnd(16).slice(0, 16)} ${v}` });
  const fids = () => Object.keys(store.vs || {}).filter((id) => /^[a-z2-9]{10}$/.test(id));
  function offlineFriends() {
    const fs = Object.entries(store.vs || {}).sort((a, b) => (b[1].me || 0) - (a[1].me || 0));
    if (!fs.length) return [h('div', { class: 'muted', text: 'no friends yet. add one in versus and they show up here.' }), btn('versus · friends', null, { href: '#/versus/friends' })];
    return [h('div', { class: 'acc', text: 'head to head on this device (rounds won)' }), ...fs.map(([id, f], i) => row(i, f.n || 'friend', `you ${f.me || 0} · them ${f.them || 0}`, false))];
  }
  function draw() {
    tabs.replaceChildren(...chip(LB_SCOPES, 'scope'));
    mets.replaceChildren(h('span', { class: 'muted small', text: 'ranked by ' }), ...chip(LB_METRICS, 'metric'));
    if (API_OFF) {
      body.replaceChildren(...(LB.scope === 'friends' ? offlineFriends() : [h('div', { class: 'muted', text: `the ${LB.scope === 'country' ? 'national' : 'global'} board switches on when the codel server goes live. your streak is counted on this device.` })]));
      return;
    }
    body.replaceChildren(h('div', { class: 'loading', text: 'loading' }));
    const want = `${LB.scope}/${LB.metric}`;
    api(`board?scope=${LB.scope}&metric=${LB.metric}&player=${store.player}${LB.scope === 'friends' ? `&fids=${fids().join(',')}` : ''}`).then((L) => {
      if (`${LB.scope}/${LB.metric}` !== want) return; // a newer tab was picked
      if (!L || L.error) return body.replaceChildren(...(LB.scope === 'friends' ? offlineFriends() : [h('div', { class: 'muted', text: 'leaderboard unavailable right now. try again in a minute.' })]));
      const head = LB.scope === 'country' ? (L.cc ? `national · ${L.cc}` : 'national') : LB.scope === 'friends' ? 'you and your friends' : 'everyone';
      const sub = LB.metric === 'week' ? 'points since monday · best % per puzzle' : LB.metric === 'streak' ? 'daily streaks still alive' : 'most 100% pictures, all time';
      const rows = L.rows || [];
      body.replaceChildren(
        h('div', { class: 'acc', text: head }), h('div', { class: 'muted small', text: sub }),
        ...(rows.length ? rows.map((r, i) => row(i, r.nick, lbUnit(LB.metric, r.v), r.me))
          : [h('div', { class: 'muted', text: L.note || (LB.scope === 'friends' ? (fids().length ? 'no scores from your friends yet this week.' : 'add friends in versus to race them here.') : 'nobody yet. play today and take first place.') })]),
        h('div', { class: 'acc2', text: L.you ? `you: #${L.you.rank} · ${lbUnit(LB.metric, L.you.v)}${store.nick ? '' : ' · set a name to appear'}` : `you: not on this board yet${store.nick ? '' : '. set a leaderboard name below and finish a puzzle'}` }),
        LB.scope === 'friends' ? btn('add friends', null, { href: '#/versus/friends' }) : '');
    });
  }
  draw();
  return win('LEADERBOARDS', [tabs, mets, body], { cls: 'scroll', right: API_OFF ? 'offline' : 'live' });
}

/* ---------- zen: an ASCII art studio for the background. make it, save it, set it as wallpaper ---------- */
const ZMODES = ['flow', 'rings', 'vortex', 'waves', 'rain', 'tunnel', 'clouds', 'grid', 'code'];
const ZCODE = [
  ['ripple', 'sin(d*14 - t*3)*.5 + .5'],
  ['spiral', 'fract(a/TAU*3 + d*2 - t*.3)'],
  ['checker', '(floor(u*6 + t) + floor(v*6)) % 2 == 0 ? .8 : .15'],
  ['plasma', 'sin(u*5 + t) + sin(v*7 - t) + sin(d*9 - t*2) > 0 ? .9 : .3'],
  ['clouds', 'noise(u*3 + t*.3, v*3)'],
  ['orbit', 'exp(-md*md*20) + .3*sin(d*20 - t*4)*exp(-d*2)'],
  ['heart', 'pow(u*u + v*v - .3, 3) - u*u*v*v*v*1.2 < 0 ? .95 : .1*sin(d*20-t*2)+.1'],
  ['scan', 'fract(y*.05 - t*.5) * (.5 + .5*sin(x*.2))'],
];
const ZCHARS = {
  flow: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: '.:░░▒▒▓▓██', binary: '..::0101010011', dots: '.·:oO0@', code: '.,;:=+*{}()[]<>/|#',
  stars: '.·+*✦', lines: '.-~=≈≡', hearts: '.·:♡♥',
};
const ZLOOKS = {
  signal: { mode: 'flow', c1: '#00d4ff', c2: '#3e628c', bg: '#04080f', chars: ZCHARS.flow },
  festive: { mode: 'flow', c1: '#f03048', c2: '#2cc86a', bg: '#03060a', chars: ZCHARS.flow, snow: true },
  matrix: { mode: 'rain', c1: '#33ff66', c2: '#1d7a3c', bg: '#010402', chars: ZCHARS.binary },
  sunset: { mode: 'waves', c1: '#ff7a3c', c2: '#ff4fd8', bg: '#120612', chars: ZCHARS.lines },
  'deep sea': { mode: 'clouds', c1: '#2fa8ff', c2: '#1de0c0', bg: '#020814', chars: ZCHARS.dots },
  hyperspace: { mode: 'tunnel', c1: '#e0e4e8', c2: '#7a50ff', bg: '#000000', chars: ZCHARS.stars },
  kaleido: { mode: 'vortex', c1: '#ffb000', c2: '#ff4fd8', bg: '#07040c', chars: ZCHARS.code, mirror: 6 },
  ripples: { mode: 'rings', c1: '#9fe8ff', c2: '#4060ff', bg: '#03040c', chars: ZCHARS.blocks },
};
const ZBASE = { expr: 'sin(d*14 - t*3)*.5 + .5', mode: 'flow', c1: '#00d4ff', c2: '#3e628c', bg: '#04080f', chars: ZCHARS.flow, text: '', mirror: 0, scale: 1, contrast: 1, speed: 1, drift: 1, size: 11, snow: false, fade: false, brush: 'stir', brushSize: 3 };
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || '');
const clampN = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
/** Clean a design that came from storage or a share link. */
function zclean(c = {}) {
  const z = { ...ZBASE };
  if (ZMODES.includes(c.mode)) z.mode = c.mode;
  for (const k of ['c1', 'c2', 'bg']) if (isHex(c[k])) z[k] = c[k];
  if (typeof c.chars === 'string' && c.chars.replace(/\s/g, '')) z.chars = [...c.chars.replace(/\s/g, '')].slice(0, 40).join('');
  if (typeof c.text === 'string') z.text = c.text.slice(0, 24);
  if (typeof c.expr === 'string' && c.expr.trim()) z.expr = c.expr.slice(0, 400);
  z.mirror = [0, 2, 4, 6, 8].includes(+c.mirror) ? +c.mirror : 0;
  z.scale = clampN(c.scale, 0.3, 4, 1); z.contrast = clampN(c.contrast, 0.4, 2.5, 1);
  z.speed = clampN(c.speed, 0, 3, 1); z.drift = clampN(c.drift, 0, 4, 1); z.size = Math.round(clampN(c.size, 6, 28, 11));
  z.snow = !!c.snow; z.fade = !!c.fade;
  z.brush = ['stir', 'ripple', 'paint', 'erase', 'repel'].includes(c.brush) ? c.brush : 'stir';
  z.brushSize = Math.round(clampN(c.brushSize, 1, 12, 3));
  return z;
}
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } };
function download(blob, name) {
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/** A 4K wallpaper of an ascii grid, in the current theme colours, centred on a dark background. */
function asciiWallpaper(rows, W = 3840, H = 2160) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), cs = getComputedStyle(document.body);
  g.fillStyle = '#04080f'; g.fillRect(0, 0, W, H);
  const cols = Math.max(...rows.map((r) => r.length)), n = rows.length;
  const font = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  g.font = `100px ${font}`; const cw = g.measureText('M').width / 100;
  const size = Math.min((W * 0.8) / (cols * cw), (H * 0.8) / (n * 1.2));
  g.font = `${size}px ${font}`; g.textBaseline = 'top';
  const x0 = (W - cols * cw * size) / 2, y0 = (H - n * size * 1.2) / 2;
  g.fillStyle = cs.getPropertyValue('--acc').trim() || '#00d4ff';
  g.shadowColor = g.fillStyle; g.shadowBlur = size * 0.4;
  rows.forEach((r, y) => g.fillText(r, x0, y0 + y * size * 1.2));
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.18)'; g.font = `${Math.round(H / 60)}px ${font}`;
  g.fillText('codel', W - H / 60 * 5, H - H / 60 * 2);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

/* ---------- set as wallpaper: a still picture at your exact screen size, or a live one that keeps running ---------- */
const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** This device's screen in real pixels, the way round it is held right now. */
function screenPx() {
  const dpr = devicePixelRatio || 1;
  let W = Math.round(screen.width * dpr), H = Math.round(screen.height * dpr);
  if ((innerWidth > innerHeight) !== (W > H)) [W, H] = [H, W];
  return [W, H];
}
/**
 * One button for every creation. src: { rows } for a picture, plus { code, w, h } when it can run live,
 * or { zen } for a zen design (still + live + 10 second video).
 */
function wallpaperDialog(src) {
  const dlg = $('#resDlg'), phone = isPhone(), [SW, SH] = screenPx();
  const name = (src.title || 'codel').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') || 'codel';
  const render = (W, H) => (src.zen ? plasma.exportPNG(W, H, Math.max(W, H) / Math.max(innerWidth, innerHeight)) : asciiWallpaper(src.rows, W, H));
  const tip = h('p', { class: 'small acc3' });
  async function still(W, H, label) {
    toast('drawing your wallpaper...');
    const blob = await render(W, H), file = `codel-${name}-${W}x${H}.png`;
    if (phone) {
      const f = new File([blob], file, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          await navigator.share({ files: [f] });
          tip.textContent = isApple() ? 'iPhone: tap Save Image, then in Photos tap Share → Use as Wallpaper.' : 'Android: pick "Set as wallpaper" in the share sheet (or save it, then Photos → Use as).';
          return;
        }
      } catch (e) { if (e.name === 'AbortError') return; }
    }
    download(blob, file);
    tip.textContent = phone ? 'saved: open it in your photos and use it as your wallpaper.' : `saved ${label}: right-click it → Set Desktop Picture (mac) or Set as desktop background (windows).`;
  }
  const payload = src.zen ? encodeWall({ k: 'z', z: src.zen }) : src.code ? encodeWall({ k: 'c', c: src.code, w: src.w, h: src.h, t: src.title || '' }) : null;
  const liveUrl = payload ? `${location.origin}${location.pathname}#/wall/${payload}` : '';
  const liveBox = payload ? h('div', {},
    h('p', { class: 'acc', text: '# live wallpaper: your code keeps running on your desktop' }),
    h('div', { class: 'row' }, btn('copy live wallpaper link', async () => { try { await navigator.clipboard.writeText(liveUrl); toast('live wallpaper link copied'); } catch (e) { prompt('copy this link', liveUrl); } }, { primary: !phone }), btn('preview it', null, { href: `#/wall/${payload}` })),
    h('div', { class: 'small' },
      h('div', { text: 'mac: get the free app Plash (Mac App Store) → Add Website → paste the link.' }),
      h('div', { text: 'windows: get the free app Lively Wallpaper → Add Wallpaper → paste the link. (Wallpaper Engine\'s web wallpaper works too.)' })))
    : src.code ? h('p', { class: 'muted small', text: 'live wallpaper needs plain ASCII code under 12,000 characters: this one can still be a picture.' }) : '';
  const recB = src.zen ? btn('save a 10s looping video', async () => {
    const lab = recB.querySelector('.bl'); recB.disabled = true;
    try { const blob = await plasma.record(10, (n) => { lab.textContent = `recording... ${10 - n}`; }); download(blob, `codel-${name}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`); tip.textContent = isApple() ? 'iPhone: turn the video into a Live Photo with a converter app, then use it as your wallpaper.' : 'Android: set it with a video wallpaper app.'; } catch (e) { toast(e.message); }
    recB.disabled = false; lab.textContent = 'save a 10s looping video';
  }) : '';
  $('#resBody').replaceChildren(win('SET AS WALLPAPER', [
    h('p', { class: 'acc', text: `# picture · sized for this ${phone ? 'phone' : 'screen'} (${SW} x ${SH})` }),
    h('div', { class: 'row' }, btn(phone ? 'set as wallpaper' : `download ${SW}x${SH}`, () => still(SW, SH, 'for your screen'), { primary: true }),
      ...(phone ? [] : [btn('4K', () => still(3840, 2160, '4K')), btn('5K', () => still(5120, 2880, '5K'))])),
    tip,
    phone ? '' : liveBox,
    recB ? h('div', { class: 'row' }, recB) : '',
    phone && payload ? h('details', { class: 'zhow' }, h('summary', { text: 'live wallpaper on a computer' }), liveBox) : '',
    h('div', { class: 'row' }, btn('close', () => dlg.close())),
  ], { cls: 'solid', right: src.title || '' }));
  if (!dlg.open) dlg.showModal();
}
/** #/wall/<payload>: just the creation, full screen, running. Made to be a desktop wallpaper. */
function wallView(payload) {
  const d = decodeWall(payload || '');
  if (!d) { toast('that wallpaper link is broken'); location.hash = '#/'; return; }
  setTheme(false, false); document.body.classList.add('wall'); setStatus('');
  onCleanup(() => document.body.classList.remove('wall'));
  if (d.k === 'z') {
    plasma.setZen(zclean(d.z));
    main.replaceChildren();
    onCleanup(() => plasma.setZen(null));
    return;
  }
  const live = liveCanvas({});
  main.replaceChildren(h('div', { class: 'wallbox' }, live.el));
  const go = () => (document.hidden ? live.stop() : live.run(d.c, d.w, d.h)); // pause when nobody can see it
  document.addEventListener('visibilitychange', go);
  onCleanup(() => { document.removeEventListener('visibilitychange', go); live.stop(); });
  live.run(d.c, d.w, d.h);
}

function zenView(shared) {
  setTheme(false, false); setNav('zen', 'zen'); setStatus('zen · make your own background · h hides the panel · esc leaves');
  const fromLink = shared && b64d(shared);
  let z = zclean(fromLink || store.zenCfg || (seasonal() ? { ...ZLOOKS.festive } : ZLOOKS.signal));
  store.zenSaved ||= [];
  document.body.classList.add('zen');
  const apply = () => { store.zenCfg = z; save(); plasma.setZen(z); sync(); };
  const set = (k, v) => { z = { ...z, [k]: v }; apply(); };
  const syncs = [];
  const sync = () => syncs.forEach((f) => f());

  // small building blocks, all in the ASCII look
  const chips = (key, opts, label = (o) => o) => {
    const box = h('div', { class: 'zchips' }, ...opts.map((o) => {
      const b = h('button', { type: 'button', text: label(o), onclick: () => set(key, o) });
      syncs.push(() => b.setAttribute('aria-pressed', String(z[key] === o)));
      return b;
    }));
    return box;
  };
  const slider = (key, lo, hi, step, fmt) => {
    const out = h('span', { class: 'zval' });
    const r = h('input', { type: 'range', min: lo, max: hi, step, 'aria-label': key, oninput: () => set(key, +r.value) });
    syncs.push(() => { if (document.activeElement !== r) r.value = z[key]; out.textContent = fmt(z[key]); });
    return h('span', { class: 'zslide' }, r, out);
  };
  const tick = (key, label) => {
    const i = h('input', { type: 'checkbox', class: 'vh', onchange: () => set(key, i.checked) });
    syncs.push(() => { i.checked = !!z[key]; });
    return h('label', { class: 'wkenter ztick' }, i, h('span', { class: 'tick' }), ' ' + label);
  };
  const colour = (key, label) => {
    const i = h('input', { type: 'color', 'aria-label': label, oninput: () => set(key, i.value) });
    const sw = h('span', { class: 'zsw' });
    syncs.push(() => { i.value = z[key]; sw.style.background = z[key]; });
    return h('label', { class: 'zcol' }, i, sw, h('span', { text: label }));
  };
  const row = (label, ...kids) => h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: label }), ...kids);

  // ---- tabs ----
  const pattern = h('div', {},
    row('looks', h('div', { class: 'zchips' }, ...Object.entries(ZLOOKS).map(([n, L]) => h('button', { type: 'button', text: n, onclick: () => { z = zclean({ ...z, mirror: 0, snow: false, ...L }); apply(); } })),
      ...ITEMS.filter((i) => i.type === 'zen').map((it) => (rewards().has(it.id)
        ? h('button', { type: 'button', text: it.name, onclick: () => { z = zclean({ ...z, mirror: 0, snow: false, ...it.look }); apply(); } })
        : h('button', { type: 'button', class: 'nown', text: `${it.name}·lock`, title: 'from the shop', onclick: () => toast(`${it.name}: look out for it in the shop`) }))),
      h('button', { type: 'button', class: 'zrand', text: '? surprise me', onclick: () => surprise() }))),
    row('pattern', chips('mode', ZMODES)),
    row('mirror', chips('mirror', [0, 2, 4, 6, 8], (m) => (m ? `${m}×` : 'off'))),
    row('zoom', slider('scale', 0.3, 4, 0.05, (v) => `${v.toFixed(2)}×`)),
    row('speed', slider('speed', 0, 3, 0.05, (v) => (v ? `${v.toFixed(2)}×` : 'still'))),
    row('contrast', slider('contrast', 0.4, 2.5, 0.05, (v) => v.toFixed(2))),
    row('extras', tick('snow', 'snow')));
  const colours = h('div', {},
    row('colours', colour('c1', 'main'), colour('c2', 'second'), colour('bg', 'background')),
    row('blend', slider('drift', 0, 4, 0.1, (v) => (v ? `${v.toFixed(1)}` : 'fixed'))),
    row('quick', h('div', { class: 'zchips' }, ...[['ice', '#9fe8ff', '#4060ff'], ['fire', '#ffb000', '#ff3020'], ['candy', '#ff4fd8', '#7a50ff'], ['forest', '#33ff66', '#e0c040'], ['mono', '#e0e4e8', '#5a646e'], ['xmas', '#f03048', '#2cc86a']].map(([n, a, b]) =>
      h('button', { type: 'button', onclick: () => { z = { ...z, c1: a, c2: b }; apply(); } }, h('span', { class: 'zdot', color: a, text: '█' }), h('span', { class: 'zdot', color: b, text: '█' }), ' ' + n)))));
  const charsIn = h('input', { class: 'zin', maxlength: 40, placeholder: 'type your own: e.g. your name', 'aria-label': 'Your own characters', oninput: () => charsIn.value.trim() && set('chars', charsIn.value) });
  const wordIn = h('input', { class: 'zin', maxlength: 24, placeholder: 'a word or name, drawn in big', 'aria-label': 'Big word', oninput: () => set('text', wordIn.value) });
  syncs.push(() => { if (document.activeElement !== charsIn) charsIn.value = z.chars; if (document.activeElement !== wordIn) wordIn.value = z.text; });
  const type = h('div', {},
    row('sets', h('div', { class: 'zchips' }, ...Object.entries(ZCHARS).map(([n, c]) => { const b = h('button', { type: 'button', text: n, onclick: () => set('chars', c) }); syncs.push(() => b.setAttribute('aria-pressed', String(z.chars === c))); return b; }))),
    row('yours', charsIn),
    row('word', wordIn),
    row('size', slider('size', 6, 28, 1, (v) => `${v}px`)),
    h('div', { class: 'zrow muted small', text: 'characters go from faint to bright: put light ones first ( . : ) and heavy ones last ( # @ ).' }));
  const draw = h('div', {},
    row('brush', chips('brush', ['stir', 'ripple', 'paint', 'erase', 'repel'])),
    row('width', slider('brushSize', 1, 12, 1, (v) => String(v))),
    row('ink', tick('fade', 'fades away slowly'), btn('clear drawing', () => { plasma.clearInk(); toast('drawing cleared'); })),
    h('div', { class: 'zrow muted small', text: 'stir: move the mouse. ripple: click. paint: hold and drag to draw glowing strokes into the pattern and they are saved into your wallpaper too.' }));

  // ---- code: write the pattern yourself ----
  const codeIn = h('textarea', { class: 'zin zcode', rows: 3, maxlength: 400, spellcheck: 'false', 'aria-label': 'Your formula' });
  const codeErr = h('div', { class: 'zerr small' });
  let codeT = 0;
  codeIn.addEventListener('input', () => {
    clearTimeout(codeT);
    codeT = setTimeout(() => {
      const r = compileFormula(codeIn.value);
      codeErr.textContent = r.error ? `error: ${r.error}` : 'ok: running';
      codeErr.classList.toggle('bad', !!r.error);
      if (!r.error) { z = { ...z, mode: 'code', expr: codeIn.value }; apply(); }
    }, 250);
  });
  syncs.push(() => { if (document.activeElement !== codeIn) codeIn.value = z.expr; });
  const code = h('div', {},
    h('div', { class: 'zrow muted small', text: 'write your own pattern. give a number: 0 is empty, 1 is the brightest character. it runs for every character, every frame.' }),
    h('div', { class: 'zrow' }, h('span', { class: 'acc', text: 'f(u, v, t) =' })),
    codeIn, codeErr,
    row('examples', h('div', { class: 'zchips' }, ...ZCODE.map(([n, e]) => h('button', { type: 'button', text: n, onclick: () => { z = { ...z, mode: 'code', expr: e }; apply(); codeErr.textContent = 'ok: running'; codeErr.classList.remove('bad'); } })))),
    h('details', { class: 'zhow', open: true }, h('summary', { text: 'what can I use?' }),
      h('pre', { class: 'small zref', text:
`u, v   position from the centre (v goes up)
x, y   character column and row
d, a   distance from centre, angle
t      time in seconds
mx, my, md   mouse position, distance to mouse
sin cos tan abs sqrt pow exp log min max
floor ceil round fract mix clamp sign
noise(p,q) smooth noise   rnd(p,q) random
PI TAU   + - * / % ** < > == ? : && ||` })));

  // ---- save, share, wallpaper ----
  const nameIn = h('input', { class: 'zin', maxlength: 24, placeholder: 'name this design', 'aria-label': 'Design name' });
  const list = h('div', { class: 'zsaved' });
  const renderList = () => list.replaceChildren(...(store.zenSaved.length ? store.zenSaved.map((s, i) => h('div', { class: 'zsrow' },
    h('span', { class: 'zdot', color: s.cfg.c1, text: '█' }), h('span', { class: 'zdot', color: s.cfg.c2, text: '█' }),
    h('button', { type: 'button', class: 'zload', text: ' ' + s.name, onclick: () => { z = zclean(s.cfg); apply(); toast(`loaded "${s.name}"`); } }),
    h('button', { type: 'button', class: 'zdel', text: 'x', title: 'Delete', 'aria-label': `Delete ${s.name}`, onclick: () => { store.zenSaved.splice(i, 1); save(); renderList(); } }))) : [h('div', { class: 'muted small', text: 'nothing saved yet.' })]));
  renderList();
  const sizeSel = h('select', { class: 'zin', 'aria-label': 'Wallpaper size' },
    ...[['screen', `this screen (${Math.round(screen.width * (devicePixelRatio || 1))}×${Math.round(screen.height * (devicePixelRatio || 1))})`], ['4k', '4K desktop (3840×2160)'], ['5k', '5K iMac (5120×2880)'], ['phone', 'phone (1179×2556)']].map(([v, t]) => h('option', { value: v, text: t })));
  const recBtn = btn('record 10s video', () => record());
  const saveTab = h('div', {},
    row('save', nameIn, btn('save', () => {
      const name = nameIn.value.trim() || `design ${store.zenSaved.length + 1}`;
      store.zenSaved = [{ name, cfg: { ...z } }, ...store.zenSaved.filter((s) => s.name !== name)].slice(0, 30); save(); renderList(); nameIn.value = ''; toast(`saved "${name}"`);
    })),
    list,
    row('share', btn('copy link', async () => {
      const url = `${location.origin}${location.pathname}#/zen/${b64e(z)}`;
      try { await navigator.clipboard.writeText(url); toast('link copied: anyone who opens it sees your design'); } catch (e) { prompt('copy this link', url); }
    })),
    row('wallpaper', btn('set as wallpaper', () => wallpaperDialog({ zen: { ...z }, title: 'zen' }), { primary: true, title: 'Picture at your screen size, a live wallpaper link, or a looping video' })),
    row('', sizeSel, btn('download png', () => png())),
    row('', recBtn),
    h('details', { class: 'zhow' }, h('summary', { text: 'how do I set it as my wallpaper?' }),
      h('div', { class: 'small' },
        h('div', { text: 'mac: open the picture in Finder, right-click it → Set Desktop Picture. (or System Settings → Wallpaper → Add Photo.)' }),
        h('div', { text: 'windows: right-click the picture → Set as desktop background.' }),
        h('div', { text: 'iphone / android: save it to Photos → share → Use as Wallpaper.' }),
        h('div', { text: 'moving wallpaper: the video works with live-wallpaper apps, or set it as a screen saver.' }))));

  async function png() {
    const dpr = devicePixelRatio || 1;
    const [W, H] = { screen: [Math.round(screen.width * dpr), Math.round(screen.height * dpr)], '4k': [3840, 2160], '5k': [5120, 2880], phone: [1179, 2556] }[sizeSel.value];
    const k = Math.max(W, H) / Math.max(innerWidth, innerHeight);
    toast('drawing your wallpaper...');
    const blob = await plasma.exportPNG(W, H, k);
    download(blob, `codel-zen-${W}x${H}.png`); toast('saved: check your downloads');
  }
  async function record() {
    if (recBtn.disabled) return;
    recBtn.disabled = true; panel.classList.add('idle');
    const label = recBtn.querySelector('.bl');
    try {
      const blob = await plasma.record(10, (s) => { label.textContent = `recording... ${10 - s}`; });
      download(blob, `codel-zen.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`); toast('video saved: check your downloads');
    } catch (e) { toast(e.message); }
    recBtn.disabled = false; label.textContent = 'record 10s video'; wake();
  }
  function surprise() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const hue = () => { const hh = Math.random() * 360, f = (n) => { const k2 = (n + hh / 30) % 12, v = 0.62 - 0.38 * Math.max(-1, Math.min(k2 - 3, 9 - k2, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
    z = zclean({ ...z, mode: pick(ZMODES), c1: hue(), c2: hue(), chars: pick(Object.values(ZCHARS)), mirror: pick([0, 0, 2, 4, 6, 8]), scale: 0.6 + Math.random() * 1.6, contrast: 0.9 + Math.random() * 0.6, speed: 0.4 + Math.random() * 1.2 });
    apply();
  }

  const TABS = [['pattern', pattern], ['colour', colours], ['type', type], ['draw', draw], ['code', code], ['save', saveTab]];
  let tab = 'pattern';
  const body = h('div', { class: 'zbody' });
  const tabBar = h('div', { class: 'ztabs', role: 'tablist' }, ...TABS.map(([n, el]) => {
    const b = h('button', { type: 'button', role: 'tab', text: n, onclick: () => { tab = n; body.replaceChildren(el); tabBar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); } });
    b.setAttribute('aria-selected', String(n === tab));
    return b;
  }));
  body.replaceChildren(pattern);
  const panel = h('div', { class: 'zenpanel' }, win('ZEN STUDIO', [
    tabBar, body,
    h('div', { class: 'row zfoot' }, btn('ide panel', () => hide(true), { key: 'h' }), btn('leave', null, { href: '#/' })),
  ], { cls: 'solid', right: fromLink ? 'shared design' : 'make it yours' }));
  const show = h('button', { type: 'button', class: 'abtn zshow', onclick: () => hide(false) }, h('span', { class: 'bb', text: '[ ' }), h('span', { class: 'bl', text: '≡ zen studio' }), h('span', { class: 'bb', text: ' ]' }));
  const hide = (v) => { panel.classList.toggle('gone', v); show.classList.toggle('on', v); };
  main.replaceChildren(panel, show);
  apply();
  if (fromLink) { history.replaceState(null, '', '#/zen'); toast('opened a shared design: save it to keep it'); }

  // the panel fades while you play with the background, and comes back when you move near it
  let idle = 0;
  const wake = (e) => {
    panel.classList.remove('idle'); clearTimeout(idle);
    if (e && e.target && e.target.closest && e.target.closest('.zenpanel')) return;
    idle = setTimeout(() => { if (!panel.matches(':hover, :focus-within')) panel.classList.add('idle'); }, 4000);
  };
  const keys = (e) => {
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); location.hash = '#/'; }
    else if (e.key === 'h') hide(!panel.classList.contains('gone'));
  };
  addEventListener('pointermove', wake); addEventListener('keydown', keys); wake();
  onCleanup(() => { removeEventListener('pointermove', wake); removeEventListener('keydown', keys); clearTimeout(idle); document.body.classList.remove('zen'); plasma.setZen(null); plasma.clearInk(); });
}

/* ---------- campaign: season 1, 100 levels in 10 chapters. every 10th level is a boss ---------- */
function campaignView(chArg) {
  setTheme(false, true); setNav('campaign', 'campaign');
  const done = CAMPAIGN.filter((c) => cleared(store, c.n)).length;
  const nextN = (CAMPAIGN.find((c) => !cleared(store, c.n)) || CAMPAIGN[CAMPAIGN.length - 1] || { n: 1 }).n;
  const cur = Math.min(CHAPTERS.length || 1, Math.max(1, +chArg || Math.ceil(nextN / 10)));
  setStatus(`season ${SEASON.n} · ${done}/${SEASON.levels}`);
  const chap = CHAPTERS[cur - 1];
  const levelsOf = CAMPAIGN.filter((c) => c.chapter === cur);
  const levels = h('div', { class: 'clevels' }, ...levelsOf.map((c) => {
    const id = campaignId(c.n), pr = store.progress[id], open = levelOpen(store, c.n), ok = cleared(store, c.n), boss = c.n % 10 === 0;
    const state = ok ? (pr.best === 100 ? '★ 100%' : `✓ ${pr.best}%`) : open ? (pr && pr.runs.length ? `${pr.best}% · go again` : '▶ play') : '· locked';
    const inner = [h('span', { class: 'cnum', text: String(c.n).padStart(3, '0') }), h('span', { class: 'ctitle' }, c.title, boss ? h('span', { class: 'boss', text: ' BOSS' }) : '', c.budget ? h('span', { class: 'muted small', text: `  ${c.budget}ch` }) : ''), h('span', { class: `cstate ${ok ? 'ok' : open ? 'open' : ''}`, text: state })];
    return open ? h('a', { class: `clevel ${boss ? 'cboss' : ''}`, href: `#/play/${id}` }, ...inner) : h('div', { class: `clevel locked ${boss ? 'cboss' : ''}` }, ...inner);
  }));
  // the season map: one cell per level, a row per chapter, click a row to see it
  const map = h('div', { class: 'cmap' }, ...Array.from({ length: 10 }, (_, i) => {
    const ch = CHAPTERS[i], n0 = i * 10;
    const cells = Array.from({ length: 10 }, (_, j) => {
      const n = n0 + j + 1, built = n <= CAMPAIGN.length;
      return h('span', { class: !built ? 'cm-soon' : cleared(store, n) ? 'acc3' : levelOpen(store, n) ? 'acc' : 'cm-lock', text: !built ? '·' : cleared(store, n) ? '█' : levelOpen(store, n) ? '▓' : '░' });
    });
    const label = h('span', { class: 'cm-name', text: ch ? ch.name : 'coming soon' });
    const row = [h('span', { class: 'cm-n', text: `${String(n0 + 1).padStart(3, '0')} ` }), ...cells, ' ', label];
    return ch ? h('a', { class: `cm-row ${i + 1 === cur ? 'on' : ''}`, href: `#/campaign/${i + 1}` }, ...row) : h('div', { class: 'cm-row soon' }, ...row);
  }));
  main.replaceChildren(h('div', { class: 'page campaign' },
    win(`CHAPTER ${cur} · ${chap ? chap.name.toUpperCase() : ''}`, [
      h('p', { class: 'muted', text: chap ? chap.about : '' }),
      levels,
      h('div', { class: 'row' },
        cur > 1 ? btn('< chapter', null, { href: `#/campaign/${cur - 1}` }) : '',
        cur < CHAPTERS.length ? btn('chapter >', null, { href: `#/campaign/${cur + 1}` }) : ''),
      h('p', { class: 'small muted', text: `${CLEAR}%+ clears a level and opens the next. later levels have a character budget: too small to paste the picture in, so you have to find the rule.` }),
    ], { cls: 'solid', right: `levels ${(cur - 1) * 10 + 1}-${cur * 10}` }),
    win(`SEASON ${SEASON.n}`, [
      h('p', {}, h('b', { text: `${SEASON.levels} levels` }), ', 10 chapters, a boss every 10. from your first line of code to level 100, which is brutal.'),
      map,
      h('p', { class: 'small muted', text: `each clear: 25 ${BIT} + more the higher you go, +10 for 100%. chapter 1: the arcade song. level 50 and 100 unlock legendary gear.` }),
      CAMPAIGN.length < SEASON.levels ? h('p', { class: 'small acc2', text: `levels ${CAMPAIGN.length + 1}-${SEASON.levels} are on the way.` }) : '',
    ], { right: `${done}/${SEASON.levels}` })));
}

/* ---------- shop: a featured piece + 8 daily items, new stock every day at midnight ---------- */
const eqItem = (slot, fallback) => { const R = rewards(), id = (store.equip || {})[slot]; return item(id) && R.has(id) ? item(id) : item(fallback); };
/** Paint an element with a colour item (plain colour or an animated special). */
function paint(el, it) { if (!it) return el; if (it.css) el.classList.add(it.css); else el.style.color = it.hex; return el; }
/** A typed avatar is free and lives in store.myAv; equip.avatar = 'av-own' means it's the one in use. */
const OWN_AV = 'av-own';
const ownAvatar = (glyph) => ({ id: OWN_AV, type: 'avatar', name: 'your own', glyph });
/** The avatar in use: your typed one when it's on and still clean, else the equipped shop one. */
function myAvatar() {
  const own = (store.equip || {}).avatar === OWN_AV && cleanAvatar(store.myAv);
  return own ? ownAvatar(own) : eqItem('avatar', 'av-smile');
}
/** Someone else's avatar from a link or the server: shown as text only, capped, and replaced if it isn't friendly. */
const theirAvatar = (a, fallback = '(^_^)') => { const t = String(a || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 16); return t && isClean(t) ? t : fallback; };
/** Your avatar inside your frame, in your colour. Pass overrides to preview a single item. */
function avatarEl(o = {}) {
  const av = o.avatar || myAvatar(), fr = o.frame || eqItem('frame', 'fr-plain'), col = o.acolor || eqItem('acolor', 'ac-white');
  const [tl, t, tr, r, bl, b, br, l] = [...fr.chars], g = av.glyph, n = [...g].length + 2;
  const box = h('pre', { class: 'avbox' }, h('span', { class: 'avf', text: `${tl}${t.repeat(n)}${tr}\n${l} ` }), paint(h('span', { class: 'avg', text: g }), col), h('span', { class: 'avf', text: ` ${r}\n${bl}${b.repeat(n)}${br}` }));
  return box;
}
function itemPreview(it) {
  if (it.type === 'avatar') return avatarEl({ avatar: it });
  if (it.type === 'frame') return avatarEl({ frame: it });
  if (it.type === 'acolor') return avatarEl({ acolor: it });
  if (it.type === 'ncolor') return paint(h('b', { class: 'iprev', text: store.nick || 'your name' }), it);
  if (it.type === 'title') return h('span', { class: 'iprev acc2', text: `"${it.name}"` });
  if (it.type === 'theme') return h('span', { class: 'iprev', color: it.hex, text: '██████' });
  if (it.type === 'song') return h('span', { class: 'iprev acc', text: '♪ ♫ ♪' });
  if (it.type === 'zen') return h('span', { class: 'iprev' }, h('span', { color: it.look.c1, text: '▓▓▒▒' }), h('span', { color: it.look.c2, text: '▒▒░░' }));
  return '';
}
let previewT = 0;
function previewSong(song) {
  clearTimeout(previewT);
  if (!music.on) { store.music = music.set(true) ? 1 : 0; showMusic(); }
  music.setSong(song); toast('♪ preview: 12 seconds');
  previewT = setTimeout(() => music.setSong(songFor(document.body.classList.contains('xmas'))), 12000);
}
function buy(it, cost) {
  const R = rewards();
  if (R.has(it.id)) return toast('you already have it');
  if (R.w.balance < cost) return toast(`not enough bits: you need ${cost - R.w.balance} more`);
  if (!confirm(`Buy ${it.name} (${TYPE_ONE[it.type]}) for ${cost} ${BIT}?`)) return;
  (store.owned ||= {})[it.id] = cost; save();
  equipItem(it, true);
  toast(`${it.name} is yours, and it's on`);
  route();
}
/** Put an owned item on. */
function equipItem(it, quiet) {
  const eq = (store.equip ||= {});
  if (['avatar', 'acolor', 'ncolor', 'frame', 'title'].includes(it.type)) eq[it.type] = it.id;
  else if (it.type === 'song') { store.song = it.song; music.setSong(songFor(document.body.classList.contains('xmas'))); showMusic(); }
  else if (it.type === 'theme') { store.ctheme = it.name; setTheme(false, true); }
  else if (it.type === 'zen') { store.zenCfg = { ...(store.zenCfg || {}), mirror: 0, snow: false, scale: 1, contrast: 1, ...it.look }; if (!quiet) location.hash = '#/zen'; }
  save();
}
const shortDay = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).toLowerCase();
/** The line under a shop item that says how rare this moment is. */
function stockNote(it) {
  if (it.drop) return { cls: 'acc2', text: 'exclusive · today only · never returns' };
  const seen = lastSeen(it.id, today());
  if (!seen) return { cls: 'acc3', text: '✦ new: first time in the shop' };
  const d = Math.round((Date.parse(today()) - Date.parse(seen)) / 864e5);
  return d >= 14 ? { cls: 'acc3', text: `back after ${d} days` } : { cls: 'muted', text: `last seen ${d} days ago` };
}
function shopCard(it, R, kind) {
  const own = R.has(it.id), note = stockNote(it), label = kind === 'drop' ? `DROP · ${TYPE_ONE[it.type].toUpperCase()}` : kind ? `FEATURED · ${TYPE_ONE[it.type].toUpperCase()}` : TYPE_ONE[it.type].toUpperCase();
  return win(label, [
    h('div', { class: 'ibox' }, itemPreview(it)),
    h('div', { class: 'iname' }, h('b', { text: it.name }), ' ', h('span', { class: `rar r-${it.rarity}`, text: it.rarity }), it.sale ? h('span', { class: 'sale', text: ' -40% today' }) : ''),
    h('div', { class: `small ${note.cls}`, text: it.drop ? `${note.text} · ${shortDay(it.drop)}` : note.text }),
    h('div', { class: 'row' },
      own ? h('span', { class: 'acc3', text: '✓ owned' }) : btn(`${it.cost} ${BIT}`, () => buy(it, it.cost), { primary: R.w.balance >= it.cost, title: `buy for ${it.cost} bits` }),
      it.type === 'song' ? btn('listen', () => previewSong(it.song)) : ''),
  ], { cls: `shopitem ${kind ? 'featured' : ''} ${kind === 'drop' ? 'drop' : ''} r-${it.rarity} ${own ? 'owned' : ''}`, right: it.sale ? 'sale' : kind === 'drop' ? '1 day' : kind ? 'today' : '' });
}
/** When an item next turns up in the daily shop, as yyyy-mm-dd, or null (exclusive drops never come back). */
const nextInShop = (id) => nextSeen(id, today());
const CAT_ART = { avatar: '(^_^)', acolor: '▓▓▓', frame: '┌─┐', ncolor: 'Aa', title: '"…"', theme: '███', song: '♪♫', zen: '~≈~' };
/** The full catalog: every item grouped by what it changes. Buy here when it is in today's shop. */
function catalogView(type) {
  setTheme(false, true); setNav('shop', 'shop');
  const R = rewards(), stock = new Map(shopFor(today()).all.map((i) => [i.id, i]));
  const head = pageHead('SHOP', `> catalog · ${ITEMS.filter((i) => R.has(i.id)).length}/${ITEMS.length} collected`);
  const tabsS = h('div', { class: 'row' }, btn('today', null, { href: '#/shop' }), btn('catalog', null, { href: '#/shop/catalog', cls: 'on' }), h('span', { class: 'muted small' }, 'your bits ', h('b', { class: 'acc', text: `${BIT} ${R.w.balance}` })));
  if (!type || !TYPE_NAMES[type]) {
    setStatus('catalog · everything you can personalise');
    const secs = Object.entries(TYPE_NAMES).map(([t, label]) => {
      const all = ITEMS.filter((i) => i.type === t), mine = all.filter((i) => R.has(i.id)).length, inStock = all.filter((i) => stock.has(i.id)).length;
      return h('a', { class: 'catsec', href: `#/shop/catalog/${t}` }, h('pre', { class: 'tart', 'aria-hidden': 'true', text: `┌─────┐
│${center(CAT_ART[t], 5)}│
└─────┘` }),
        h('b', { text: label }), h('span', { class: 'muted small', text: `${mine}/${all.length} owned` }), h('span', { class: inStock ? 'acc3 small' : 'muted small', text: inStock ? `${inStock} in today's shop` : ' ' }), h('div', { class: 'bar small', text: `[${bar(Math.round((mine / all.length) * 100), 10)}]` }));
    });
    main.replaceChildren(h('div', { class: 'page shop' }, head, win('CATALOG', [tabsS, h('p', { class: 'muted small', text: 'everything in codel you can personalise. pick a section to browse it.' }), h('div', { class: 'catgrid' }, ...secs)], { cls: 'solid', right: `${Object.keys(TYPE_NAMES).length} sections` })));
    return;
  }
  setStatus(`catalog · ${TYPE_NAMES[type]}`);
  const list = ITEMS.filter((i) => i.type === type).sort((a, b) => (a.price || 0) - (b.price || 0));
  const cards = list.map((it) => {
    const own = R.has(it.id), st = stock.get(it.id), rar = rarityOf(it);
    let act;
    if (own) act = btn('use', () => { equipItem(it); toast(`${it.name} on`); route(); });
    else if (st) act = btn(`${st.cost} ${BIT}`, () => buy(it, st.cost), { primary: R.w.balance >= st.cost });
    else if (it.unlock) act = h('span', { class: 'muted small', text: 'earned by a badge' });
    else if (it.drop) act = h('span', { class: 'muted small', text: it.drop > today() ? `drops ${shortDay(it.drop)} · one day only` : `vaulted · was ${shortDay(it.drop)}` });
    else { const nx = nextInShop(it.id); act = h('span', { class: 'muted small', text: nx ? `in the shop ${shortDay(nx)}` : 'rare: watch the shop' }); }
    return h('div', { class: `catitem r-${rar} ${own ? 'owned' : ''}` },
      h('div', { class: 'ibox' }, itemPreview(it)),
      h('div', { class: 'iname' }, h('b', { text: it.name }), ' ', h('span', { class: `rar r-${rar}`, text: rar })),
      h('div', { class: 'row' }, own ? h('span', { class: 'acc3 small', text: isStarter(it) ? '✓ free for everyone' : '✓ owned' }) : h('span', { class: 'muted small', text: `${it.price} ${BIT}` }), act, it.type === 'song' ? btn('listen', () => previewSong(it.song)) : ''));
  });
  const types = Object.keys(TYPE_NAMES), at = types.indexOf(type);
  main.replaceChildren(h('div', { class: 'page shop' }, head, win(`CATALOG · ${TYPE_NAMES[type].toUpperCase()}`, [
    h('div', { class: 'row' }, btn('< all sections', null, { href: '#/shop/catalog' }), btn(`< ${TYPE_NAMES[types[(at + types.length - 1) % types.length]]}`, null, { href: `#/shop/catalog/${types[(at + types.length - 1) % types.length]}` }), btn(`${TYPE_NAMES[types[(at + 1) % types.length]]} >`, null, { href: `#/shop/catalog/${types[(at + 1) % types.length]}` })),
    h('div', { class: 'catlist' }, ...cards),
  ], { cls: 'solid', right: `${list.filter((i) => R.has(i.id)).length}/${list.length} owned` })));
}
function shopView(sub, type) {
  if (sub === 'catalog') return catalogView(type);
  setTheme(false, true); setNav('shop', 'shop'); setStatus('new stock every day at midnight');
  const R = rewards(), { featured, featured2, daily, drop } = shopFor(today()), nd = nextDrop(today());
  const n = daily.length + 2 + (drop ? 1 : 0);
  const teaser = nd ? win('NEXT DROP', [h('pre', { class: 'ibox tart', 'aria-hidden': 'true', text: '┌─────┐\n│  ?  │\n└─────┘' }),
    h('div', { class: 'small' }, h('b', { text: `a mystery ${TYPE_ONE[nd.type]}` }), ' ', h('span', { class: 'rar r-exclusive', text: 'exclusive' })),
    h('div', { class: 'muted small', text: `${shortDay(nd.drop)} · on sale for one day, then gone for good` })], { cls: 'shopitem teaser' }) : '';
  const clock = h('span', { class: 'acc2' }); countdownTo(clock, { big: false });
  const ownedN = ITEMS.filter((i) => R.has(i.id)).length;
  main.replaceChildren(h('div', { class: 'page shop' },
    pageHead('SHOP', `> ${n} items today${drop ? ' + an exclusive drop' : ''} · rare things only`),
    win('SHOP', [
      h('div', { class: 'row' }, btn('today', null, { href: '#/shop', cls: 'on' }), btn('catalog', null, { href: '#/shop/catalog', title: 'Browse everything, grouped by what it changes' })),
      h('div', { class: 'shophead' },
        h('div', {}, h('span', { class: 'muted', text: 'your bits ' }), h('b', { class: 'acc bits', text: `${BIT} ${R.w.balance}` }), h('span', { class: 'muted small', text: `  ·  collection ${ownedN}/${ITEMS.length}` })),
        h('div', {}, h('span', { class: 'muted', text: 'new stock in ' }), clock)),
      h('p', { class: 'muted small', text: `you never need the shop to play: every common look is already yours, and every mode and level opens by playing. the shop is only for rare pieces. nothing stays two days running, and exclusive drops are sold for one day and never come back.` }),
      h('div', { class: 'shoplay' }, h('div', { class: 'shopfeat' }, ...(drop ? [shopCard(drop, R, 'drop')] : []), shopCard(featured, R, 'feat'), shopCard(featured2, R, 'feat'), teaser), h('div', { class: 'shopgrid' }, ...daily.map((it) => shopCard(it, R)))),
      h('details', { class: 'zhow' }, h('summary', { text: 'how do I earn bits?' }), h('pre', { class: 'small zref', text:
`welcome gift                  ${BIT} 100
finish a puzzle               ${BIT} 1 per 10%
100% on a puzzle              ${BIT} +10
advent door                   ${BIT} +5
clear a campaign level        ${BIT} 25 + level/2 (+10 for 100%)
win a versus round            ${BIT} 15
every badge                   ${BIT} ${BADGE_BITS}

common items (under ${FREE_BELOW} ${BIT}) are free for everyone.
if you bought any before, those bits are back in your wallet.` })),
    ], { cls: 'solid', right: today() })));
}


/* ---------- page headers: a glowing block-letter title like the home logo ---------- */
const BLK = {
  S: ['████', '█   ', '████', '   █', '████'], H: ['█  █', '█  █', '████', '█  █', '█  █'], O: ['████', '█  █', '█  █', '█  █', '████'],
  P: ['████', '█  █', '████', '█   ', '█   '], R: ['███ ', '█  █', '███ ', '█ █ ', '█  █'], F: ['████', '█   ', '███ ', '█   ', '█   '],
  I: ['███', ' █ ', ' █ ', ' █ ', '███'], T: ['███', ' █ ', ' █ ', ' █ ', ' █ '], Y: ['█ █', '█ █', ' █ ', ' █ ', ' █ '], L: ['█   ', '█   ', '█   ', '█   ', '████'], E: ['████', '█   ', '███ ', '█   ', '████'],
  V: ['█   █', '█   █', '█   █', ' █ █ ', '  █  '], U: ['█  █', '█  █', '█  █', '█  █', '████'],
};
function pageHead(word, tagline, extra) {
  const rows = [0, 1, 2, 3, 4].map((r) => [...word].map((c) => BLK[c][r]).join('  '));
  const tag = h('p', { class: 'tagline acc2' });
  const el = h('header', { class: 'pagehead' }, h('pre', { class: 'logo phlogo', 'aria-label': word.toLowerCase(), text: rows.join('\n') }), tag, extra || '');
  typeInto(tag, tagline);
  return el;
}

/* ---------- history: the story of coding, then the hits you can open in the studio ---------- */
/** Load a program into the studio. Whatever was there is kept first (code book > my code). */
function openInStudio(code, w, hh, what) {
  const st = store.studio;
  const kept = backupStudio(st.code);
  st.code = code; st.v2 = 1;
  let i = SIZES.findIndex(([a, b]) => a === w && b === hh);
  if (i < 0) i = SIZES.findIndex(([a, b]) => a >= w && b >= hh); // the smallest canvas the picture fits in
  if (i >= 0) st.size = i;
  save(); location.hash = '#/studio';
  toast(kept ? `${what} is in the studio. your old code is safe: code book > my code` : `${what} is in the studio`);
}
/** Every era and every hit on one line, oldest first. */
const yearNum = (y) => (y === 'today' ? 2026 : parseInt(y, 10) + (/s$/.test(y) ? 0.5 : 0));
const TIMELINE = [...ERAS.map((e) => ({ ...e, kind: 'era', key: e.id, id: `e-${e.id}`, deep: DEEP[e.id] })), ...HITS.map((x) => ({ ...x, kind: 'hit', title: x.name, why: x.blurb, deep: DEEP[`hit:${x.id}`] }))]
  .map((x, i) => ({ ...x, n: x.sort ?? yearNum(x.year), o: i }))
  .sort((a, b) => a.n - b.n || (a.kind === b.kind ? a.o - b.o : a.kind === 'era' ? -1 : 1));
const HUES = ['#00d4ff', '#ff4a5a', '#ffb000', '#39ff6a', '#a98bff', '#ff4fd8'];
const hueOf = (x) => HUES[Math.max(0, Math.min(HUES.length - 1, Math.floor((x.n - 1800) / 40)))];
/** Scramble text into place, like a signal locking on. */
function scrambleTo(el, text, ms = 420) {
  if (reduceMo()) { el.textContent = text; return; }
  const glyphs = '<>/\\|#%&*+=?01', t0 = performance.now(), id = (el._scr = (el._scr || 0) + 1);
  const tick = (now) => {
    if (el._scr !== id) return;
    const k = Math.min(1, (now - t0) / ms), fixed = Math.floor(k * text.length);
    el.textContent = [...text].map((c, i) => (i < fixed || c === ' ' ? c : glyphs[(Math.random() * glyphs.length) | 0])).join('');
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
/** Play a hit live in the locked sandbox, in a pop-up terminal. */
function playHit(hit) {
  const dlg = $('#resDlg'), out = h('div', { class: 'stdout' });
  const live = liveCanvas({ onError: (e) => out.append(h('div', { class: 'err', text: `error: ${e}` })) });
  const box = h('div', { class: 'livebox hitlive' }, live.el);
  $('#resBody').replaceChildren(win(`PLAY · ${hit.name.toUpperCase()}`, [box, out,
    h('div', { class: 'row' }, btn('open in studio', () => { closeRes(); openInStudio(hit.code, hit.w, hit.h, hit.name); }, { primary: true }), btn('close', () => closeRes()))],
  { cls: 'solid hot termpop crt', right: hit.year }));
  if (!dlg.open) dlg.showModal();
  const stop = () => { live.stop(); dlg.removeEventListener('close', stop); };
  dlg.addEventListener('close', stop);
  live.run(hit.code, hit.w, hit.h);
}
/**
 * HISTORY, after the portfolio's channel pages: one stop fills the screen at a time. The whole timeline stays
 * on a rail at the top (click any node); ← → / swipe / wheel / the buttons move block by block.
 * "more info" opens the deeper layer (people, what changed, the longer story); "try it" swaps the picture
 * for a hands-on toy; classic programs can be played, built step by step, or opened in the studio.
 */
function historyView(sub, id) {
  setTheme(false, true); setNav('history', 'history');
  const want = sub === 'hits' ? id : sub; // old #/history/hits/<id> links still land on the right stop
  let at = Math.max(0, TIMELINE.findIndex((x) => x.id === want)), stopToy = () => {}, stopType = () => {}, moreOpen = false;
  const N = TIMELINE.length, interactive = TIMELINE.filter((x) => x.kind === 'hit' || x.try).length;
  // top bar: mark, channel + title, timecode
  const ch = h('span', { class: 'hvch' }), tc = h('span', { class: 'hvtc', 'aria-hidden': 'true' });
  const top = h('div', { class: 'hvtop' }, h('span', { class: 'hvmark', text: '~/history' }), h('span', { class: 'hvrec', 'aria-hidden': 'true' }), ch, tc);
  // rail: every stop as a square node on one line, the fill runs up to the current one
  const fill = h('div', { class: 'hvfill' });
  const nodes = TIMELINE.map((x, i) => {
    const n = h('button', { type: 'button', class: `hvnode ${x.kind}`, 'aria-label': `${x.year}: ${x.title}`, title: `${x.year} · ${x.title}` }, h('i', { 'aria-hidden': 'true' }), h('span', { class: 'hvlab', text: x.year }));
    n.style.setProperty('--hue', hueOf(x));
    n.addEventListener('click', () => go(i));
    return n;
  });
  const rail = h('nav', { class: 'hvrail', 'aria-label': 'Timeline: every stop' }, h('div', { class: 'hvline', 'aria-hidden': 'true' }, fill), h('div', { class: 'hvnodes' }, ...nodes));
  // the stage: one big card
  const date = h('div', { class: 'hvdate', 'aria-hidden': 'true' }), title = h('h2', { class: 'hvtitle' }), copy = h('p', { class: 'hvcopy' });
  const list = h('ul', { class: 'hvlist' }), more = h('div', { class: 'hvmore', hidden: true }), acts = h('div', { class: 'hvacts' });
  const right = h('div', { class: 'hvright' });
  const left = h('div', { class: 'hvleft' }, date, title, copy, list, more, acts);
  const card = h('article', { class: 'hvcard', 'aria-live': 'polite' }, left, right);
  const stage = h('section', { class: 'hvstage' }, card);
  // footer: prev / count / next, and a typed status line
  const count = h('span', { class: 'hvcount' });
  const prevB = btn('◀ prev', () => go(at - 1), { title: 'Previous stop (←)' }), nextB = btn('next ▶', () => go(at + 1), { primary: true, title: 'Next stop (→)' });
  const status = h('div', { class: 'hstatus' }, h('span', { class: 'tprompt', text: '> ' }), h('span', { class: 'hstxt' }), h('span', { class: 'tcur', 'aria-hidden': 'true', text: '▌' }));
  const foot = h('div', { class: 'hvfoot' }, status, h('div', { class: 'hvnav' }, prevB, count, nextB));

  const showArt = (x) => {
    stopToy(); stopToy = () => {};
    if (x.kind === 'era') { right.replaceChildren(h('pre', { class: 'hvart', 'aria-hidden': 'true', text: x.art })); return; }
    const pic = h('div', { class: 'hitpic' });
    right.replaceChildren(pic);
    runCode(x.code, x.w, x.h).then((res) => { if (TIMELINE[at] === x && res.rows && res.rows.length) fitInto(pic, gridEl(res.rows, { tint: true }), x.w, x.h, { max: 14 }); });
  };
  const showToy = (x) => {
    stopToy();
    const box = h('div', { class: 'hvtry', role: 'region', 'aria-label': `try it: ${x.title}` });
    right.replaceChildren(box);
    try { stopToy = TRY[x.try](box, { reduce: reduceMo(), runCode }) || (() => {}); } catch (e) { box.textContent = 'this one could not start here.'; stopToy = () => {}; }
  };
  const setMore = (open) => { moreOpen = open; more.hidden = !open; left.classList.toggle('deep', open); };

  function go(i, first) {
    const was = at;
    at = Math.max(0, Math.min(N - 1, i));
    if (at === was && !first) return;
    const x = TIMELINE[at], hue = hueOf(x);
    for (const el of [card, fill, top]) el.style.setProperty('--hue', hue);
    nodes.forEach((n, k) => { n.classList.toggle('on', k === at); n.classList.toggle('past', k < at); if (k === at) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current'); });
    fill.style.width = `${N > 1 ? (at / (N - 1)) * 100 : 0}%`;
    ch.textContent = `CH ${String(at + 1).padStart(2, '0')} · ${x.year} · ${x.title.toUpperCase()}`;
    scrambleTo(date, x.year === 'today' ? 'TODAY' : x.year.toUpperCase());
    title.textContent = x.title; copy.textContent = x.why;
    list.replaceChildren(...(x.kind === 'era' ? x.changed || [] : x.steps.slice(0, 3)).map((t) => h('li', { text: t })));
    const d = x.deep || {}, src = d.src || [];
    const srcList = src.length ? h('div', { class: 'hvsrc' }, h('b', { text: `sources · ${src.length}` }),
      h('ol', {}, ...src.map(([label, url]) => h('li', {}, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: label }), h('span', { class: 'hvhost', text: ` · ${new URL(url).hostname.replace(/^www\./, '')} ↗` }))))) : '';
    const next = TIMELINE[at + 1];
    const ledEl = d.led ? h('p', { class: 'hvled' }, h('b', { text: 'what came next · ' }), d.led, next ? ' ' : '', next ? h('button', { type: 'button', class: 'linkish', text: `→ ${next.year} ${next.title}`, onclick: () => go(at + 1) }) : '') : '';
    more.replaceChildren(...(x.kind === 'era'
      ? [h('div', { class: 'hvpeople' }, h('b', { text: 'who · ' }), x.people || ''), h('p', { class: 'hvlede', text: x.more || '' }), ...(d.story || []).map((t) => h('p', { text: t })), ledEl, srcList]
      : [h('ol', { class: 'small' }, ...x.steps.map((t) => h('li', { text: t }))), h('pre', { class: 'hitcode', text: x.code }), srcList]));
    setMore(false);
    const moreB = btn('go deeper', () => { setMore(!moreOpen); moreB.querySelector('.bl').textContent = moreOpen ? 'less' : 'go deeper'; }, { title: x.kind === 'era' ? 'The full story: people, context, what came next and sources' : 'Step by step, with the code and sources' });
    acts.replaceChildren(moreB);
    if (src.length) acts.append(btn(`sources ${src.length}`, () => { setMore(true); moreB.querySelector('.bl').textContent = 'less'; srcList.scrollIntoView({ block: 'nearest', behavior: reduceMo() ? 'auto' : 'smooth' }); }, { title: 'Where to read more: museums, original papers and encyclopedias' }));
    if (x.kind === 'era') {
      if (x.try) acts.append(btn('try it ▶', () => showToy(x), { primary: true, title: 'A hands-on toy for this stop' }));
      const hit = x.hit && TIMELINE.findIndex((y) => y.kind === 'hit' && y.id === x.hit);
      if (hit >= 0 && hit !== false) acts.append(btn(`the code: ${TIMELINE[hit].title}`, () => go(hit)));
    } else {
      acts.append(btn('play ▶', () => playHit(x), { primary: true, title: 'Run it live, in the locked sandbox' }),
        btn('build it', () => { setMore(true); moreB.querySelector('.bl').textContent = 'less'; }, { title: 'Step by step: how it works, with the code' }),
        btn('open in studio', () => openInStudio(x.code, x.w, x.h, x.title)),
        btn('copy', async () => { try { await navigator.clipboard.writeText(x.code); toast('code copied'); } catch (e) { toast('copy failed'); } }));
    }
    showArt(x);
    count.textContent = `${at + 1} / ${N}`;
    prevB.disabled = at === 0; nextB.disabled = at === N - 1;
    if (!reduceMo() && !first) { card.classList.remove('in-l', 'in-r'); void card.offsetWidth; card.classList.add(at > was ? 'in-r' : 'in-l'); }
    stopType(); const stEl = status.querySelector('.hstxt'); stEl.textContent = '';
    const st0 = typeInto(stEl, `${x.year} · ${x.title.toLowerCase()}${x.kind === 'hit' ? ' · runnable' : x.try ? ' · try it' : ''}`, { cps: 90 });
    stopType = () => { st0(); };
    setStatus(`history · ${at + 1}/${N} · ${x.year} · ${x.title}`);
    history.replaceState(null, '', `#/history/${x.id}`);
  }
  // move block by block: keys, the wheel (one stop per notch), swipes
  const inToy = (t) => t.closest?.('.hvtry, input, textarea, select, .hitcode');
  const keys = (e) => {
    if (inToy(e.target) || $('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { go(at + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go(at - 1); e.preventDefault(); }
    else if (e.key === 'Home') { go(0); e.preventDefault(); } else if (e.key === 'End') { go(N - 1); e.preventDefault(); }
  };
  addEventListener('keydown', keys); onCleanup(() => removeEventListener('keydown', keys));
  let wheelT = 0;
  const wrap = h('div', { class: 'page history hv' }, top, rail, stage, foot);
  wrap.addEventListener('wheel', (e) => {
    if (inToy(e.target) || (e.target.closest?.('.hvleft.deep') && left.scrollHeight > left.clientHeight)) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 4) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelT < 420) return; wheelT = now;
    go(at + Math.sign(d));
  }, { passive: false });
  let sw = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !inToy(e.target)) sw = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointerup', (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1)); });
  stage.addEventListener('pointercancel', () => { sw = null; });
  // the timecode ticks like the portfolio's
  const t0 = performance.now();
  const tcTick = setInterval(() => { if (document.hidden) return; const s2 = Math.floor((performance.now() - t0) / 1000), ff = Math.floor(((performance.now() - t0) % 1000) / 40); tc.textContent = [Math.floor(s2 / 3600), Math.floor(s2 / 60) % 60, s2 % 60, ff].map((v) => String(v).padStart(2, '0')).join(':'); }, 120);
  onCleanup(() => { clearInterval(tcTick); stopToy(); });
  rail.title = `${N} stops · ${interactive} you can try`;
  main.replaceChildren(wrap);
  go(at, true);
}

/* ---------- profile: who you are, what you have earned ---------- */
function profileView() {
  setTheme(false, true); setNav('profile', 'profile'); setStatus('your profile');
  const R = rewards(), st = streaks();
  const title = eqItem('title', 'ti-new'), ncol = eqItem('ncolor', 'nc-white');
  const nick = h('input', { class: 'zin pnick', maxlength: 16, value: store.nick || '', placeholder: 'leaderboard name', spellcheck: 'false', 'aria-label': 'Leaderboard name' });
  paint(nick, ncol);
  nick.addEventListener('change', () => { store.nick = nick.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16); nick.value = store.nick; save(); toast(store.nick ? `hi, ${store.nick}` : 'name cleared'); });
  const doors = ADVENT.filter((d) => store.progress[adventId(d.n)]?.done).length;
  const camp = CAMPAIGN.filter((c) => cleared(store, c.n)).length;
  const idTxt = `#${store.fid}`;
  const card = win('PROFILE', [
    h('div', { class: 'pcard' },
      avatarEl(),
      h('div', {},
        h('div', { class: 'row' }, nick),
        h('div', { class: 'acc2', text: title.name }),
        h('div', { class: 'muted small' }, `player ${idTxt} · `, h('button', { type: 'button', class: 'linkish', text: 'copy my versus link', onclick: () => copyLink(vsInviteUrl()) })),
        h('div', { class: 'bits' }, h('b', { class: 'acc', text: `${BIT} ${R.w.balance}` }), h('span', { class: 'muted small', text: ` bits · ${R.w.earned} earned, ${R.w.spent} spent` })))),
    h('pre', { class: 'pstats', text:
`solved   ${String(st.solved).padStart(4)}     perfect  ${String(st.perfect).padStart(4)}
streak   ${String(st.cur).padStart(4)}     best     ${String(st.best).padStart(4)}
doors    ${String(doors).padStart(2)}/25     versus   ${String((store.vsHist || []).filter((x) => x.won).length).padStart(4)} won` }),
    h('div', { class: 'row' }, btn('shop', null, { href: '#/shop', primary: true }), btn('campaign', null, { href: '#/campaign' }), btn('versus', null, { href: '#/versus' })),
  ], { cls: 'solid', right: `${R.badges.size}/${BADGES.filter((b) => !b.retired || R.badges.has(b.id)).length} badges` });
  const badges = win('BADGES', h('div', { class: 'badges' }, ...BADGES.filter((b) => !b.retired || R.badges.has(b.id)).map((b) => {
    const got = R.badges.has(b.id);
    return h('div', { class: `badge ${got ? 'got' : ''}`, title: `${b.name}: ${b.how}` },
      h('span', { class: 'bglyph', text: `[${b.glyph}]` }), h('span', { class: 'bname', text: b.name }), h('span', { class: 'bhow small', text: got ? `+${BADGE_BITS} ${BIT}` : b.how }));
  })), { right: `+${BADGE_BITS} ${BIT} each` });
  // collection: what you own, tap to use it
  const inUse = (it) => {
    const eq = store.equip || {};
    if (it.type === 'avatar' && myAvatar().id === OWN_AV) return false;
    if (['avatar', 'acolor', 'ncolor', 'frame', 'title'].includes(it.type)) return (eq[it.type] && R.has(eq[it.type]) ? eq[it.type] : { avatar: 'av-smile', acolor: 'ac-white', ncolor: 'nc-white', frame: 'fr-plain', title: 'ti-new' }[it.type]) === it.id;
    if (it.type === 'song') return (store.song || 'auto') === it.song;
    if (it.type === 'theme') return store.ctheme === it.name;
    return false;
  };
  const coll = win('COLLECTION', h('div', { class: 'coll' }, ...Object.entries(TYPE_NAMES).map(([type, label]) => {
    const all = ITEMS.filter((i) => i.type === type), mine = all.filter((i) => R.has(i.id));
    return h('div', { class: 'zrow' },
      h('span', { class: 'zlab', text: label }),
      h('div', { class: 'zchips' }, ...mine.map((it) => {
        const b = h('button', { type: 'button', 'aria-pressed': String(inUse(it)), title: `use ${it.name}`, text: it.type === 'avatar' ? it.glyph : it.name, onclick: () => { equipItem(it); toast(`${it.name} on`); route(); } });
        if (it.type === 'acolor' || it.type === 'ncolor') paint(b, it);
        return b;
      }), all.length > mine.length ? h('a', { class: 'more', href: '#/shop', text: `+${all.length - mine.length} more` }) : ''));
  })), { right: 'tap to use' });
  // one screen: the profile card stays put, everything else is a tab in one panel beside (or under) it
  const tabs = [['avatar', 'avatar', avatarMaker], ['items', 'items', () => coll], ['badges', 'badges', () => badges], ['account', 'you, anywhere', accountWin], ['devices', 'devices', devicesWin]];
  main.replaceChildren(h('div', { class: 'page profile' }, pageHead('PROFILE', `> ${store.nick || 'player'} · ${R.badges.size} badges · ${BIT} ${R.w.balance}`), card, tabPanel(tabs, 'profile')));
}

/** One panel with a row of tabs: only the chosen tab's window is shown, so a page with many parts fits one screen.
    tabs: [[id, label, make() -> win]]. The choice is remembered for this visit only (no storage). */
const tabPick = {};
function tabPanel(tabs, key) {
  const strip = h('div', { class: 'tabstrip', role: 'tablist' });
  const box = h('div', { class: 'tabbox' });
  const show = (id) => {
    tabPick[key] = id;
    const t = tabs.find((x) => x[0] === id) || tabs[0];
    strip.querySelectorAll('button').forEach((b) => { const on = b.dataset.t === t[0]; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    box.replaceChildren(t[2]());
  };
  for (const [id, label] of tabs) strip.append(h('button', { type: 'button', role: 'tab', 'data-t': id, text: label, onclick: () => show(id) }));
  strip.addEventListener('keydown', (e) => {
    const i = tabs.findIndex((x) => x[0] === tabPick[key]), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d == null) return;
    e.preventDefault(); e.stopPropagation();
    show(tabs[(i + d + tabs.length) % tabs.length][0]); strip.querySelector('[aria-selected="true"]').focus();
  });
  show(tabPick[key] || tabs[0][0]);
  return h('div', { class: 'tabpanel' }, strip, box);
}

/** Type your own avatar: free, one line of ASCII, previewed live in your frame and colour. */
function avatarMaker() {
  const using = myAvatar().id === OWN_AV;
  const inp = h('input', { class: 'zin avin', maxlength: AV_MAX, value: store.myAv || '', placeholder: '(o_o)', spellcheck: 'false', autocomplete: 'off', 'aria-label': `Type your avatar, up to ${AV_MAX} characters`, 'aria-describedby': 'avnote' });
  const prev = h('div', { class: 'avprev', 'aria-live': 'polite' });
  const note = h('div', { id: 'avnote', class: 'muted small' });
  const useB = btn(using ? 'saved' : 'use it', () => save1(), { primary: true });
  const check = () => {
    const raw = inp.value, a = cleanAvatar(raw), left = AV_MAX - raw.length;
    let msg = `${left} of ${AV_MAX} left · letters, numbers and symbols on your keyboard (ascii), one line`, bad = false;
    if (raw.trim() && !/^[\x20-\x7e]*$/.test(raw)) { msg = 'only keyboard characters (ascii): no emoji or accents'; bad = true; }
    else if (raw.trim() && !a) { msg = 'please pick something friendlier'; bad = true; }
    note.textContent = msg; note.classList.toggle('bad', bad);
    prev.replaceChildren(avatarEl({ avatar: ownAvatar(a || (raw.trim() ? '?' : '(o_o)')) }));
    useB.disabled = !a; useB.textContent = using && a === store.myAv ? 'saved' : 'use it';
  };
  function save1() {
    const a = cleanAvatar(inp.value);
    if (!a) return toast('that avatar can\'t be used');
    store.myAv = a; (store.equip ||= {}).avatar = OWN_AV; save();
    toast(`${a} is your avatar now`); vsApi('hello'); route();
  }
  inp.addEventListener('input', check);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save1(); } });
  const reset = btn('reset', () => {
    delete store.myAv; if ((store.equip || {}).avatar === OWN_AV) delete store.equip.avatar; save();
    toast('back to your shop avatar'); vsApi('hello'); route();
  });
  check();
  return win('TYPE YOUR AVATAR', [h('div', { class: 'avmake' }, prev, h('div', { class: 'avside' }, inp, note, h('div', { class: 'row' }, useB, reset)))], { right: 'free' });
}

/* ---------- devices: move a profile between devices with a short code (online) or a link / file (anywhere) ---------- */
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function packProfile() {
  const { vsSyncedAt, vsSrvUnread, ...keep } = store;
  const data = new TextEncoder().encode(JSON.stringify({ v: 1, at: Date.now(), s: keep }));
  if (typeof CompressionStream === 'undefined') return `r${b64u(data)}`;
  const z = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return `z${b64u(z)}`;
}
async function unpackProfile(t) {
  try {
    t = String(t || '').trim();
    let bytes = unb64u(t.slice(1));
    if (t[0] === 'z') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if (t[0] !== 'r') return null;
    const o = JSON.parse(new TextDecoder().decode(bytes));
    return o && o.v === 1 && o.s && typeof o.s === 'object' && /^[a-f0-9]{32}$/.test(o.s.player || '') ? o : null;
  } catch (e) { return null; }
}
/** Merge a restored profile into this device. Best scores win, collections join up, the restored identity is kept.
    Studio code already on this device is never overwritten. */
function mergeProfile(inc) {
  const a = store, b = inc.s;
  for (const [id, p] of Object.entries(b.progress || {})) {
    const q = a.progress[id];
    if (!p || !Array.isArray(p.runs)) continue;
    if (!q || (p.best || 0) > (q.best || 0) || ((p.best || 0) === (q.best || 0) && p.runs.length > q.runs.length)) a.progress[id] = { ...p, code: p.code || q?.code || '' };
  }
  a.owned = { ...(b.owned || {}), ...(a.owned || {}) };
  a.likes = { ...(b.likes || {}), ...a.likes };
  a.challenges = { ...(b.challenges || {}), ...a.challenges };
  a.vs ||= {};
  for (const [id, f] of Object.entries(b.vs || {})) if (!a.vs[id] || (f.t || 0) > (a.vs[id].t || 0)) a.vs[id] = f;
  const seen = new Set((a.inbox || []).map((x) => x.key || x.t));
  a.inbox = [...(a.inbox || []), ...(b.inbox || []).filter((x) => !seen.has(x.key || x.t))].sort((x, y) => y.t - x.t).slice(0, 60);
  const ts = new Set((a.vsHist || []).map((x) => x.t));
  a.vsHist = [...(a.vsHist || []), ...(b.vsHist || []).filter((x) => !ts.has(x.t))].sort((x, y) => y.t - x.t).slice(0, 100);
  if (!a.studio || !a.studio.code) a.studio = b.studio || a.studio;
  for (const k of ['player', 'fid', 'nick', 'equip', 'ctheme', 'customColor', 'song', 'zenCfg']) if (b[k] != null && b[k] !== '') a[k] = b[k];
  for (const [k, v] of Object.entries(b)) if (!(k in a)) a[k] = v;
  a.seenHelp = 1; save();
}
async function exportProfile(out) {
  out.replaceChildren(h('p', { class: 'loading small', text: 'packing your profile' }));
  const blob = await packProfile();
  if (!API_OFF) {
    const r = await api('sync', { op: 'save', player: store.player, blob });
    if (r && r.code) {
      const link = `${location.origin}${location.pathname}#/restore/${r.code}`;
      out.replaceChildren(h('p', { text: 'on your other device, open codel > profile > restore and type:' }), h('pre', { class: 'acc3 synccode', text: bigText(r.code) }), h('p', { class: 'acc3', text: r.code.split('').join(' ') }),
        h('p', { class: 'muted small', text: `or open this link there. it works for ${r.days} days, and making a new code cancels the old one.` }),
        h('div', { class: 'row' }, btn('copy link', () => copyLink(link, 'restore link copied')), btn('copy code', async () => { try { await navigator.clipboard.writeText(r.code); toast('code copied'); } catch (e) { prompt('your code', r.code); } })));
      return;
    }
  }
  const link = `${location.origin}${location.pathname}#/restore/d/${blob}`;
  out.replaceChildren(
    h('p', { text: 'send this to your other device and open it there (it holds your whole profile, so keep it private):' }),
    h('div', { class: 'row' }, btn('copy transfer link', () => copyLink(link, 'transfer link copied'), { primary: true }), btn('download file', () => { download(new Blob([blob], { type: 'text/plain' }), `codel-profile-${today()}.codel`); toast('saved: open it from profile > restore on the other device'); })),
    h('p', { class: 'muted small', text: `${Math.ceil(link.length / 1024)} KB link. short codes switch on with online play.` }));
}
/** #/restore/<CODE> or #/restore/d/<data>: show what is in it, then merge on a yes. */
async function restoreView(a1, a2) {
  setTheme(false, true); setNav('profile', 'restore');
  main.replaceChildren(h('p', { class: 'loading', text: 'opening profile' }));
  let blob = a1 === 'd' ? a2 : null;
  if (!blob && a1) { const r = await api('sync', { op: 'load', code: a1 }); blob = r && r.blob; if (!blob) { toast((r && r.error) || 'could not reach the server'); location.hash = '#/profile'; return; } }
  const inc = await unpackProfile(blob);
  if (!inc) { toast('that profile link is broken'); location.hash = '#/profile'; return; }
  history.replaceState(null, '', '#/restore');
  const b = inc.s, pv = Object.values(b.progress || {});
  const same = b.player === store.player;
  main.replaceChildren(h('div', { class: 'page center' }, win('RESTORE PROFILE', [
    h('p', { class: 'acc', text: `# ${b.nick || 'a codel player'} · saved ${new Date(inc.at).toLocaleString()}` }),
    h('pre', { class: 'pstats', text: `solved   ${String(pv.filter((p) => p.done).length).padStart(4)}
perfect  ${String(pv.filter((p) => p.best === 100).length).padStart(4)}
friends  ${String(Object.keys(b.vs || {}).length).padStart(4)}
items    ${String(Object.keys(b.owned || {}).length).padStart(4)}` }),
    h('p', { text: same ? 'this is the profile already on this device: merging just tops it up.' : 'merge it into this device: best scores win, items and friends join up, and this device takes that profile\'s name and ids. studio code already here stays as it is.' }),
    h('div', { class: 'row' }, btn('merge into this device', () => { mergeProfile(inc); toast(`welcome back${store.nick ? `, ${store.nick}` : ''}`); location.hash = '#/profile'; }, { primary: true }), btn('cancel', null, { href: '#/profile' })),
  ], { cls: 'solid hot', right: 'devices' })));
}
/* ---------- account: a unique name + a secret phrase you type once on each device. that's you, anywhere ---------- */
const SECRET_WORDS = 'frost pixel candle comet ember holly maple orbit tinsel cocoa sleigh glacier lantern meteor nebula quartz raven sprout thimble velvet walnut yonder zephyr acorn breeze cobalt dynamo falcon garnet harbor island jasper koala lemon mango nova otter pepper quill river saffron tundra umbra violet willow xylo yeti zinc amber bramble cedar delta echo fable gizmo hazel ivory juniper kettle lotus marble'.split(' ');
const suggestSecret = () => { const r = crypto.getRandomValues(new Uint32Array(4)); return `${SECRET_WORDS[r[0] % 64]}-${SECRET_WORDS[r[1] % 64]}-${SECRET_WORDS[r[2] % 64]}-${10 + (r[3] % 90)}`; };
let acctLast = '';
async function acctPush(force) {
  if (!store.account || API_OFF) return;
  const { vsSyncedAt, vsSrvUnread, ...keep } = store, sig = JSON.stringify(keep).length + ':' + (keep.progress ? Object.keys(keep.progress).length : 0) + ':' + JSON.stringify(keep.owned || {}).length + ':' + JSON.stringify(keep.vs || {}).length;
  if (!force && sig === acctLast) return;
  const r = await api('account', { op: 'push', player: store.player, blob: await packProfile() });
  if (r && r.ok) { acctLast = sig; store.accountAt = Date.now(); save(); }
  else if (r && r.error === 'not signed in') { delete store.account; save(); }
  return r;
}
setInterval(() => acctPush(), 90e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') acctPush(); });
function accountWin() {
  const out = h('div', { class: 'syncout', 'aria-live': 'polite' });
  if (API_OFF) return win('YOU, ANYWHERE', [h('p', { class: 'small', text: 'soon: pick a name and a secret phrase, type them once on any device, and it is you. this switches on with the codel server. until then, move your profile with a transfer link below.' })], { right: 'soon' });
  if (store.account) {
    const old = h('input', { class: 'zin', type: 'password', maxlength: 64, placeholder: 'current secret', 'aria-label': 'Current secret phrase', autocomplete: 'current-password' });
    const nw = h('input', { class: 'zin', type: 'text', maxlength: 64, placeholder: 'new secret phrase', 'aria-label': 'New secret phrase', autocomplete: 'new-password', spellcheck: 'false' });
    const change = h('div', { class: 'hidden' }, h('div', { class: 'zrow' }, old), h('div', { class: 'zrow' }, nw, btn('suggest', () => { nw.value = suggestSecret(); })), btn('save new secret', async () => {
      const r = await api('account', { op: 'secret', player: store.player, old: old.value, secret: nw.value });
      if (!r || r.error) return toast(r ? r.error : 'offline: try again');
      old.value = nw.value = ''; change.classList.add('hidden'); toast('secret changed. use the new one next time');
    }));
    return win('YOU, ANYWHERE', [
      h('p', {}, 'signed in as ', h('b', { class: 'acc3', text: store.account }), '.'),
      h('p', { class: 'small muted', text: `on another device: profile > you, anywhere > sign in, with your name and secret phrase. your scores, items and friends follow you. backed up ${store.accountAt ? (ago(store.accountAt) === 'now' ? 'just now' : `${ago(store.accountAt)} ago`) : 'soon'}.` }),
      h('div', { class: 'row' }, btn('back up now', async () => { const r = await acctPush(true); toast(r && r.ok ? 'backed up' : 'could not back up right now'); }), btn('change secret', () => change.classList.toggle('hidden'))),
      change, out,
    ], { right: 'signed in' });
  }
  const name = h('input', { class: 'zin', maxlength: 16, value: store.nick || '', placeholder: 'name', 'aria-label': 'Name', autocomplete: 'username', spellcheck: 'false', autocapitalize: 'off' });
  const secret = h('input', { class: 'zin', maxlength: 64, placeholder: 'secret phrase (8+ characters)', 'aria-label': 'Secret phrase', autocomplete: 'new-password', spellcheck: 'false', autocapitalize: 'off' });
  let mode = 'new';
  const go = async () => {
    const n = name.value.trim(), sec = secret.value;
    if (!/^[A-Za-z0-9_-]{3,16}$/.test(n)) return toast('names are 3 to 16 letters, numbers, _ or -');
    if (sec.trim().length < 8) return toast('your secret phrase needs at least 8 characters');
    out.replaceChildren(h('p', { class: 'loading small', text: mode === 'new' ? 'saving your name' : 'signing in' }));
    if (mode === 'new') {
      const r = await api('account', { op: 'claim', player: store.player, fid: store.fid, name: n, secret: sec, blob: await packProfile() });
      if (!r || r.error) return out.replaceChildren(h('p', { class: 'bad small', text: r ? r.error : 'offline: try again in a moment' }));
      store.account = r.name; store.nick = r.name; store.accountAt = Date.now(); save();
      toast(`you are ${r.name}, everywhere`); return route();
    }
    const r = await api('account', { op: 'login', name: n, secret: sec });
    if (!r || r.error) return out.replaceChildren(h('p', { class: 'bad small', text: r ? r.error : 'offline: try again in a moment' }));
    const inc = r.blob ? await unpackProfile(r.blob) : null;
    if (inc) mergeProfile(inc);
    store.player = r.player; store.fid = r.fid; store.nick = r.name; store.account = r.name; store.accountAt = Date.now(); save();
    toast(`welcome back, ${r.name}`); route();
  };
  const tabs = h('div', { class: 'vstabs' });
  const intro = h('p', { class: 'small' });
  const goBtn = btn('', go, { primary: true });
  const draw = () => {
    tabs.replaceChildren(...[['new', 'make it yours'], ['in', 'sign in']].map(([k, l]) => { const b = btn(l, () => { mode = k; draw(); }); b.classList.toggle('on', mode === k); return b; }));
    intro.textContent = mode === 'new' ? 'pick a name nobody has and a secret phrase only you know. type them once on any device and it is you: scores, items, friends. no email.' : 'played before on another device? type your name and secret phrase. what is on this device joins up with it (best scores win).';
    secret.type = mode === 'new' ? 'text' : 'password';
    secret.autocomplete = mode === 'new' ? 'new-password' : 'current-password';
    goBtn.querySelector('.bl').textContent = mode === 'new' ? 'save my name' : 'sign in';
    sug.classList.toggle('hidden', mode !== 'new');
  };
  const sug = btn('suggest one', () => { secret.value = suggestSecret(); });
  draw();
  return win('YOU, ANYWHERE', [tabs, intro,
    h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'name' }), name),
    h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'secret' }), secret, sug),
    h('div', { class: 'row' }, goBtn),
    h('p', { class: 'muted small', text: 'write your secret down. we only keep a scrambled copy, so nobody (not even us) can read it, and it cannot be recovered.' }),
    out], { right: 'name + secret' });
}
function devicesWin() {
  const out = h('div', { class: 'syncout' });
  const inp = h('input', { class: 'zin', maxlength: 12000, placeholder: API_OFF ? 'paste a transfer link' : 'code or link', 'aria-label': 'Restore code or link', spellcheck: 'false', autocapitalize: 'characters' });
  const file = h('input', { type: 'file', accept: '.codel,text/plain', class: 'vh', 'aria-label': 'Open a profile file' });
  const restore = () => {
    const v = inp.value.trim(), m = /#\/restore\/(.+)$/.exec(v);
    if (m) { location.hash = `#/restore/${m[1]}`; return; }
    if (/^[A-Za-z2-9]{8}$/.test(v.replace(/\s/g, ''))) { location.hash = `#/restore/${v.replace(/\s/g, '').toUpperCase()}`; return; }
    if (/^[zr][A-Za-z0-9_-]{20,}$/.test(v)) { location.hash = `#/restore/d/${v}`; return; }
    toast('paste a restore code or link');
  };
  file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return; const t = (await f.text()).trim(); location.hash = `#/restore/d/${t}`; });
  return win('DEVICES', [
    h('p', { class: 'small', text: 'play on your phone and your laptop: move this profile (scores, streaks, bits, items, friends) to another device. no email, no password.' }),
    h('div', { class: 'row' }, btn('move to another device', () => exportProfile(out), { primary: true })),
    out,
    h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'restore' }), inp, btn('go', restore), h('label', { class: 'abtn' }, file, h('span', { class: 'bb', text: '[ ' }), h('span', { class: 'bl', text: 'file' }), h('span', { class: 'bb', text: ' ]' }))),
  ], { right: API_OFF ? 'link mode' : 'sync code' });
}

/* ---------- versus: take turns with a friend, by link (no server needed) ----------
   You make a picture with code. Your char count sets their budget (x1.5), so it can't be pasted in.
   They try to match it: 80%+ wins them the round, less wins it for you. Then they make one for you.
   store.vs[friendId] = { n, a, me, them, rounds, pending (their picture for you), res (your last result to send), sent, t } */
const vsMe = () => ({ id: store.fid, n: store.nick || '', a: myAvatar().glyph });
const vsFriend = (id) => ((store.vs ||= {})[id] ||= { n: '', a: '(^_^)', me: 0, them: 0, rounds: 0, t: Date.now() });
const vsInviteUrl = () => `${location.origin}${location.pathname}#/vs/i/${b64e({ ...vsMe() })}`;
async function copyLink(url, msg = 'link copied: send it to your friend') {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ url }); return; }
    await navigator.clipboard.writeText(url); toast(msg);
  } catch (e) { if (e.name !== 'AbortError') prompt('copy this link', url); }
}
const cleanVsId = (v) => String(v || '').replace(/[^a-z0-9]/g, '').slice(0, 10);
const cleanVsNick = (v) => String(v || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16);
/** Remember who sent a link: name and avatar (shown only as text). */
function vsMeet(from) {
  const id = cleanVsId(from.id);
  if (!id || id === store.fid) return null;
  const f = vsFriend(id);
  f.n = cleanVsNick(from.n) || f.n; f.a = theirAvatar(from.a, f.a || '(^_^)'); f.t = Date.now();
  return id;
}
function vsPuzzle(pid) {
  const [, fid, round] = /^vs-([a-z0-9]{10})-(\d+)$/.exec(pid) || [];
  const f = fid && (store.vs || {})[fid], d = f && f.pending;
  if (!d || +round !== d.r) return null;
  return {
    id: pid, kind: 'versus', fid, round: d.r, from: { n: f.n }, title: d.title, w: d.w, h: d.h, date: '2000-01-01', festive: false,
    hint: '', made: d.made, budget: d.b, desc: `versus · round ${d.r}`, label: `vs ${f.n}`,
    draw: (x, y) => d.rows[y][x], src: '// their code stays secret', rows: d.rows,
  };
}
/** Score a finished versus round from my side, then it's my turn to make one. */
function vsScored(p, pct) {
  const f = vsFriend(p.fid);
  if (f.res && f.res.r === p.round) return; // already scored
  if (pct >= 80) f.me++; else f.them++;
  f.rounds++; f.res = { r: p.round, pct }; f.pending = null; f.t = Date.now();
  vsLog({ fid: p.fid, n: f.n, title: p.title, pct, won: pct >= 80, side: 'me' });
  save();
}
function vsResultDialog(p, pr) {
  const f = vsFriend(p.fid), won = pr.best >= 80, cp = codePct(p, pr) ?? 0, n = countChars(pr.bestCode || '');
  resultTerminal({
    p, pr, title: `VERSUS · ROUND ${p.round}`, cmd: `codel versus --round ${p.round}`,
    done: won ? 'you matched it · round to you' : `${f.n || 'they'} stumped you · round to them`,
    scores: [['visual accuracy', pr.best], ['code accuracy', cp]],
    facts: [`code      ${n} chars · their code ${p.made} · budget ${p.budget}`, `runs      ${pr.runs.length}/${MAX_RUNS}`, `bits      +${won ? 15 : 0} ${BIT}`, `score     you ${f.me}  -  ${f.them} ${f.n || 'them'}`],
    extra: [h('p', { text: 'now it\'s your turn: make a picture for them. your score goes with it.' })],
    buttons: [btn('make my picture ▶', () => { closeRes(); location.hash = `#/vs/make/${p.fid}`; }, { primary: true }), btn('share video', (e) => shareVideo(p, pr, e.currentTarget)), btn('versus', () => { closeRes(); location.hash = '#/versus'; })],
  });
}
/* ---------- versus: inbox, history and the online layer (groups, leagues, server inbox) ---------- */
const VS_ON = () => !API_OFF;
/** Local inbox: what reached this device by link, plus what the server delivered. Newest first, 60 kept. */
function inboxAdd(it) {
  const box = (store.inbox ||= []);
  if (it.key && box.some((x) => x.key === it.key)) return;
  box.unshift({ t: Date.now(), read: false, ...it });
  box.length = Math.min(box.length, 60);
  save(); vsBadge();
}
/** History: finished rounds and challenges, newest first, 100 kept. side 'me' = my attempt, 'them' = theirs on my picture. */
function vsLog(e) { const hst = (store.vsHist ||= []); hst.unshift({ t: Date.now(), ...e }); hst.length = Math.min(hst.length, 100); }
const unreadN = () => (store.inbox || []).filter((x) => !x.read).length + (store.vsSrvUnread || 0);
function vsBadge() {
  const a = $('[data-nav="versus"]'); if (!a) return;
  let b = a.querySelector('.nbadge'); const n = unreadN();
  if (!n) { b && b.remove(); return; }
  if (!b) { b = h('span', { class: 'nbadge' }); a.append(b); }
  b.textContent = n > 9 ? '9+' : String(n); a.setAttribute('aria-label', `versus, ${n} unread`);
}
/** Call the versus API as me. Resolves null when offline. */
const vsApi = (op, extra = {}) => (VS_ON() ? api('vs', { op, player: store.player, fid: store.fid, nick: store.nick || '', a: vsMe().a, ...extra }) : Promise.resolve(null));
const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`; };

/** Opening a link: an invite (#/vs/i/..) or a turn (#/vs/p/..). */
function vsOpen(kind, payload) {
  const d = b64d(payload || '');
  if (!d || typeof d !== 'object') { toast('that versus link is broken'); location.hash = '#/versus'; return; }
  const id = vsMeet(d);
  if (!id) { toast(d.id === store.fid ? 'that is your own link: send it to a friend' : 'that versus link is broken'); location.hash = '#/versus'; return; }
  const f = vsFriend(id);
  vsApi('friend', { to: id }); // online: both of you can now send to each other's inbox
  if (kind === 'p') {
    const w = Math.floor(+d.w), hh = Math.floor(+d.h), rows = String(d.rows || '').split('\n');
    const ok = w >= 6 && w <= 48 && hh >= 3 && hh <= 20 && rows.length === hh && rows.every((r) => r.length === w && /^[\x20-\x7e]*$/.test(r));
    if (!ok) { toast('that versus picture is broken'); location.hash = '#/versus'; return; }
    const r = Math.max(1, Math.floor(+d.r) || 1);
    if (!f.pending || f.pending.r !== r) {
      // their result on my last picture, and the score as they see it
      if (Number.isFinite(+d.me) && Number.isFinite(+d.you)) { f.them = Math.max(0, Math.floor(+d.me)); f.me = Math.max(0, Math.floor(+d.you)); }
      if (d.res && Number.isFinite(+d.res.pct)) {
        const pct = Math.max(0, Math.min(100, Math.floor(+d.res.pct)));
        f.lastTheirs = { r: +d.res.r, pct };
        vsLog({ fid: id, n: f.n, title: 'your picture', pct, won: pct < 80, side: 'them' });
        inboxAdd({ key: `res-${id}-${+d.res.r}`, kind: 'result', from: { id, n: f.n, a: f.a }, text: `scored ${pct}% on your picture: ${pct >= 80 ? 'they matched it' : 'you stumped them'}`, href: '#/versus/history' });
      }
      f.pending = { r, title: String(d.title || 'untitled').slice(0, 30), w, h: hh, rows, made: Math.floor(+d.made) || 0, b: Math.max(30, Math.min(MAX_CODE, Math.floor(+d.b) || 60)) };
      f.res = null; f.sent = null;
      inboxAdd({ key: `pic-${id}-${r}`, kind: 'pic', from: { id, n: f.n, a: f.a }, text: `sent you "${f.pending.title}" (round ${r}): your turn to match it`, href: `#/play/vs-${id}-${r}` });
    }
    save();
    location.hash = '#/versus';
    toast(`${f.n || 'a friend'} sent you a picture: your turn!`);
    return;
  }
  inboxAdd({ key: `inv-${id}`, kind: 'invite', from: { id, n: f.n, a: f.a }, text: 'is on your versus list now. make them a picture!', href: `#/vs/make/${id}` });
  save(); toast(`${f.n || 'your friend'} is on your versus list`);
  location.hash = '#/versus/friends';
}

/** Pull the server inbox into the local one (online only). */
async function vsSync() {
  const r = await vsApi('inbox');
  if (!r || r.error || !Array.isArray(r.items)) return false;
  for (const it of r.items.slice().reverse()) {
    const from = { id: cleanVsId(it.from_fid), n: cleanVsNick(it.nick), a: theirAvatar(it.avatar) }, bd = it.body || {};
    if (from.id && from.id !== store.fid) { const f = vsFriend(from.id); f.n = from.n || f.n; f.a = from.a || f.a; }
    let text = '', href = '#/versus';
    if (it.kind === 'challenge' && getPuzzle(String(bd.puzzle || ''))) {
      const pz = getPuzzle(bd.puzzle), pct = Math.max(0, Math.min(100, Math.floor(+bd.pct) || 0)), runs = Math.max(1, Math.min(MAX_RUNS, Math.floor(+bd.runs) || 1));
      text = `challenges you: ${pct}% on ${pz.kind === 'advent' ? `door ${pz.n}` : `${pz.date} ${pz.tierName}`}. beat it`;
      href = `#/c/${pz.id}/${pct}/${runs}/${from.n || 'friend'}`;
    } else if (it.kind === 'pic' && typeof bd.link === 'string' && /^[A-Za-z0-9_-]{20,6000}$/.test(bd.link)) { text = `sent you a picture: open it to play`; href = `#/vs/p/${bd.link}`; }
    else if (it.kind === 'nudge') { text = 'nudged you: your move in versus'; href = '#/versus/friends'; }
    else if (it.kind === 'comment' && Number.isInteger(+bd.art)) { from.n = cleanVsNick(bd.nick) || 'someone'; text = `commented on "${String(bd.title || 'your picture').slice(0, 40)}": ${String(bd.text || '').slice(0, 80)}`; href = `#/art/${+bd.art}`; }
    else continue;
    inboxAdd({ key: `srv-${it.id}`, kind: it.kind, from, text, href, read: !!it.read });
  }
  store.vsSrvUnread = 0;
  await vsApi('read', { all: true });
  save(); vsBadge();
  return true;
}

function versusView(tab = 'inbox', arg = '') {
  setTheme(false, true); setNav('versus', 'versus');
  const TABS = ['inbox', 'friends', 'groups', 'league', 'history'];
  if (tab === 'group' && arg) return vsGroupView(arg);
  if (!TABS.includes(tab)) tab = 'inbox';
  const friends = Object.entries(store.vs || {}).sort((a, b) => b[1].t - a[1].t);
  const inbox = store.inbox || [];
  const myTurn = friends.filter(([, f]) => f.pending).length;
  setStatus(`versus · ${friends.length} friend${friends.length === 1 ? '' : 's'} · ${myTurn} your turn · ${VS_ON() ? 'online' : 'link mode'}`);
  const tabs = h('div', { class: 'row vstabs', role: 'tablist', 'aria-label': 'Versus sections' }, ...TABS.map((t) => {
    const n = t === 'inbox' ? unreadN() : t === 'friends' ? myTurn : 0;
    const b = btn(`${t}${n ? ` ${n}` : ''}`, null, { href: `#/versus/${t}`, cls: t === tab ? 'on' : '' });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(t === tab));
    return b;
  }));
  const panel = h('div', { class: 'vspanel', role: 'tabpanel' });
  const offline = (what) => h('div', { class: 'vsoff' },
    h('pre', { class: 'acc3 lockart', 'aria-hidden': 'true', text: '┌──────────┐\n│ ▒▒ ▒▒ ▒▒ │\n│ offline  │\n└──────────┘' }),
    h('p', { class: 'acc', text: `> ${what} need online play` }),
    h('p', { class: 'muted', text: 'they switch on when the codel server goes live. duels by link work right now: open friends.' }),
    btn('friends', null, { href: '#/versus/friends', primary: true }));

  if (tab === 'inbox') {
    const rowsI = inbox.map((it, i) => h('a', { class: `vsrow inrow ${it.read ? '' : 'unread'}`, href: it.href || '#/versus', onclick: () => { it.read = true; save(); } },
      h('span', { class: 'acc vsav', text: it.from?.a || '(^_^)' }),
      h('div', { class: 'vsname' }, h('b', { text: it.from?.n || 'a friend' }), ' ', h('span', { class: 'muted small', text: `${{ pic: '[picture]', result: '[result]', invite: '[friend]', challenge: '[challenge]', nudge: '[nudge]', group: '[group]' }[it.kind] || ''} · ${ago(it.t)}` }), h('div', { class: 'small', text: it.text })),
      h('span', { class: it.read ? 'muted' : 'acc3', text: it.read ? ' ' : '●' }))) ;
    panel.append(
      h('p', { class: 'muted small', text: 'pictures, results, challenges and invites from friends land here.' }),
      rowsI.length ? h('div', { class: 'vslist' }, ...rowsI)
        : h('div', { class: 'vsempty' }, h('pre', { class: 'acc3', 'aria-hidden': 'true', text: '  ┌─────┐\n  │ ─── │\n  │  ·  │\n  └─────┘' }), h('p', { text: 'inbox zero. send your invite link to a friend and challenges will show up here.' })),
      h('div', { class: 'row' }, inbox.length ? btn('mark all read', () => { inbox.forEach((x) => (x.read = true)); save(); vsBadge(); route(); }) : '', VS_ON() ? btn('refresh', async () => { toast(await vsSync() ? 'inbox up to date' : 'could not reach the server'); route(); }) : '', inbox.length ? btn('clear', () => { if (confirm('Clear your versus inbox?')) { store.inbox = []; save(); vsBadge(); route(); } }) : ''));
  } else if (tab === 'friends') {
    const rowsF = friends.map(([id, f]) => {
      const status = f.pending ? h('span', { class: 'acc3', text: `your turn: match "${f.pending.title}"` })
        : f.sent ? h('span', { class: 'muted', text: `waiting for ${f.n || 'them'}` })
          : h('span', { class: 'acc', text: 'your turn: make a picture' });
      const act = f.pending ? btn('play', null, { href: `#/play/vs-${id}-${f.pending.r}`, primary: true })
        : f.sent ? btn('resend', () => copyLink(f.sent))
          : btn('make', null, { href: `#/vs/make/${id}`, primary: true });
      const more = h('details', { class: 'vsmore' }, h('summary', { text: '···', 'aria-label': `more for ${f.n || 'friend'}` }), h('div', { class: 'row' },
        VS_ON() ? btn('nudge', async () => { const r = await vsApi('send', { to: id, kind: 'nudge', body: {} }); toast(r && !r.error ? 'nudged' : (r && r.error) || 'offline'); }) : '',
        btn('challenge today', () => vsChallenge(id)),
        btn('remove', () => { if (confirm(`Remove ${f.n || 'this friend'} from versus?`)) { delete store.vs[id]; save(); vsApi('unfriend', { to: id }); route(); } })));
      return h('div', { class: 'vsrow' },
        h('span', { class: 'acc vsav', text: f.a }),
        h('div', { class: 'vsname' }, h('b', { text: f.n || 'friend' }), h('span', { class: 'muted small', text: ` #${id}` }), h('div', { class: 'small' }, status)),
        h('pre', { class: 'vsscore', 'aria-label': `you ${f.me}, them ${f.them}`, text: `${f.me} - ${f.them}` }),
        act, more);
    });
    const code = h('input', { class: 'zin', maxlength: 11, placeholder: 'friend id, e.g. ab3kx9qwer', 'aria-label': 'Add a friend by id', spellcheck: 'false', autocapitalize: 'off' });
    const add = () => {
      const id = cleanVsId(code.value.replace(/^#/, '').toLowerCase());
      if (id.length !== 10) return toast('a friend id has 10 letters and numbers');
      if (id === store.fid) return toast('that is your own id');
      vsFriend(id); save(); vsApi('friend', { to: id }).then((r) => toast(r && r.online === false ? 'added. they show up online once they open versus' : 'friend added'));
      route();
    };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    panel.append(
      h('p', {}, 'Duel one turn each. ', h('b', { text: 'make a picture with code' }), ', send the link. they get 6 runs and 1.5x your char count. 80% wins them the round, less wins it for you. then they send one back.'),
      rowsF.length ? h('div', { class: 'vslist' }, ...rowsF) : h('p', { class: 'muted', text: 'no friends yet. send your invite link, or make a picture and send it to anyone.' }),
      h('div', { class: 'row' }, btn('copy my invite link', () => copyLink(vsInviteUrl()), { primary: !rowsF.length }), btn('make a picture for anyone', null, { href: '#/vs/make/new' })),
      h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'add by id' }), code, btn('add', add)));
  } else if (tab === 'groups') {
    if (!VS_ON()) panel.append(offline('groups'));
    else {
      const list = h('div', { class: 'vslist' }, h('p', { class: 'loading', text: 'loading' }));
      const name = h('input', { class: 'zin', maxlength: 24, placeholder: 'group name, e.g. desk crew', 'aria-label': 'New group name' });
      const join = h('input', { class: 'zin', maxlength: 8, placeholder: 'join code', 'aria-label': 'Group join code', spellcheck: 'false', autocapitalize: 'characters' });
      const go = (r) => { if (!r || r.error) return toast((r && r.error) || 'could not reach the server'); location.hash = `#/versus/group/${r.code}`; };
      panel.append(
        h('p', { class: 'muted small', text: 'a group is a private table for friends, a class or a team: everyone\'s daily scores add up, today and this week. up to 50 people, join with a 6-letter code.' }),
        list,
        h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'new group' }), name, btn('create', async () => go(await vsApi('group-create', { name: name.value })), { primary: true })),
        h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'join' }), join, btn('join', async () => go(await vsApi('group-join', { code: join.value })))));
      vsApi('hello').then((r) => {
        if (!r || r.error) return list.replaceChildren(h('p', { class: 'muted', text: (r && r.error) || 'could not reach the server right now.' }));
        store.vsSrvUnread = r.unread || 0; vsBadge();
        list.replaceChildren(...(r.groups.length ? r.groups.map((g) => h('a', { class: 'vsrow', href: `#/versus/group/${g.code}` }, h('span', { class: 'acc vsav', text: '[##]' }), h('div', { class: 'vsname' }, h('b', { text: g.name }), h('div', { class: 'muted small', text: `${g.n} member${g.n === 1 ? '' : 's'} · code ${g.code}` })), h('span', { class: 'acc', text: 'open >' })))
          : [h('p', { class: 'muted', text: 'no groups yet. make one and share the code.' })]));
      });
    }
  } else if (tab === 'league') {
    if (!VS_ON()) panel.append(offline('leagues'));
    else {
      panel.append(h('p', { class: 'loading', text: 'loading your league' }));
      vsApi('league').then((L) => {
        if (!L || L.error) return panel.replaceChildren(h('p', { class: 'muted', text: (L && L.error) || 'could not reach the server right now.' }));
        const clock = h('span', { class: 'acc2' });
        const tickL = () => { const s = Math.max(0, Math.floor((L.ends - Date.now()) / 1000)); clock.textContent = `${Math.floor(s / 86400)}d ${String(Math.floor(s / 3600) % 24).padStart(2, '0')}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m`; };
        tickL(); const iv = setInterval(tickL, 30e3); onCleanup(() => clearInterval(iv));
        const ladder = h('pre', { class: 'ladder', 'aria-label': `tiers, you are in ${L.tierName}` }, ...L.tiers.slice().reverse().map((t, i) => {
          const k = L.tiers.length - 1 - i, me = k === L.tier;
          return h('span', { class: me ? 'acc3' : k < L.tier ? 'muted' : 'acc2', text: `${me ? '>' : ' '} ${String(k + 1)} ${t.padEnd(7)}${me ? ' < you' : ''}\n` });
        }));
        const rowsL = L.table.map((r, i) => {
          const zone = i < L.up && r.pts > 0 ? 'up' : i >= L.table.length - L.down ? 'down' : '';
          return h('div', { class: `lrow ${r.fid === store.fid ? 'me' : ''} ${zone}` },
            h('span', { text: `${String(i + 1).padStart(2)}.` }), h('span', { class: 'acc vsav', text: r.avatar ? theirAvatar(r.avatar) : '' }), h('span', { class: 'lname', text: r.nick || `#${r.fid.slice(0, 5)}` }),
            h('span', { class: 'muted small', text: `${r.plays} played` }), h('b', { text: `${r.pts}` }), h('span', { class: 'lz', text: zone === 'up' ? '▲' : zone === 'down' ? '▼' : '' }));
        });
        panel.replaceChildren(
          h('div', { class: 'lhead' }, ladder, h('div', {},
            h('p', {}, h('b', { class: 'acc3', text: `${L.tierName} league` }), h('span', { class: 'muted', text: ` · group ${L.cohort + 1} · ${L.table.length}/30` })),
            L.moved ? h('p', { class: L.moved === 'up' ? 'acc3' : 'acc', text: L.moved === 'up' ? '▲ promoted last week!' : '▼ moved down last week. win it back.' }) : '',
            h('p', { class: 'small' }, 'week ends in ', clock),
            h('p', { class: 'muted small', text: `every puzzle you finish this week adds its score. top ${L.up || 0} go up a tier${L.down ? `, bottom ${L.down} go down` : ''}. new week every monday (UTC).` }))),
          h('div', { class: 'ltable' }, ...rowsL),
          h('div', { class: 'row' }, btn('play today', null, { href: '#/', primary: true }), btn('classic', null, { href: '#/classic' })));
      });
    }
  } else if (tab === 'history') {
    const hist = store.vsHist || [];
    const won = hist.filter((x) => x.won).length;
    panel.append(
      h('p', { class: 'acc2', text: `# ${hist.length} rounds · ${won} won · ${hist.length - won} lost` }),
      hist.length ? h('div', { class: 'hist vshist' }, ...hist.map((x) => h('div', { class: x.won ? 'me' : '', text: `${new Date(x.t).toISOString().slice(5, 10)}  ${x.won ? 'WIN ' : 'LOSS'}  ${String(x.pct).padStart(3)}%  ${(x.side === 'me' ? `you on "${x.title}"` : `${x.n || 'friend'} on your picture`).slice(0, 34).padEnd(34)} ${x.n ? `vs ${x.n}` : ''}` })))
        : h('p', { class: 'muted', text: 'no finished rounds yet. your duels and challenge results show up here.' }));
  }

  main.replaceChildren(h('div', { class: 'page versus' },
    pageHead('VERSUS', '> duel friends · groups · weekly leagues'),
    h('div', { class: 'vscols' },
      win(`VERSUS · ${tab.toUpperCase()}`, [tabs, panel], { cls: 'solid', right: VS_ON() ? 'online' : 'link mode' }),
      win('YOU', [
        h('div', { class: 'pcard' }, avatarEl(), h('div', {}, h('b', { text: store.nick || 'no name yet' }), h('div', { class: 'muted small', text: `friend id #${store.fid}` }), store.nick ? '' : h('a', { href: '#/profile', class: 'small', text: 'set your name so friends know it is you' }))),
        h('div', { class: 'row' }, btn('copy invite link', () => copyLink(vsInviteUrl()), { primary: true }), btn('copy id', async () => { try { await navigator.clipboard.writeText(store.fid); toast('friend id copied'); } catch (e) { prompt('your friend id', store.fid); } })),
        h('pre', { class: 'small vsrec', text: `friends  ${String(friends.length).padStart(3)}\nyour turn ${String(myTurn).padStart(2)}\nrounds   ${String((store.vsHist || []).length).padStart(3)}` }),
        h('p', { class: 'muted small', text: VS_ON() ? 'online: friends, groups and leagues sync through the codel server.' : 'link mode: duels travel inside links, so they work with no account and no server.' }),
      ], { right: 'profile' }))));
  if (VS_ON() && Date.now() - (store.vsSyncedAt || 0) > 60e3) { store.vsSyncedAt = Date.now(); vsSync().then((ok) => { if (ok && location.hash.startsWith('#/versus') && (location.hash === '#/versus' || location.hash === '#/versus/inbox')) route(); }); }
}

/** Challenge a friend on today's puzzle: straight to their inbox online, or a link otherwise. */
function vsChallenge(fid) {
  const ids = seasonal() && isAdvent(today()) ? [adventId(Math.min(25, +today().slice(8)))] : classicIds();
  const id = ids.find((x) => store.progress[x]?.done) || ids[0], pr = store.progress[id], f = vsFriend(fid);
  if (!pr || !pr.done) { toast('finish today\'s puzzle first, then challenge them on it'); location.hash = `#/play/${id}`; return; }
  const p = getPuzzle(id);
  if (VS_ON()) vsApi('send', { to: fid, kind: 'challenge', body: { puzzle: id, pct: pr.best, runs: pr.runs.length } }).then((r) => toast(r && !r.error ? `challenge sent to ${f.n || 'your friend'}` : (r && r.error) || 'could not send'));
  else copyLink(challengeUrl(p, pr), 'challenge link copied: send it to them');
}

/** One group: today's table and this week's, invite code, leave and remove. */
async function vsGroupView(code) {
  setTheme(false, true); setNav('versus', 'versus');
  if (!VS_ON()) { location.hash = '#/versus/groups'; return; }
  main.replaceChildren(h('p', { class: 'loading', text: 'loading group' }));
  const g = await vsApi('group', { code });
  if (!g || g.error) { toast((g && g.error) || 'could not reach the server'); location.hash = '#/versus/groups'; return; }
  setStatus(`group ${g.name} · ${g.week.length}/${g.cap}`);
  const table = (rowsG, label) => h('div', { class: 'ltable' }, h('div', { class: 'acc', text: label }), ...rowsG.map((r, i) => h('div', { class: `lrow ${r.fid === store.fid ? 'me' : ''}` },
    h('span', { text: `${String(i + 1).padStart(2)}.` }), h('span', { class: 'acc vsav', text: r.avatar ? theirAvatar(r.avatar) : '' }), h('span', { class: 'lname', text: `${r.nick || `#${r.fid.slice(0, 5)}`}${r.role === 'owner' ? ' ★' : ''}` }),
    h('span', { class: 'muted small', text: `${r.plays} played` }), h('b', { text: `${r.pts}` }),
    g.mine && r.fid !== store.fid ? h('button', { type: 'button', class: 'linkish small', text: 'remove', onclick: async () => { if (!confirm(`Remove ${r.nick || 'them'} from ${g.name}?`)) return; const x = await vsApi('group-kick', { code: g.code, who: r.fid }); toast(x && !x.error ? 'removed' : (x && x.error) || 'failed'); route(); } }) : h('span', {}))));
  const invite = `join my codel group "${g.name}": open versus > groups and enter ${g.code}\n${location.origin}${location.pathname}#/versus/groups`;
  main.replaceChildren(h('div', { class: 'page versus' },
    pageHead('VERSUS', `> group · ${g.name}`),
    win(`GROUP · ${g.name.toUpperCase()}`, [
      h('div', { class: 'row' }, btn('< groups', null, { href: '#/versus/groups' }), btn(`code ${g.code}`, async () => doShare(invite), { primary: true, title: 'Copy an invite with the join code' }), btn('refresh', () => route()),
        btn('leave', async () => { if (!confirm(`Leave ${g.name}?`)) return; const x = await vsApi('group-leave', { code: g.code }); if (x && !x.error) { toast('left the group'); location.hash = '#/versus/groups'; } else toast((x && x.error) || 'failed'); })),
      h('div', { class: 'gtables' }, table(g.today, '# today'), table(g.week, '# this week')),
      h('p', { class: 'muted small', text: 'points = your best score on every puzzle you finish (each puzzle once). advent doors and classic dailies all count.' }),
    ], { cls: 'solid', right: `${g.week.length}/${g.cap} members` })));
}
const VS_SIZES = [['small', 24, 8], ['medium', 32, 12], ['large', 40, 16]];
function vsMakeView(fid) {
  setTheme(false, true); setNav('versus', 'versus');
  const f = fid !== 'new' && (store.vs || {})[fid];
  if (fid !== 'new' && !f) return notFound();
  setStatus(f ? `make a picture for ${f.n || 'your friend'}` : 'make a picture for anyone');
  const draft = (store.vsDraft ||= { size: 1, title: '', code: `// make a picture for ${f ? f.n || 'your friend' : 'a friend'} to match.\n// your char count x1.5 becomes their budget: clever + short = hard to beat.\nfunction draw(x, y) {\n  return (x * y) % 7 == 0 ? '#' : ' '\n}\n` });
  let rows = null, made = 0;
  const [, W, H] = VS_SIZES[draft.size];
  const sizes = h('div', { class: 'zchips' }, ...VS_SIZES.map(([n, w, hh], i) => h('button', { type: 'button', text: `${n} ${w}x${hh}`, 'aria-pressed': String(i === draft.size), onclick: () => { draft.size = i; save(); route(); } })));
  const title = h('input', { class: 'zin', maxlength: 30, value: draft.title, placeholder: 'give it a name', 'aria-label': 'Picture name', oninput: () => { draft.title = title.value; save(); } });
  const preview = h('div', {}, h('p', { class: 'muted', text: 'press RUN to see your picture.' }));
  const info = h('span', { class: 'muted small' });
  const sendBtn = btn('send to ' + (f ? f.n || 'friend' : 'a friend'), () => send(), { primary: true });
  sendBtn.disabled = true;
  const ed = codeEditor(draft.code, { onRun: () => run(), onChange: (v) => { draft.code = v; save(); rows = null; sendBtn.disabled = true; info.textContent = `${countChars(v)} chars`; } });
  info.textContent = `${countChars(draft.code)} chars`;
  async function run() {
    const code = ed.ta.value;
    const r = await runCode(code, W, H);
    if (!r.ok) { preview.replaceChildren(h('p', { class: 'err', text: `error: ${r.error}` })); return; }
    const ink = r.rows.join('').replace(/ /g, '').length;
    made = countChars(code);
    const budget = Math.max(30, Math.ceil(made * 1.5));
    preview.replaceChildren(gridEl(r.rows, { tint: true }));
    if (ink < 10) { info.textContent = 'draw a bit more (10+ cells)'; return; }
    if (budget >= ink) { info.textContent = `${made} chars: their budget (${budget}) would let them paste it in. make it bigger or the code shorter.`; return; }
    rows = r.rows; sendBtn.disabled = false;
    info.textContent = `${made} chars · their budget ${budget} · ${ink} cells`;
  }
  function send() {
    if (!rows) return;
    const fr = f || null, me = vsMe();
    const payload = { ...me, r: fr ? fr.rounds + 1 : 1, title: (title.value.trim() || 'untitled').slice(0, 30), w: W, h: H, rows: rows.join('\n'), made, b: Math.max(30, Math.ceil(made * 1.5)) };
    if (fr) { payload.me = fr.me; payload.you = fr.them; if (fr.res) payload.res = fr.res; }
    const url = `${location.origin}${location.pathname}#/vs/p/${b64e(payload)}`;
    if (fr) { fr.sent = url; fr.t = Date.now(); }
    draft.title = ''; save();
    // online: it also lands straight in their versus inbox
    if (fr && VS_ON()) vsApi('send', { to: fid, kind: 'pic', body: { link: url.split('#/vs/p/')[1] } }).then((r) => { if (r && !r.error) toast(`sent to ${fr.n || 'your friend'}'s inbox, and the link is copied`); });
    copyLink(url, 'link copied: send it to your friend');
    $('#resBody').replaceChildren(win('LINK READY', h('div', {},
      h('p', { text: `your picture "${payload.title}" is ready. send this link${fr ? ` to ${fr.n || 'your friend'}` : ' to anyone'}:` }),
      h('pre', { class: 'share-pre small', text: url.length > 160 ? `${url.slice(0, 160)}...` : url }),
      h('div', { class: 'row' }, btn('copy link again', () => copyLink(url), { primary: true }), btn('versus', () => { closeRes(); location.hash = '#/versus'; })),
    ), { cls: 'solid' }));
    $('#resDlg').showModal();
  }
  const runBtn = btn('RUN', () => run(), { primary: true });
  main.replaceChildren(h('div', { class: 'page vsmake' },
    win(f ? `PICTURE FOR ${(f.n || 'FRIEND').toUpperCase()}` : 'NEW PICTURE', [
      h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'size' }), sizes),
      h('div', { class: 'zrow' }, h('span', { class: 'zlab', text: 'name' }), title),
      ed.box, ed.syms,
      h('div', { class: 'actions' }, runBtn, sendBtn, info),
    ], { cls: 'flex', right: '⌘/ctrl + enter = run' }),
    win('PREVIEW', preview, { right: `${W}x${H}` })));
  onCleanup(() => { draft.code = ed.ta.value; save(); });
}

/* ---------- challenge links: #/c/<puzzle>/<pct>/<runs>/<nick> ---------- */
function challengeView(id, pct, runs, nick) {
  const p = getPuzzle(id);
  pct = Math.floor(+pct); runs = Math.floor(+runs); nick = String(nick || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16) || 'a friend';
  if (!p || !(pct >= 0 && pct <= 100) || !(runs >= 1 && runs <= MAX_RUNS)) return notFound();
  const festive = p.kind === 'advent';
  setTheme(festive, true); setNav('', 'challenge'); setStatus(`challenge from ${nick}`);
  if (!store.challenges[id]) inboxAdd({ key: `ch-${id}-${nick}`, kind: 'challenge', from: { n: nick, a: '(^_^)' }, text: `challenged you: ${pct}% in ${runs} on ${p.kind === 'advent' ? `door ${p.n}` : `${p.date} ${p.tierName}`}`, href: `#/c/${id}/${pct}/${runs}/${nick}`, read: true });
  store.challenges[id] = { nick, pct, runs, t: Date.now() };
  const keys = Object.keys(store.challenges); // keep the last 30
  if (keys.length > 30) keys.sort((a, b) => store.challenges[a].t - store.challenges[b].t).slice(0, keys.length - 30).forEach((k) => delete store.challenges[k]);
  save();
  const mine = store.progress[id];
  const name = festive ? `door ${p.n}: ${p.title}` : `${p.date} · ${p.tierName} · ${p.title}`;
  const r = mine?.done ? vs({ pct: mine.best, runs: mine.runs.length }, { pct, runs }) : null;
  const body = [
    h('p', { class: 'acc', text: `# ${nick} challenges you` }),
    h('pre', { class: 'acc3 bigch', text: bigText(`${pct}%`) }),
    h('p', { text: `${nick} scored ${pct}% in ${runs} run${runs === 1 ? '' : 's'} on ${name}.` }),
    r === null ? h('p', { class: 'muted', text: 'same picture, same 6 runs. higher score wins, fewer runs breaks a tie.' })
      : h('p', { class: `vs ${r > 0 ? 'win' : r < 0 ? 'lose' : ''}` }, h('b', { text: r > 0 ? 'YOU WIN' : r < 0 ? 'THEY WIN' : 'DRAW' }), ` · you already scored ${mine.best}% in ${mine.runs.length}`),
    h('div', { class: 'row' }, btn(mine?.done ? 'see your result' : 'ACCEPT', null, { href: `#/play/${id}`, primary: true }), btn('home', null, { href: '#/' })),
  ];
  main.replaceChildren(h('div', { class: 'page center' }, win('CHALLENGE', body, { cls: 'solid hot', right: festive ? 'advent' : 'classic' })));
}

function notFound() {
  setTheme(seasonal(), true); setNav('', '404');
  main.replaceChildren(h('div', { class: 'page center' }, win('404', [h('pre', { class: 'acc', text: bigText('404') }), h('p', { text: 'bash: no such picture or directory' }), btn('home', null, { href: '#/', primary: true })], { cls: 'solid' })));
}

/* ================================================================== */
/*  router                                                             */
/* ================================================================== */
/** Safety net: a page that throws shows a friendly panel instead of a blank screen. */
function crashView(e) {
  console.error(e);
  try {
    setStatus('something went wrong');
    main.replaceChildren(h('div', { class: 'page center' }, win('ERROR', [
      h('pre', { class: 'acc', text: '> segmentation fault (core dumped)' }),
      h('p', { text: 'This page hit a bug. Your progress is safe.' }),
      h('div', { class: 'row center' }, btn('home', null, { href: '#/', primary: true }), btn('reload', () => location.reload()), btn('report it', () => openFeedback())),
    ], { cls: 'solid' })));
  } catch (e2) { document.body.textContent = 'Codel hit a bug. Please reload the page.'; }
}
let lastNotice = 0;
addEventListener('unhandledrejection', (ev) => { console.error(ev.reason); if (Date.now() - lastNotice > 8000) { lastNotice = Date.now(); try { toast('network hiccup: some online features may be offline'); } catch (e) { /* ignore */ } } });
function route() { try { routeInner(); } catch (e) { crashView(e); } fitGuardSoon(); }

/* ---------- one page on any screen ----------
   1) sizeShell: the app shell takes the real visible size (visualViewport when the browser has one), not 100dvh,
      which Safari can get wrong with its toolbars, tab bar or zoom. --vh / --vw are 1% of that box.
   2) fitGuard: after every layout, if anything still pokes out of the window, step the whole app down a little
      (zoom 1 → .94 → .88 → .82 → .76) until it fits. A last safety net, so no page ever scrolls.
   3) ?fit in the URL shows a small readout of the real sizes, for bug reports from any browser. */
const ZOOMS = [1, 0.94, 0.88, 0.82, 0.76];
let zoomAt = 0, guardT = 0, lastShell = '', mutT = 0;
function shellSize() {
  const de = document.documentElement, vv = window.visualViewport;
  let w = innerWidth, hh = innerHeight;
  if (de.clientWidth) w = Math.min(w, de.clientWidth);
  if (de.clientHeight) hh = Math.min(hh, de.clientHeight);
  if (vv && vv.scale <= 1.01) { w = Math.min(w, vv.width); hh = Math.min(hh, vv.height); }
  return [Math.floor(w), Math.floor(hh)];
}
function sizeShell() {
  const [w, hh] = shellSize(), de = document.documentElement, key = `${w}x${hh}`;
  if (key === lastShell) return false;
  lastShell = key;
  de.style.setProperty('--app-w', `${w}px`); de.style.setProperty('--app-h', `${hh}px`);
  de.style.setProperty('--vw', `${w / 100}px`); de.style.setProperty('--vh', `${hh / 100}px`);
  return true;
}
function overflowing() {
  const de = document.documentElement, b = document.body, [, hh] = shellSize();
  if (b.classList.contains('doc-page') || b.classList.contains('wall')) return false;
  if (de.scrollHeight > de.clientHeight + 1 || de.scrollWidth > de.clientWidth + 1) return true;
  const foot = $('.foot'), m = $('#main');
  if (foot && foot.getBoundingClientRect().bottom > hh + 1) return true;
  if (!m) return false;
  if (m.scrollHeight > m.clientHeight + 2) return true;
  // panels inside the page that would need scrolling (editors, logs and opened "deep" text may scroll)
  for (const el of m.querySelectorAll('.win-body, .page, .vspanel, .tabbox, .gallery')) {
    if (!el.offsetParent || el.closest('.hvleft.deep, .stdout')) continue;
    if (/(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 2) return true;
  }
  return false;
}
function setZoom(i) { zoomAt = i; document.documentElement.style.setProperty('--z', String(ZOOMS[i])); }
const frames2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
let guardRun = 0;
async function fitGuard(keep) {
  const id = ++guardRun;
  sizeShell();
  if (!keep) { setZoom(0); await frames2(); } // fitted panels re-fit a frame after a size change: measure after that
  for (let i = zoomAt + 1; i < ZOOMS.length && id === guardRun && overflowing(); i++) { setZoom(i); await frames2(); }
  if (fitDbg) showFitDbg();
}
let guardLate = [];
function fitGuardSoon() {
  cancelAnimationFrame(guardT); guardLate.forEach(clearTimeout);
  guardT = requestAnimationFrame(() => fitGuard());
  // content that arrives later (fonts, lists from the server, pictures) gets another look
  guardLate = [250, 700, 1400, 2500].map((ms) => setTimeout(() => { if (overflowing()) fitGuard(true); }, ms));
}
const fitDbg = /[?&]fit\b/.test(location.search) || /[?&]fit\b/.test(location.hash);
if (fitDbg) window.codelFit = { fitGuard, overflowing, shellSize, zoom: () => ZOOMS[zoomAt] };
function showFitDbg() {
  let el = $('#fitdbg');
  if (!el) { el = h('div', { id: 'fitdbg', 'aria-hidden': 'true' }); document.body.append(el); }
  const de = document.documentElement, vv = window.visualViewport, br = document.body.getBoundingClientRect(), fb = $('.foot')?.getBoundingClientRect().bottom;
  const mq = [380, 560, 700, 760, 900, 1000, 1040, 1250, 1500].filter((q) => matchMedia(`(max-width: ${q}px)`).matches).map((q) => `≤${q}`).join(' ');
  el.textContent = `inner     ${innerWidth} x ${innerHeight}\nvisualVP  ${vv ? `${Math.round(vv.width)} x ${Math.round(vv.height)} @${vv.scale.toFixed(2)}` : 'n/a'}\nshell     ${lastShell}  zoom ${ZOOMS[zoomAt]}\ndpr       ${devicePixelRatio}\nhtml      scroll ${de.scrollWidth} x ${de.scrollHeight} / client ${de.clientWidth} x ${de.clientHeight}\nbody      ${Math.round(br.width)} x ${Math.round(br.height)}\nfooter    bottom ${Math.round(fb ?? 0)}\nmedia     ${mq || '(wide)'}\n${navigator.userAgent.slice(0, 60)}`;
}
{
  const onSize = () => { if (sizeShell()) fitGuardSoon(); else if (fitDbg) showFitDbg(); };
  addEventListener('resize', onSize); addEventListener('orientationchange', onSize);
  addEventListener('scroll', () => { if (!document.body.classList.contains('doc-page') && (scrollX || scrollY)) scrollTo(0, 0); }, { passive: true });
  document.addEventListener('fullscreenchange', onSize); document.addEventListener('webkitfullscreenchange', onSize);
  if (window.visualViewport) { visualViewport.addEventListener('resize', onSize); visualViewport.addEventListener('scroll', onSize); }
  sizeShell();
  // content that changes later (fonts, a list loading, a panel opening) only ever steps the size down
  document.fonts?.ready.then(fitGuardSoon);
  new MutationObserver((recs) => { if (recs.every((r) => r.target.closest?.('.grid, .hvtc, .hstxt, .glitch, .tlrow, .countdown, .bigscore'))) return; clearTimeout(mutT); mutT = setTimeout(() => { if (overflowing()) fitGuard(true); }, 250); }).observe($('#main') || document.body, { childList: true, subtree: true });
}
function routeInner() {
  cleanup.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); cleanup = [];
  closeRes();
  const hash = location.hash.replace(/^#\/?/, '');
  const [a, b, c, d, e] = hash.split('/');
  setMode('NORMAL');
  if (!a) seasonal() || today() <= `${ADVENT_YEAR}-12-31` ? adventHome() : classicHome();
  else if (a === 'advent') adventHome();
  else if (a === 'classic') classicHome();
  else if (a === 'play' && b) playView(b);
  else if (a === 'studio') studioView();
  else if (a === 'gallery') galleryView(['top', 'week'].includes(b) ? b : 'new');
  else if (a === 'art' && /^(\d+|f-[a-z]+)$/.test(b || '')) artView(b);
  else if (a === 'stats') statsView();
  else if (a === 'history') historyView(b, c);
  else if (a === 'wall') wallView(b);
  else if (a === 'c' && b) challengeView(b, c, d, e || '');
  else if (a === 'learn') learnView();
  else if (a === 'zen') zenView(b);
  else if (a === 'campaign') (CAMPAIGN_OPEN || (LOCAL && new URLSearchParams(location.search).has('campaign')) ? campaignView(b) : campaignLocked());
  else if (a === 'shop') shopView(b, c);
  else if (a === 'profile') profileView();
  else if (a === 'versus') versusView(b, c);
  else if (a === 'restore') b ? restoreView(b, c) : (location.hash = '#/profile');
  else if (a === 'vs' && (b === 'i' || b === 'p') && c) vsOpen(b, c);
  else if (a === 'vs' && b === 'make' && c) vsMakeView(c);
  else notFound();
  main.scrollTop = 0;
}

addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const go = { 1: '#/', 2: '#/classic', 3: '#/studio', 4: '#/gallery', 5: '#/stats', 6: '#/learn', 7: '#/campaign', 8: '#/versus', z: '#/zen', s: '#/shop', p: '#/profile', y: '#/history' }[e.key];
  if (go) { location.hash = go; e.preventDefault(); }
  else if (e.key === '?') { openHelp(); e.preventDefault(); }
  else if (e.key === 'm' || e.key === 'M') { toggleMusic(); e.preventDefault(); }
});

function showMusic() {
  const box = $('#musicSongs');
  if (box) {
    const R = rewards(), cur = store.song || 'auto';
    box.replaceChildren(h('span', { class: 'muted', text: 'song ' }),
      ...[['auto', 'auto', null], ...ITEMS.filter((i) => i.type === 'song').map((i) => [i.song, i.name, i])].map(([k, label, it]) => {
        const own = !it || R.has(it.id);
        return h('button', { type: 'button', class: own ? '' : 'nown', 'aria-pressed': String(own && cur === k), title: k === 'auto' ? 'christmas on advent screens, classic elsewhere' : own ? label : it.unlock ? 'unlock: clear the season 1 beta' : 'from the shop',
          text: own ? label : `${label}·lock`,
          onclick: () => {
            if (!own) return toast(it.unlock ? 'unlock it: clear all 5 campaign beta levels' : 'look out for it in the shop');
            store.song = k; save(); music.setSong(songFor(document.body.classList.contains('xmas')));
            if (!music.on) { store.music = music.set(true) ? 1 : 0; }
            showMusic(); toast(`♪ ${label}`);
          } });
      }));
  }
  const b = $('#musicBtn'); b.setAttribute('aria-pressed', String(music.on)); b.classList.toggle('on', music.on);
  $('#musicOn .bl').textContent = music.on ? 'music on' : 'music off'; $('#musicOn').classList.toggle('pri', music.on);
  $('#musicVol').value = Math.round(music.volume * 100); $('#musicVolN').textContent = Math.round(music.volume * 100);
  b.title = music.on ? 'Music on (M to turn off)' : 'Music off (M to turn on)';
}
function toggleMusic() {
  if (music.on && music.justUnlocked) { showMusic(); return toast('♪ music on'); } // that click is what let the sound start
  store.music = music.set(!music.on) ? 1 : 0; save(); showMusic();
  toast(music.on ? `♪ ${ITEMS.find((i) => i.type === 'song' && i.song === music.song)?.name || 'music'}` : 'music off');
}

/** Run a screen change with a short cross-fade (View Transitions where supported, CSS fade elsewhere). */
function swapTheme(fn) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = document.startViewTransition(fn); t.ready.catch(() => {}); t.finished.catch(() => {}); }
  else fn();
}

/* ---------- feedback: ideas, bugs, requests, straight to the maker ---------- */
const REPO = 'https://github.com/karambinning/codel';
function openFeedback() {
  const dlg = $('#fbDlg');
  let kind = 'idea';
  const kinds = h('div', { class: 'zchips' }, ...[['idea', 'idea / request'], ['bug', 'something broke'], ['love', 'i love this'], ['other', 'other']].map(([k, t]) => {
    const b = h('button', { type: 'button', text: t, 'aria-pressed': String(k === kind), onclick: () => { kind = k; kinds.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); } });
    return b;
  }));
  const text = h('textarea', { class: 'zin fbtext', rows: 6, maxlength: 2000, placeholder: 'what should Codel have? what went wrong? anything goes.', 'aria-label': 'Your feedback' });
  const contact = h('input', { class: 'zin', maxlength: 80, placeholder: 'optional: a name or how to reach you', 'aria-label': 'Contact (optional)' });
  const note = h('div', { class: 'muted small', text: API_OFF ? 'the feedback inbox switches on very soon. for now, send opens a GitHub issue (free account needed), or copy it.' : 'it goes straight to the maker. no account needed.' });
  const msg = () => `[${kind}] ${text.value.trim()}${contact.value.trim() ? `\n\nfrom: ${contact.value.trim()}` : ''}\n\n(page: ${location.hash || '#/'})`;
  const send = async () => {
    if (text.value.trim().length < 3) { text.focus(); toast('write a little more first'); return; }
    if (API_OFF) {
      const title = `[${kind}] ${text.value.trim().split('\n')[0].slice(0, 60)}`;
      open(`${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(msg())}&labels=feedback`, '_blank', 'noopener');
      dlg.close(); return;
    }
    const r = await api('feedback', { player: store.player, kind, text: text.value, contact: contact.value, page: location.hash || '#/' });
    if (r && r.ok) { dlg.close(); toast('thank you! feedback sent'); } else toast((r && r.error) || 'could not send: try again in a bit');
  };
  $('#fbBody').replaceChildren(win('FEEDBACK.TXT', [
    h('p', { class: 'acc', text: '# tell us what you think' }),
    h('p', { text: 'ideas, features you want, bugs, puzzles you loved or hated. every message is read.' }),
    kinds, text, contact, note,
    h('div', { class: 'row end' }, btn('cancel', () => dlg.close()), API_OFF ? btn('copy', async () => { try { await navigator.clipboard.writeText(msg()); toast('copied'); } catch (e) { toast('copy failed: select the text instead'); } }) : '', btn('send', send, { primary: true })),
  ]));
  dlg.showModal(); text.focus();
}

function openHelp() {
  $('#nickInput').value = store.nick || '';
  $('#helpDlg').showModal();
}

/* ================================================================== */
/*  start                                                              */
/* ================================================================== */
(async function start() {
  if (framedByOthers()) { document.body.textContent = 'Codel cannot be shown inside another site. Open it directly.'; return; }
  measureRatio();
  if (store.layout) { delete store.layout; save(); } // forget the old saved vertical choice
  $('#host').textContent = 'advent';
  plasma = startPlasma($('#plasma'));
  setTheme(seasonal(), false);
  $('#helpBtn').addEventListener('click', openHelp);
  // phones: the nav folds into a menu sheet
  const menuB = $('#menuBtn'), navEl = $('#mainNav');
  const menu = (v) => { document.body.classList.toggle('navopen', v); menuB.setAttribute('aria-expanded', String(v)); menuB.textContent = v ? '[× close]' : '[≡ menu]'; };
  menuB.addEventListener('click', () => menu(!document.body.classList.contains('navopen')));
  navEl.addEventListener('click', (e) => { if (e.target.closest('a, #helpBtn')) menu(false); });
  addEventListener('hashchange', () => menu(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('navopen')) menu(false); });
  // any width: if every tab can't be shown in full, the nav folds into the same menu sheet phones use
  const bar = $('.bar');
  const fitNav = () => {
    const b = document.body;
    if (b.classList.contains('navopen')) return;
    b.classList.remove('navfold');
    if (innerWidth > 760 && (navEl.scrollWidth > navEl.clientWidth + 1 || bar.scrollWidth > bar.clientWidth + 1)) b.classList.add('navfold');
  };
  let navT = 0;
  const fitSoon = () => { cancelAnimationFrame(navT); navT = requestAnimationFrame(fitNav); };
  addEventListener('resize', fitSoon); addEventListener('hashchange', fitSoon);
  document.fonts?.ready.then(fitSoon); fitSoon();
  $('#fbLink').addEventListener('click', (e) => { e.preventDefault(); openFeedback(); });
  // music button opens a small panel: on/off + volume. M still switches it on/off.
  if (typeof store.vol === 'number') music.setVolume(store.vol);
  const pop = $('#musicPop'), mb = $('#musicBtn');
  const place = () => { const r = mb.getBoundingClientRect(); pop.style.top = `${r.bottom + 4}px`; pop.style.right = `${Math.max(6, innerWidth - r.right)}px`; };
  const openPop = (v) => { pop.hidden = !v; mb.setAttribute('aria-expanded', String(v)); if (v) place(); };
  mb.addEventListener('click', () => { if (music.on && music.justUnlocked) { showMusic(); } openPop(pop.hidden); });
  $('#musicOn').addEventListener('click', toggleMusic);
  $('#musicVol').addEventListener('input', (e) => {
    const v = e.target.value / 100; music.setVolume(v); store.vol = v; $('#musicVolN').textContent = e.target.value;
    if (!music.on && v > 0) toggleMusic(); save();
  });
  addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !mb.contains(e.target)) openPop(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) openPop(false); });
  addEventListener('hashchange', () => openPop(false));
  addEventListener('resize', () => { if (!pop.hidden) place(); });
  if (store.music !== 0) { // on unless turned off. Browsers may hold sound until the first click or key press, then it starts
    music.set(true);
    const unlock = () => music.unlock();
    addEventListener('pointerdown', unlock, { once: true }); addEventListener('keydown', unlock, { once: true });
  }
  showMusic();
  $('#helpDlg').addEventListener('close', () => {
    const v = $('#nickInput').value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16);
    store.nick = v; store.seenHelp = 1; save();
  });
  addEventListener('hashchange', () => { for (const id of ['#helpDlg', '#fbDlg']) { const d = $(id); if (d && d.open) d.close(); } });
  $('#resDlg').addEventListener('click', (e) => { if (e.target.id === 'resDlg') e.target.close(); });
  addEventListener('hashchange', () => swapTheme(route));
  // New day (midnight, or waking a laptop the next morning): reload the home screens so new puzzles and doors appear.
  // In a puzzle or the studio we only tell the player, so nobody loses what they are typing.
  let day = today();
  const dayCheck = () => {
    const d = today(); if (d === day) return; day = d;
    const a = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (!a || a === 'advent' || a === 'classic' || a === 'stats' || a === 'zen') swapTheme(route);
    toast(seasonal() ? 'a new door is open!' : 'new puzzles are out!');
  };
  setInterval(dayCheck, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) dayCheck(); });
  await boot();
  route(); vsBadge();
  if (!store.seenHelp) setTimeout(openHelp, 400);
})();
