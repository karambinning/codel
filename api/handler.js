// Codel API. Runs on Cloudflare Pages Functions (D1) and on the local Node server (SQLite shim).
// Every score is recomputed on the server from the submitted output; client scores are ignored.

import { getPuzzle } from '../public/js/puzzles.js';
import { renderRef, renderFrames, score, scoreFrames, validGrid, validFrames, countChars, MAX_RUNS, MAX_CODE, STUDIO_MAX_CODE } from '../public/js/engine.js';
import { cleanText, isClean } from './moderation.js';
import { weekKey, prevWeek, themeFor } from '../public/js/weekly.js';
import { versus, sync } from './versus.js';
import { countryOf, setCountry, board, comments, addComment, commentAct, share, account } from './social.js';

const PLAYER_RE = /^[a-f0-9]{32}$/;
const NICK_RE = /^[A-Za-z0-9_\-]{2,16}$/;
const targets = new Map();

/** Every frame of a puzzle's target (one for a still). Kept for the busiest puzzles only, so memory stays flat. */
function targetFrames(p) {
  if (!targets.has(p.id)) {
    if (targets.size >= 48) targets.delete(targets.keys().next().value);
    targets.set(p.id, renderFrames(p));
  }
  return targets.get(p.id);
}
const target = (p) => targetFrames(p)[0];

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
const bad = (msg, status = 400) => json({ error: msg }, status);

async function body(req, max = 80000) {
  const len = +(req.headers.get('content-length') || 0);
  if (len > max) throw new Error('too large');
  const txt = await req.text();
  if (txt.length > max) throw new Error('too large');
  return JSON.parse(txt || '{}');
}

/** Latest calendar date anywhere on Earth right now (UTC+14). Stops people playing tomorrow's door early. */
function latestDate(now = Date.now()) {
  return new Date(now + 14 * 3600e3).toISOString().slice(0, 10);
}

const dayBefore = (d) => new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
const thisWeek = () => weekKey(new Date(Date.now()).toISOString().slice(0, 10));

// Short-lived in-memory cache for the shared (not per-player) parts of busy endpoints.
// Each server instance keeps its own copy for a few seconds, so a rush of players reads the database far less.
const memo = new Map();
async function cached(key, ttlMs, fn) {
  const hit = memo.get(key);
  if (hit && hit.t > Date.now()) return hit.v;
  const v = await fn();
  memo.set(key, { v, t: Date.now() + ttlMs });
  if (memo.size > 500) memo.delete(memo.keys().next().value);
  return v;
}

