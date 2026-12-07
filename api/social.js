// Social: leaderboards (global / friends / national), gallery comments and shares, and accounts
// (a unique name + a secret phrase, so you can be "you" on any device).
// Privacy: national boards keep only the 2-letter country Cloudflare gives each request, nothing finer.

import { cleanText, isClean } from './moderation.js';
import { weekOf } from './versus.js';

const PLAYER_RE = /^[a-f0-9]{32}$/;
const FID_RE = /^[a-z2-9]{10}$/;
const HANDLE_RE = /^[A-Za-z0-9_-]{3,16}$/;
const CC_RE = /^[A-Z]{2}$/;
const DAY = 864e5;
const ok = (data) => ({ status: 200, data });
const no = (error, status = 400) => ({ status, data: { error } });

/* ------------------------------------------------------------------ */
/*  country                                                            */
/* ------------------------------------------------------------------ */
/** The visitor's country from Cloudflare (cf.country, or the cf-ipcountry header). '' when unknown. */
export function countryOf(req) {
  const c = String((req.cf && req.cf.country) || req.headers.get('cf-ipcountry') || '').toUpperCase();
  return CC_RE.test(c) && c !== 'XX' && c !== 'T1' ? c : '';
}
export async function setCountry(db, player, cc) {
  if (!cc || !PLAYER_RE.test(player || '')) return;
  await db.prepare('INSERT INTO player_cc (player, cc, updated) VALUES (?, ?, ?) ON CONFLICT(player) DO UPDATE SET cc = excluded.cc, updated = excluded.updated')
    .bind(player, cc, Date.now()).run();
}

/* ------------------------------------------------------------------ */
/*  leaderboards                                                       */
/* ------------------------------------------------------------------ */
const METRICS = {
  // value, extra condition. ?1 / ?2 = this week's window, ?3 = oldest day a streak can still be alive
  week: { v: 'COALESCE((SELECT SUM(r.pct) FROM results r WHERE r.player = p.player AND r.created >= ?1 AND r.created < ?2), 0)', w: '1' },
  streak: { v: 'CASE WHEN p.last_day >= ?3 THEN p.streak ELSE 0 END', w: '1' },
  perfect: { v: 'p.perfect', w: '1' },
};
/**
 * q: { scope: global|friends|country, metric: week|streak|perfect, player, fids: 'a,b,c', cc }
 * Friends = your versus friends (by public friend id). National = players whose last result came from your country.
 */
export async function board(db, q, reqCc, alive) {
  const scope = ['global', 'friends', 'country'].includes(q.scope) ? q.scope : 'global';
  const metric = METRICS[q.metric] ? q.metric : 'week';
  const me = PLAYER_RE.test(q.player || '') ? q.player : '';
  const w = weekOf();
  const M = METRICS[metric];
  let filter = "?3 = ?3 AND p.nick != ''", binds = [w.start, w.end, alive], cc = '';
  if (scope === 'country') {
    cc = (me && (await db.prepare('SELECT cc FROM player_cc WHERE player = ?').bind(me).first())?.cc) || reqCc;
    if (!cc) return ok({ scope, metric, cc: '', week: w.key, rows: [], note: 'no country yet: finish a puzzle online and you will join your national board' });
    filter += ' AND p.player IN (SELECT player FROM player_cc WHERE cc = ?4)';
    binds.push(cc);
  } else if (scope === 'friends') {
    const fids = String(q.fids || '').split(',').filter((f) => FID_RE.test(f)).slice(0, 100);
    const list = fids.map((f) => `'${f}'`).join(','); // safe: every fid matched FID_RE (a-z2-9 only)
    filter = `?3 = ?3 AND (p.player IN (SELECT player FROM vs_players WHERE fid IN (${list || "''"})) OR p.player = ?4)`;
    binds.push(me);
  }
  const nick = scope === 'friends' ? "COALESCE(NULLIF(p.nick, ''), (SELECT v.nick FROM vs_players v WHERE v.player = p.player LIMIT 1), 'friend')" : 'p.nick';
  const rows = (await db.prepare(`SELECT p.player AS pl, ${nick} AS nick, ${M.v} AS v, p.best AS best FROM players p
    WHERE ${filter} AND ${M.v} > 0 ORDER BY v DESC, p.updated ASC LIMIT 25`).bind(...binds).all()).results || [];
  let you = null;
  if (me) {
    const i = rows.findIndex((r) => r.pl === me);
    if (i >= 0) you = { rank: i + 1, v: rows[i].v };
    else {
      const mine = await db.prepare(`SELECT ${M.v} AS v FROM players p WHERE p.player = ?4`).bind(w.start, w.end, alive, me).first();
      if (mine && mine.v > 0) {
        const above = await db.prepare(`SELECT COUNT(*) AS c FROM players p WHERE ${filter} AND ${M.v} > ?${binds.length + 1}`).bind(...binds, mine.v).first();
        you = { rank: above.c + 1, v: mine.v };
      }
    }
  }
  return ok({ scope, metric, cc, week: w.key, rows: rows.map((r) => ({ nick: r.nick, v: r.v, best: r.best, me: r.pl === me })), you });
}