async function hashIp(req, env) {
  // cf-connecting-ip is set by Cloudflare (and by server.mjs from the socket). X-Forwarded-For is client-controlled, so it is ignored.
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const data = new TextEncoder().encode(`${env.IP_SALT || 'codel'}:${ip}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time secret comparison (compare hashes, so length and content do not leak through timing). */
async function sameSecret(a, b) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

/** Fixed-window rate limit stored in the DB. Returns true if allowed. */
async function limit(db, key, max, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  const row = await db.prepare('SELECT n, reset FROM rl WHERE k = ?').bind(key).first();
  if (!row || row.reset <= now) {
    await db.prepare('INSERT OR REPLACE INTO rl (k, n, reset) VALUES (?, 1, ?)').bind(key, now + windowSec).run();
    return true;
  }
  if (row.n >= max) return false;
  await db.prepare('UPDATE rl SET n = n + 1 WHERE k = ?').bind(key).run();
  return true;
}

async function puzzleStats(db, puzzleId, player) {
  const { agg, hist, top } = await cached(`ps:${puzzleId}`, 10e3, async () => {
    const agg = await db.prepare('SELECT COUNT(*) AS n, AVG(pct) AS avg, SUM(pct = 100) AS perfect FROM results WHERE puzzle = ?').bind(puzzleId).first();
    const hist = Array(11).fill(0);
    const rows = (await db.prepare('SELECT MIN(pct / 10, 10) AS b, COUNT(*) AS c FROM results WHERE puzzle = ? GROUP BY b').bind(puzzleId).all()).results || [];
    for (const r of rows) hist[r.b] = r.c;
    const top = (await db.prepare(
      "SELECT nick, chars, runs FROM results WHERE puzzle = ? AND pct = 100 AND nick != '' ORDER BY chars ASC, runs ASC, created ASC LIMIT 10"
    ).bind(puzzleId).all()).results || [];
    return { agg, hist, top };
  });
  let you = null;
  if (player && PLAYER_RE.test(player)) {
    const me = await db.prepare('SELECT pct, runs, chars FROM results WHERE puzzle = ? AND player = ?').bind(puzzleId, player).first();
    if (me) {
      const below = await db.prepare('SELECT COUNT(*) AS c FROM results WHERE puzzle = ? AND (pct < ? OR (pct = ? AND runs > ?))')
        .bind(puzzleId, me.pct, me.pct, me.runs).first();
      you = { ...me, beat: agg.n > 1 ? Math.round((below.c / (agg.n - 1)) * 100) : 100 };
    }
  }
  return { players: agg.n || 0, avg: agg.n ? Math.round(agg.avg) : 0, perfect: agg.perfect || 0, hist, top, you };
}

/** Daily streak: a day counts when you finish a puzzle dated that day (or yesterday, for other time zones). */
async function bumpStreak(db, player, nick, day, pct) {
  const now = latestDate();
  const fresh = day >= dayBefore(dayBefore(now)); // replaying old puzzles cannot build a streak
  const me = await db.prepare('SELECT last_day, streak, best FROM players WHERE player = ?').bind(player).first();
  let last = me ? me.last_day : '', streak = me ? me.streak : 0;
  if (fresh && day > last) { streak = last === dayBefore(day) ? streak + 1 : 1; last = day; }
  const best = Math.max(me ? me.best : 0, streak);
  await db.prepare(
    `INSERT INTO players (player, nick, last_day, streak, best, plays, perfect, updated) VALUES (?, ?, ?, ?, ?, 1, ?, ?)
     ON CONFLICT(player) DO UPDATE SET nick = CASE WHEN excluded.nick != '' THEN excluded.nick ELSE nick END,
       last_day = excluded.last_day, streak = excluded.streak, best = excluded.best, plays = plays + 1, perfect = perfect + excluded.perfect, updated = excluded.updated`
  ).bind(player, nick, last, streak, best, pct === 100 ? 1 : 0, Date.now()).run();
  return { streak, best };
}

/** Streak + perfect leaderboards. A streak is alive if its last day is today or yesterday. */
async function leaders(db, player) {
  const alive = dayBefore(dayBefore(latestDate()));
  const lists = await cached('leaders', 30e3, async () => ({
    streaks: (await db.prepare("SELECT nick, streak, best FROM players WHERE last_day >= ? AND nick != '' AND streak > 0 ORDER BY streak DESC, best DESC, updated ASC LIMIT 10").bind(alive).all()).results || [],
    perfect: (await db.prepare("SELECT nick, perfect, plays FROM players WHERE nick != '' AND perfect > 0 ORDER BY perfect DESC, plays ASC LIMIT 10").all()).results || [],
    players: (await db.prepare('SELECT COUNT(*) AS n FROM players').first()).n || 0,
  }));
  let you = null;
  if (player && PLAYER_RE.test(player)) {
    const me = await db.prepare('SELECT last_day, streak, best, plays, perfect FROM players WHERE player = ?').bind(player).first();
    if (me) {
      const cur = me.last_day >= alive ? me.streak : 0;
      const above = cur ? (await db.prepare('SELECT COUNT(*) AS c FROM players WHERE last_day >= ? AND streak > ?').bind(alive, cur).first()).c : null;
      you = { streak: cur, best: me.best, plays: me.plays, perfect: me.perfect, rank: above === null ? null : above + 1 };
    }
  }
  return { ...lists, you };
}

const SOCIAL_COLS = '(SELECT COUNT(*) FROM comments c WHERE c.art = art.id AND c.hidden = 0) AS ncom, COALESCE((SELECT n FROM art_shares s WHERE s.art = art.id), 0) AS shares';
const ART_COLS = `id, nick, title, w, h, output, code, likes, created, ${SOCIAL_COLS}`;
const LIST_COLS = `id, nick, title, w, h, output, likes, created, ${SOCIAL_COLS}`; // lists skip code (can be 20 KB each)
const artOut = (r) => r && ({ ...r, output: r.output.split('\n') });

async function route(req, env, url) {
  const db = env.DB;
  if (!db) return bad('database not configured', 503);
  const path = url.pathname.replace(/\/+$/, '');
  const method = req.method;

  if (method === 'POST') {
    // Only accept writes from our own site when an origin is configured.
    const origin = req.headers.get('origin');
    if (env.ALLOWED_ORIGIN && origin && !env.ALLOWED_ORIGIN.split(',').includes(origin)) return bad('forbidden origin', 403);
  }

  /* ---------- health ---------- */
  if (path === '/api/health') return json({ ok: true, date: latestDate() });

  /* ---------- daily results ---------- */
  if (path === '/api/result' && method === 'POST') {
    const b = await body(req);
    const p = getPuzzle(b.puzzle);
    if (!p) return bad('unknown puzzle');
    if (p.date > latestDate()) return bad('puzzle not open yet', 403);
    if (!PLAYER_RE.test(b.player || '')) return bad('bad player');
    const frames = p.frames || 1;
    if (frames > 1 ? !validFrames(b.output, p.w, p.h, frames) : !validGrid(b.output, p.w, p.h)) return bad('bad output');
    const runs = Math.floor(+b.runs);
    if (!(runs >= 1 && runs <= MAX_RUNS)) return bad('bad runs');
    const code = String(b.code || '').slice(0, MAX_CODE);
    const chars = countChars(code);
    // over the budget still counts for the picture; it just can't rank on the short-code board
    const inBudget = !p.budget || chars <= p.budget;
    let nick = String(b.nick || '');
    if (nick && (!NICK_RE.test(nick) || !isClean(nick))) nick = '';
    const ipk = await hashIp(req, env);
    if (!(await limit(db, `res:${ipk}`, 120, 3600))) return bad('slow down', 429);

    const pct = frames > 1 ? scoreFrames(targetFrames(p), b.output) : score(target(p), b.output); // server-side truth
    const ins = await db.prepare(
      'INSERT OR IGNORE INTO results (puzzle, player, pct, runs, chars, nick, created) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(p.id, b.player, pct, runs, pct === 100 && inBudget ? chars : 0, nick, Date.now()).run();
    let streak = null;
    if (ins.meta && ins.meta.changes) {
      memo.delete(`ps:${p.id}`); // the player should see themselves counted straight away
      streak = await bumpStreak(db, b.player, nick, p.date, pct);
    }
    await setCountry(db, b.player, countryOf(req));
    return json({ pct, stats: await puzzleStats(db, p.id, b.player), streak });
  }

  if (path === '/api/stats' && method === 'GET') {
    const p = getPuzzle(url.searchParams.get('puzzle'));
    if (!p) return bad('unknown puzzle');
    return json(await puzzleStats(db, p.id, url.searchParams.get('player')));
  }

  if (path === '/api/leaders' && method === 'GET') return json(await leaders(db, url.searchParams.get('player')));

  /* ---------- leaderboards: global / friends / national ---------- */
  if (path === '/api/board' && method === 'GET') {
    const q = Object.fromEntries(url.searchParams);
    const r = await board(db, q, countryOf(req), dayBefore(dayBefore(latestDate())));
    return json(r.data, r.status);
  }

  /* ---------- accounts: name + secret phrase ---------- */
  if (path === '/api/account' && method === 'POST') {
    const b = await body(req, 260000);
    const r = await account(db, b, await hashIp(req, env), limit);
    return json(r.data, r.status);
  }

  /* ---------- weekly studio challenge ---------- */
  if (path === '/api/challenge' && method === 'GET') {
    const week = thisWeek(), last = prevWeek(week);
    return json(await cached(`ch:${week}`, 60e3, async () => {
      const n = (await db.prepare('SELECT COUNT(*) AS n FROM art WHERE week = ? AND hidden = 0').bind(week).first()).n || 0;
      const win = await db.prepare(`SELECT ${LIST_COLS} FROM art WHERE week = ? AND hidden = 0 AND likes > 0 ORDER BY likes DESC, id ASC LIMIT 1`).bind(last).first();
      const [theme, desc] = themeFor(week), [lt] = themeFor(last);
      return { week, theme, desc, entries: n, last: { week: last, theme: lt, winner: artOut(win) } };
    }), 200, { 'cache-control': 'public, max-age=60' });
  }

  /* ---------- community gallery ---------- */
  if (path === '/api/gallery' && method === 'GET') {
    const sort = ['top', 'week'].includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'new';
    const before = Math.floor(+url.searchParams.get('before') || 0);
    const q = sort === 'week'
      ? db.prepare(`SELECT ${LIST_COLS} FROM art WHERE week = ? AND hidden = 0 ORDER BY likes DESC, id DESC LIMIT 24`).bind(thisWeek())
      : sort === 'top'
      ? db.prepare(`SELECT ${LIST_COLS} FROM art WHERE hidden = 0 AND created > ? ORDER BY likes DESC, id DESC LIMIT 24`).bind(Date.now() - 30 * 864e5)
      : before
        ? db.prepare(`SELECT ${LIST_COLS} FROM art WHERE hidden = 0 AND id < ? ORDER BY id DESC LIMIT 24`).bind(before)
        : db.prepare(`SELECT ${LIST_COLS} FROM art WHERE hidden = 0 ORDER BY id DESC LIMIT 24`);
    const rows = (await q.all()).results || [];
    return json({ items: rows.map(artOut) }, 200, { 'cache-control': 'public, max-age=15' });
  }

  if (path === '/api/gallery' && method === 'POST') {
    const b = await body(req);
    if (!PLAYER_RE.test(b.player || '')) return bad('bad player');
    const w = Math.floor(+b.w), h = Math.floor(+b.h);
    if (!(w >= 8 && w <= 160 && h >= 4 && h <= 90)) return bad('bad size');
    if (!validGrid(b.output, w, h)) return bad('bad output');
    if (b.output.join('').trim().length < 10) return bad('Draw a little more before sharing!');
    const title = cleanText(b.title, 40);
    const nick = cleanText(b.nick, 16);
    if (!title) return bad('Add a title');
    if (!isClean(title) || (nick && !isClean(nick))) return bad('Please keep titles and names friendly.');
    const code = String(b.code || '').slice(0, STUDIO_MAX_CODE);
    const ipk = await hashIp(req, env);
    if (!(await limit(db, `art:${ipk}`, 8, 86400)) || !(await limit(db, `artp:${b.player}`, 5, 86400)))
      return bad('Daily sharing limit reached. Come back tomorrow!', 429);
    const r = await db.prepare(
      'INSERT INTO art (player, nick, title, w, h, output, code, ip, week, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id'
    ).bind(b.player, nick || 'anon', title, w, h, b.output.join('\n'), code, ipk, b.challenge ? thisWeek() : '', Date.now()).first();
    return json({ id: r.id });
  }

  if (path === '/api/feedback' && method === 'POST') {
    const b = await body(req);
    if (!PLAYER_RE.test(b.player || '')) return bad('bad player');
    const text = String(b.text || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 2000);
    if (text.length < 3) return bad('Write a little more first.');
    const kind = ['idea', 'bug', 'love', 'other'].includes(b.kind) ? b.kind : 'other';
    const ipk = await hashIp(req, env);
    if (!(await limit(db, `fb:${ipk}`, 10, 86400))) return bad('Thanks! That is plenty for today.', 429);
    await db.prepare('INSERT INTO feedback (player, kind, text, contact, page, ip, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(b.player, kind, text, cleanText(b.contact, 80), cleanText(b.page, 60), ipk, Date.now()).run();
    return json({ ok: true });
  }

  /* ---------- versus online (friends, inbox, groups, leagues) and device sync ---------- */
  if ((path === '/api/vs' || path === '/api/sync') && method === 'POST') {
    const b = await body(req, path === '/api/sync' ? 260000 : 20000);
    const r = await (path === '/api/vs' ? versus : sync)(db, b, await hashIp(req, env), limit);
    return json(r.data, r.status);
  }

  let m = /^\/api\/gallery\/(\d+)$/.exec(path);
  if (m && method === 'GET') {
    const r = await db.prepare(`SELECT ${ART_COLS} FROM art WHERE id = ? AND hidden = 0`).bind(+m[1]).first();
    return r ? json(artOut(r)) : bad('not found', 404);
  }

  m = /^\/api\/gallery\/(\d+)\/comments$/.exec(path);
  if (m && method === 'GET') { const r = await comments(db, +m[1], url.searchParams.get('player')); return json(r.data, r.status); }
  m = /^\/api\/gallery\/(\d+)\/(comment|share)$/.exec(path);
  if (m && method === 'POST') {
    const b = await body(req, 8000);
    const r = m[2] === 'comment' ? await addComment(db, +m[1], b, await hashIp(req, env), limit) : await share(db, +m[1], b);
    return json(r.data, r.status);
  }
  m = /^\/api\/comment\/(\d+)\/(delete|report)$/.exec(path);
  if (m && method === 'POST') {
    const b = await body(req, 4000);
    const r = await commentAct(db, +m[1], m[2], b, await hashIp(req, env), +(env.REPORT_THRESHOLD || 3));
    return json(r.data, r.status);
  }

  m = /^\/api\/gallery\/(\d+)\/(like|report)$/.exec(path);
  if (m && method === 'POST') {
    const b = await body(req);
    if (!PLAYER_RE.test(b.player || '')) return bad('bad player');
    const id = +m[1];
    const art = await db.prepare('SELECT id FROM art WHERE id = ? AND hidden = 0').bind(id).first();
    if (!art) return bad('not found', 404);
    const ipk = await hashIp(req, env);
    if (!(await limit(db, `act:${ipk}`, 300, 3600))) return bad('slow down', 429);
    if (m[2] === 'like') {
      // one like per player id AND per network, so minting new player ids does not farm likes
      const dupe = await db.prepare('SELECT 1 AS x FROM likes WHERE art = ? AND ip = ?').bind(id, ipk).first();
      const r = dupe ? { meta: { changes: 0 } } : await db.prepare('INSERT OR IGNORE INTO likes (art, player, ip) VALUES (?, ?, ?)').bind(id, b.player, ipk).run();
      if (r.meta && r.meta.changes) await db.prepare('UPDATE art SET likes = likes + 1 WHERE id = ?').bind(id).run();
      const row = await db.prepare('SELECT likes FROM art WHERE id = ?').bind(id).first();
      return json({ likes: row.likes });
    }
    const reason = cleanText(b.reason, 200);
    const r = await db.prepare('INSERT OR IGNORE INTO reports (art, player, reason, ip, created) VALUES (?, ?, ?, ?, ?)')
      .bind(id, b.player, reason, ipk, Date.now()).run();
    if (r.meta && r.meta.changes) {
      // auto-hide needs reports from distinct networks, so one person cannot hide a piece with fresh player ids
      const n = (await db.prepare('SELECT COUNT(DISTINCT ip) AS n FROM reports WHERE art = ?').bind(id).first()).n;
      await db.prepare('UPDATE art SET reports = ?, hidden = CASE WHEN ? >= ? THEN 1 ELSE hidden END WHERE id = ?')
        .bind(n, n, +(env.REPORT_THRESHOLD || 3), id).run();
    }
    return json({ ok: true });
  }

  /* ---------- moderation (needs ADMIN_KEY secret) ---------- */
  if (path.startsWith('/api/admin/')) {
    const key = req.headers.get('x-admin-key') || '';
    if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 16 || !(await sameSecret(key, env.ADMIN_KEY))) return bad('unauthorized', 401);
    const ipk = await hashIp(req, env);
    if (!(await limit(db, `adm:${ipk}`, 60, 3600))) return bad('slow down', 429);
    if (path === '/api/admin/reports' && method === 'GET') {
      const rows = (await db.prepare(
        "SELECT a.id, a.title, a.nick, a.output, a.reports, a.hidden, GROUP_CONCAT(r.reason, ' | ') AS reasons FROM art a JOIN reports r ON r.art = a.id GROUP BY a.id ORDER BY a.reports DESC LIMIT 100"
      ).all()).results || [];
      return json({ items: rows });
    }
    if (path === '/api/admin/feedback' && method === 'GET') {
      const rows = (await db.prepare('SELECT id, kind, text, contact, page, created FROM feedback ORDER BY id DESC LIMIT 200').all()).results || [];
      return json({ items: rows });
    }
    m = /^\/api\/admin\/art\/(\d+)\/(hide|show|delete)$/.exec(path);
    if (m && method === 'POST') {
      const id = +m[1];
      if (m[2] === 'delete') {
        await db.batch([
          db.prepare('DELETE FROM likes WHERE art = ?').bind(id),
          db.prepare('DELETE FROM reports WHERE art = ?').bind(id),
          db.prepare('DELETE FROM art WHERE id = ?').bind(id),
        ]);
      } else {
        await db.prepare('UPDATE art SET hidden = ? WHERE id = ?').bind(m[2] === 'hide' ? 1 : 0, id).run();
      }
      return json({ ok: true });
    }
  }

  return bad('not found', 404);
}

// CORS: the static site may live on another origin (e.g. GitHub Pages) than the API.
function cors(req, env) {
  const origin = req.headers.get('origin');
  if (!origin) return {};
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(origin)) return {};
  return {
    'access-control-allow-origin': allowed.length ? origin : '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

export async function handle(req, env) {
  const url = new URL(req.url);
  const ch = cors(req, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ch });
  let res;
  try {
    res = await route(req, env, url);
  } catch (e) {
    if (e instanceof SyntaxError || /too large/.test(e.message)) res = bad('bad request');
    else { console.error(e); res = bad('server error', 500); }
  }
  for (const [k, v] of Object.entries(ch)) res.headers.set(k, v);
  return res;
}