/* ------------------------------------------------------------------ */
/*  gallery comments and shares                                        */
/* ------------------------------------------------------------------ */
export const COMMENT_MAX = 240;
export async function comments(db, artId, player) {
  const art = await db.prepare('SELECT player FROM art WHERE id = ? AND hidden = 0').bind(artId).first();
  if (!art) return no('not found', 404);
  const rows = (await db.prepare('SELECT c.id, c.player, c.nick, c.text, c.created, p.avatar FROM comments c LEFT JOIN vs_players p ON p.player = c.player WHERE c.art = ? AND c.hidden = 0 ORDER BY c.id ASC LIMIT 200').bind(artId).all()).results || [];
  const isOwner = PLAYER_RE.test(player || '') && art.player === player;
  return ok({ items: rows.map((r) => ({ id: r.id, nick: r.nick, avatar: r.avatar || '', text: r.text, created: r.created, mine: r.player === player, canDelete: r.player === player || isOwner })) });
}
export async function addComment(db, artId, b, ipk, limit) {
  if (!PLAYER_RE.test(b.player || '')) return no('bad player');
  const art = await db.prepare('SELECT id, player, title FROM art WHERE id = ? AND hidden = 0').bind(artId).first();
  if (!art) return no('not found', 404);
  const text = cleanText(b.text, COMMENT_MAX);
  const nick = cleanText(b.nick, 16) || 'anon';
  if (text.length < 1) return no('Write something first.');
  if (!isClean(text) || !isClean(nick)) return no('Please keep comments friendly.');
  if (!(await limit(db, `cm:${ipk}`, 40, 3600)) || !(await limit(db, `cmp:${b.player}`, 60, 86400))) return no('That is a lot of comments. Take a breather!', 429);
  const r = await db.prepare('INSERT INTO comments (art, player, nick, text, ip, created) VALUES (?, ?, ?, ?, ?, ?) RETURNING id').bind(artId, b.player, nick, text, ipk, Date.now()).first();
  // tell the artist (their versus inbox), unless they commented on their own piece
  if (art.player !== b.player) {
    const owner = await db.prepare('SELECT fid FROM vs_players WHERE player = ? LIMIT 1').bind(art.player).first();
    if (owner) await db.prepare("INSERT INTO vs_inbox (to_fid, from_fid, kind, body, created) VALUES (?, '', 'comment', ?, ?)")
      .bind(owner.fid, JSON.stringify({ art: artId, title: art.title, nick, text: text.slice(0, 80) }), Date.now()).run();
  }
  return ok({ id: r.id });
}
export async function commentAct(db, cid, act, b, ipk, threshold = 3) {
  if (!PLAYER_RE.test(b.player || '')) return no('bad player');
  const c = await db.prepare('SELECT c.id, c.art, c.player, a.player AS owner FROM comments c JOIN art a ON a.id = c.art WHERE c.id = ?').bind(cid).first();
  if (!c) return no('not found', 404);
  if (act === 'delete') {
    if (c.player !== b.player && c.owner !== b.player) return no('not yours', 403);
    await db.prepare('DELETE FROM comments WHERE id = ?').bind(cid).run();
    return ok({ ok: true });
  }
  const r = await db.prepare('INSERT OR IGNORE INTO comment_reports (comment, ip) VALUES (?, ?)').bind(cid, ipk).run();
  if (r.meta && r.meta.changes) {
    const n = (await db.prepare('SELECT COUNT(*) AS n FROM comment_reports WHERE comment = ?').bind(cid).first()).n;
    await db.prepare('UPDATE comments SET reports = ?, hidden = CASE WHEN ? >= ? THEN 1 ELSE hidden END WHERE id = ?').bind(n, n, threshold, cid).run();
  }
  return ok({ ok: true });
}
export async function share(db, artId, b) {
  if (!PLAYER_RE.test(b.player || '')) return no('bad player');
  const art = await db.prepare('SELECT id FROM art WHERE id = ? AND hidden = 0').bind(artId).first();
  if (!art) return no('not found', 404);
  const r = await db.prepare('INSERT OR IGNORE INTO share_log (art, player) VALUES (?, ?)').bind(artId, b.player).run();
  if (r.meta && r.meta.changes) await db.prepare('INSERT INTO art_shares (art, n) VALUES (?, 1) ON CONFLICT(art) DO UPDATE SET n = n + 1').bind(artId).run();
  const row = await db.prepare('SELECT n FROM art_shares WHERE art = ?').bind(artId).first();
  return ok({ shares: row ? row.n : 0 });
}

/* ------------------------------------------------------------------ */
/*  accounts: a unique name + a secret phrase                          */
/* ------------------------------------------------------------------ */
// The secret is never stored: only PBKDF2-SHA256 (100k rounds, per-account salt). Logins are rate limited per name
// and per network, so a short secret phrase still takes far too long to guess.
const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
async function kdf(secret, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret).normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256)));
}
function eq(a, b) { let d = a.length ^ b.length; for (let i = 0; i < Math.min(a.length, b.length); i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const secretOk = (s) => typeof s === 'string' && s.trim().length >= 8 && s.length <= 64;
const BLOB_MAX = 250000;

export async function account(db, b, ipk, limit) {
  const op = b.op;
  if (op === 'claim') {
    if (!PLAYER_RE.test(b.player || '') || !FID_RE.test(b.fid || '')) return no('bad player');
    if (!HANDLE_RE.test(b.name || '') || !isClean(b.name)) return no('Names are 3 to 16 letters, numbers, _ or -, and friendly.');
    if (!secretOk(b.secret)) return no('Your secret phrase needs at least 8 characters.');
    if (!(await limit(db, `acc:${ipk}`, 6, 86400))) return no('Too many new accounts from here today.', 429);
    const key = b.name.toLowerCase();
    if (await db.prepare('SELECT 1 AS x FROM accounts WHERE handle = ?').bind(key).first()) return no('That name is taken. Try another.', 409);
    const mine = await db.prepare('SELECT name FROM accounts WHERE player = ?').bind(b.player).first();
    if (mine) return no(`This device is already signed in as ${mine.name}.`, 409);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.prepare('INSERT INTO accounts (handle, name, salt, hash, player, fid, blob, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(key, b.name, salt, await kdf(b.secret, salt), b.player, b.fid, typeof b.blob === 'string' ? b.blob.slice(0, BLOB_MAX) : '', Date.now(), Date.now()).run();
    await db.prepare("UPDATE players SET nick = ? WHERE player = ?").bind(b.name, b.player).run();
    return ok({ name: b.name });
  }
  if (op === 'login') {
    if (typeof b.name !== 'string' || !HANDLE_RE.test(b.name) || typeof b.secret !== 'string') return no('Wrong name or secret.', 401);
    const key = b.name.toLowerCase();
    if (!(await limit(db, `lgn:${key}`, 8, 3600)) || !(await limit(db, `lgi:${ipk}`, 30, 3600))) return no('Too many tries. Wait an hour and try again.', 429);
    const a = await db.prepare('SELECT name, salt, hash, player, fid, blob FROM accounts WHERE handle = ?').bind(key).first();
    const h = await kdf(b.secret, a ? a.salt : '00'.repeat(16)); // same work either way, so timing does not reveal which names exist
    if (!a || !eq(h, a.hash)) return no('Wrong name or secret.', 401);
    return ok({ name: a.name, player: a.player, fid: a.fid, blob: a.blob || '' });
  }
  // the rest act on the account this device's private player id belongs to
  if (!PLAYER_RE.test(b.player || '')) return no('bad player');
  const a = await db.prepare('SELECT handle, name, salt, hash FROM accounts WHERE player = ?').bind(b.player).first();
  if (op === 'me') return ok({ name: a ? a.name : null });
  if (!a) return no('not signed in', 401);
  if (op === 'push') {
    if (typeof b.blob !== 'string' || b.blob.length > BLOB_MAX) return no('profile too big');
    if (!(await limit(db, `push:${b.player}`, 120, 3600))) return no('slow down', 429);
    await db.prepare('UPDATE accounts SET blob = ?, updated = ? WHERE handle = ?').bind(b.blob, Date.now(), a.handle).run();
    return ok({ ok: true });
  }
  if (op === 'secret') {
    if (!eq(await kdf(b.old || '', a.salt), a.hash)) return no('Your current secret is not right.', 401);
    if (!secretOk(b.secret)) return no('Your new secret phrase needs at least 8 characters.');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.prepare('UPDATE accounts SET salt = ?, hash = ? WHERE handle = ?').bind(salt, await kdf(b.secret, salt), a.handle).run();
    return ok({ ok: true });
  }
  return no('unknown op');
}
