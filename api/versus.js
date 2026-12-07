// Versus online: friends, an inbox, groups and weekly leagues. Plus device sync codes.
// Identity: `player` is the private random id that signs results; `fid` is the public friend id shown to others.
// The first request from a player claims its fid, and later requests must come from the same player.

import { cleanText, isClean } from './moderation.js';

const PLAYER_RE = /^[a-f0-9]{32}$/;
const FID_RE = /^[a-z2-9]{10}$/;
const NICK_RE = /^[A-Za-z0-9_\-]{2,16}$/;
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LEAGUE_TIERS = ['BIT', 'BYTE', 'WORD', 'BLOCK', 'KERNEL', 'ROOT'];
export const COHORT = 30, PROMOTE = 5, DEMOTE = 5;
const GROUP_CAP = 50, GROUPS_PER_PLAYER = 10, INBOX_KEEP = 60;
const KINDS = ['challenge', 'pic', 'nudge', 'result'];

const DAY = 864e5;
/** Monday 00:00 UTC of the week holding `t`, and the ISO-ish key for it. */
export function weekOf(t = Date.now()) {
  const d = new Date(t), dow = (d.getUTCDay() + 6) % 7;
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY;
  return { key: new Date(start).toISOString().slice(0, 10), start, end: start + 7 * DAY };
}
const dayStart = (t = Date.now()) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const code = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => CODE_ABC[b % CODE_ABC.length]).join('');
const cleanNick = (s) => { const n = String(s || ''); return NICK_RE.test(n) && isClean(n) ? n : ''; };
const cleanAv = (s) => { const a = cleanText(s, 12); return a && isClean(a) ? a : '(^_^)'; };

/** Make sure this player owns this fid; register or refresh the public profile. Returns an error string or null. */
async function claim(db, b) {
  if (!PLAYER_RE.test(b.player || '')) return 'bad player';
  if (!FID_RE.test(b.fid || '')) return 'bad friend id';
  const row = await db.prepare('SELECT player FROM vs_players WHERE fid = ?').bind(b.fid).first();
  if (row && row.player !== b.player) return 'that friend id belongs to someone else';
  const nick = cleanNick(b.nick), av = cleanAv(b.a);
  await db.prepare(`INSERT INTO vs_players (fid, player, nick, avatar, seen) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(fid) DO UPDATE SET nick = CASE WHEN excluded.nick != '' THEN excluded.nick ELSE nick END, avatar = excluded.avatar, seen = excluded.seen`)
    .bind(b.fid, b.player, nick, av, Date.now()).run();
  return null;
}

/** Points = the sum of best scores on puzzles finished in a time window (each puzzle counts once). */
const POINTS = `COALESCE((SELECT SUM(r.pct) FROM results r WHERE r.player = p.player AND r.created >= ?1 AND r.created < ?2), 0)`;
const PLAYS = `(SELECT COUNT(*) FROM results r WHERE r.player = p.player AND r.created >= ?1 AND r.created < ?2)`;

async function cohortTable(db, week, tier, cohort) {
  const w = weekOf(Date.parse(`${week}T00:00:00Z`));
  return (await db.prepare(`SELECT l.fid, p.nick, p.avatar, ${POINTS} AS pts, ${PLAYS} AS plays FROM league l JOIN vs_players p ON p.fid = l.fid
    WHERE l.week = ?3 AND l.tier = ?4 AND l.cohort = ?5 ORDER BY pts DESC, plays ASC, l.joined ASC`).bind(w.start, w.end, week, tier, cohort).all()).results || [];
}
/** Promotion and demotion lines for a cohort of n players. */
export function zones(n, tier) {
  const up = tier < LEAGUE_TIERS.length - 1 ? Math.min(PROMOTE, Math.max(1, Math.floor(n / 3))) : 0;
  const down = tier > 0 && n >= 10 ? DEMOTE : 0;
  return { up, down };
}

async function leagueFor(db, fid) {
  const w = weekOf();
  let me = await db.prepare('SELECT tier, cohort FROM league WHERE week = ? AND fid = ?').bind(w.key, fid).first();
  let moved = null;
  if (!me) {
    // last week's finish decides this week's tier
    const prevKey = weekOf(w.start - DAY).key;
    const prev = await db.prepare('SELECT tier, cohort FROM league WHERE week = ? AND fid = ?').bind(prevKey, fid).first();
    let tier = 0;
    if (prev) {
      const t = await cohortTable(db, prevKey, prev.tier, prev.cohort), rank = t.findIndex((r) => r.fid === fid), z = zones(t.length, prev.tier);
      tier = prev.tier;
      if (rank >= 0 && rank < z.up && t[rank].pts > 0) { tier++; moved = 'up'; }
      else if (rank >= t.length - z.down || (t[rank] && t[rank].pts === 0 && prev.tier > 0)) { tier--; moved = 'down'; }
      tier = Math.max(0, Math.min(LEAGUE_TIERS.length - 1, tier));
    }
    const open = await db.prepare('SELECT cohort, COUNT(*) AS c FROM league WHERE week = ? AND tier = ? GROUP BY cohort HAVING c < ? ORDER BY cohort LIMIT 1').bind(w.key, tier, COHORT).first();
    const cohort = open ? open.cohort : ((await db.prepare('SELECT MAX(cohort) AS m FROM league WHERE week = ? AND tier = ?').bind(w.key, tier).first()).m ?? -1) + 1;
    await db.prepare('INSERT OR IGNORE INTO league (week, fid, tier, cohort, joined) VALUES (?, ?, ?, ?, ?)').bind(w.key, fid, tier, cohort, Date.now()).run();
    me = { tier, cohort };
  }
  const table = await cohortTable(db, w.key, me.tier, me.cohort);
  return { week: w.key, ends: w.end, tier: me.tier, tierName: LEAGUE_TIERS[me.tier], tiers: LEAGUE_TIERS, cohort: me.cohort, moved, ...zones(table.length, me.tier), table };
}

async function groupView(db, g, fid) {
  const w = weekOf(), d0 = dayStart();
  const q = (a, b) => db.prepare(`SELECT m.fid, m.role, p.nick, p.avatar, ${POINTS} AS pts, ${PLAYS} AS plays FROM group_members m JOIN vs_players p ON p.fid = m.fid
    WHERE m.gid = ?3 ORDER BY pts DESC, plays ASC, m.joined ASC`).bind(a, b, g.id).all();
  const [day, week] = await Promise.all([q(d0, d0 + DAY), q(w.start, w.end)]);
  return { id: g.id, code: g.code, name: g.name, owner: g.owner, mine: g.owner === fid, today: day.results || [], week: week.results || [], cap: GROUP_CAP };
}

async function areConnected(db, a, b) {
  const f = await db.prepare('SELECT 1 AS x FROM vs_friends WHERE a = ? AND b = ?').bind(a, b).first();
  if (f) return true;
  return !!(await db.prepare('SELECT 1 AS x FROM group_members m1 JOIN group_members m2 ON m1.gid = m2.gid WHERE m1.fid = ? AND m2.fid = ? LIMIT 1').bind(a, b).first());
}

/** POST /api/vs  { op, player, fid, nick, a, ... } */
export async function versus(db, b, ipk, limit) {
  const ok = (d) => ({ status: 200, data: d });
  const err = (e, status = 400) => ({ status, data: { error: e } });
  if (!(await limit(db, `vs:${ipk}`, 600, 3600))) return err('slow down', 429);
  const e = await claim(db, b); if (e) return err(e);
  const me = b.fid;

  switch (b.op) {
    case 'hello': { // everything the versus page needs in one call
      const unread = (await db.prepare('SELECT COUNT(*) AS n FROM vs_inbox WHERE to_fid = ? AND read = 0').bind(me).first()).n;
      const groups = (await db.prepare('SELECT g.id, g.code, g.name, (SELECT COUNT(*) FROM group_members x WHERE x.gid = g.id) AS n FROM groups g JOIN group_members m ON m.gid = g.id WHERE m.fid = ? ORDER BY m.joined').bind(me).all()).results || [];
      return ok({ unread, groups, league: await leagueFor(db, me) });
    }
    case 'friend': { // both sides, so either can send to the other
      const to = String(b.to || '');
      if (!FID_RE.test(to) || to === me) return err('bad friend id');
      if (!(await db.prepare('SELECT 1 AS x FROM vs_players WHERE fid = ?').bind(to).first())) return ok({ online: false });
      await db.batch([db.prepare('INSERT OR IGNORE INTO vs_friends (a, b, t) VALUES (?, ?, ?)').bind(me, to, Date.now()), db.prepare('INSERT OR IGNORE INTO vs_friends (a, b, t) VALUES (?, ?, ?)').bind(to, me, Date.now())]);
      return ok({ online: true });
    }
    case 'unfriend': {
      const to = String(b.to || '');
      await db.batch([db.prepare('DELETE FROM vs_friends WHERE a = ? AND b = ?').bind(me, to), db.prepare('DELETE FROM vs_friends WHERE a = ? AND b = ?').bind(to, me)]);
      return ok({ ok: true });
    }
    case 'send': {
      const to = String(b.to || ''), kind = String(b.kind || '');
      if (!FID_RE.test(to) || to === me || !KINDS.includes(kind)) return err('bad message');
      const bodyTxt = JSON.stringify(b.body ?? {});
      if (bodyTxt.length > 4000) return err('too big');
      if (!(await areConnected(db, me, to))) return err('you can only send to friends and group mates', 403);
      if (!(await limit(db, `vss:${me}`, 80, 3600))) return err('slow down', 429);
      await db.prepare('INSERT INTO vs_inbox (to_fid, from_fid, kind, body, created, read) VALUES (?, ?, ?, ?, ?, 0)').bind(to, me, kind, bodyTxt, Date.now()).run();
      await db.prepare('DELETE FROM vs_inbox WHERE to_fid = ? AND id NOT IN (SELECT id FROM vs_inbox WHERE to_fid = ? ORDER BY id DESC LIMIT ?)').bind(to, to, INBOX_KEEP).run();
      return ok({ ok: true });
    }
    case 'inbox': {
      const rows = (await db.prepare('SELECT i.id, i.from_fid, i.kind, i.body, i.created, i.read, p.nick, p.avatar FROM vs_inbox i LEFT JOIN vs_players p ON p.fid = i.from_fid WHERE i.to_fid = ? ORDER BY i.id DESC LIMIT ?').bind(me, INBOX_KEEP).all()).results || [];
      return ok({ items: rows.map((r) => { let body = {}; try { body = JSON.parse(r.body); } catch (x) { /* keep empty */ } return { ...r, body }; }) });
    }
    case 'read': {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map((x) => Math.floor(+x)).filter((x) => x > 0).slice(0, 100);
      if (b.all) await db.prepare('UPDATE vs_inbox SET read = 1 WHERE to_fid = ?').bind(me).run();
      else for (const id of ids) await db.prepare('UPDATE vs_inbox SET read = 1 WHERE id = ? AND to_fid = ?').bind(id, me).run();
      return ok({ ok: true });
    }
    case 'league': return ok(await leagueFor(db, me));
    case 'group-create': {
      const name = cleanText(b.name, 24);
      if (name.length < 3) return err('give the group a name (3+ letters)');
      if (!isClean(name)) return err('pick a different name');
      const n = (await db.prepare('SELECT COUNT(*) AS n FROM group_members WHERE fid = ?').bind(me).first()).n;
      if (n >= GROUPS_PER_PLAYER) return err(`you are in ${GROUPS_PER_PLAYER} groups already`);
      if (!(await limit(db, `vsg:${ipk}`, 8, 86400))) return err('that is plenty of new groups for today', 429);
      let c = code(6);
      for (let i = 0; i < 5 && (await db.prepare('SELECT 1 AS x FROM groups WHERE code = ?').bind(c).first()); i++) c = code(6);
      const g = await db.prepare('INSERT INTO groups (code, name, owner, created) VALUES (?, ?, ?, ?) RETURNING id, code, name, owner').bind(c, name, me, Date.now()).first();
      await db.prepare('INSERT INTO group_members (gid, fid, role, joined) VALUES (?, ?, ?, ?)').bind(g.id, me, 'owner', Date.now()).run();
      return ok(await groupView(db, g, me));
    }
    case 'group-join': {
      const c = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!(await limit(db, `vsj:${ipk}`, 30, 3600))) return err('slow down', 429);
      const g = await db.prepare('SELECT id, code, name, owner FROM groups WHERE code = ?').bind(c).first();
      if (!g) return err('no group with that code', 404);
      const n = (await db.prepare('SELECT COUNT(*) AS n FROM group_members WHERE gid = ?').bind(g.id).first()).n;
      const already = await db.prepare('SELECT 1 AS x FROM group_members WHERE gid = ? AND fid = ?').bind(g.id, me).first();
      if (!already) {
        if (n >= GROUP_CAP) return err('that group is full');
        const mine = (await db.prepare('SELECT COUNT(*) AS n FROM group_members WHERE fid = ?').bind(me).first()).n;
        if (mine >= GROUPS_PER_PLAYER) return err(`you are in ${GROUPS_PER_PLAYER} groups already`);
        await db.prepare('INSERT INTO group_members (gid, fid, role, joined) VALUES (?, ?, ?, ?)').bind(g.id, me, 'member', Date.now()).run();
      }
      return ok(await groupView(db, g, me));
    }
    case 'group': {
      const g = await db.prepare('SELECT g.id, g.code, g.name, g.owner FROM groups g JOIN group_members m ON m.gid = g.id WHERE g.code = ? AND m.fid = ?').bind(String(b.code || '').toUpperCase(), me).first();
      return g ? ok(await groupView(db, g, me)) : err('not in that group', 404);
    }
    case 'group-leave':
    case 'group-kick': {
      const g = await db.prepare('SELECT id, owner FROM groups WHERE code = ?').bind(String(b.code || '').toUpperCase()).first();
      if (!g) return err('no such group', 404);
      const who = b.op === 'group-kick' ? String(b.who || '') : me;
      if (b.op === 'group-kick' && (g.owner !== me || who === me)) return err('only the owner can remove people', 403);
      await db.prepare('DELETE FROM group_members WHERE gid = ? AND fid = ?').bind(g.id, who).run();
      if (who === g.owner) { // hand the group to the longest-standing member, or close it when empty
        const next = await db.prepare('SELECT fid FROM group_members WHERE gid = ? ORDER BY joined LIMIT 1').bind(g.id).first();
        if (next) await db.batch([db.prepare('UPDATE groups SET owner = ? WHERE id = ?').bind(next.fid, g.id), db.prepare("UPDATE group_members SET role = 'owner' WHERE gid = ? AND fid = ?").bind(g.id, next.fid)]);
        else await db.prepare('DELETE FROM groups WHERE id = ?').bind(g.id).run();
      }
      return ok({ ok: true });
    }
    default: return err('unknown op');
  }
}

/** POST /api/sync  { op: 'save', player, blob } -> { code }   |   { op: 'load', code } -> { blob } */
export async function sync(db, b, ipk, limit) {
  const ok = (d) => ({ status: 200, data: d });
  const err = (e, status = 400) => ({ status, data: { error: e } });
  if (b.op === 'save') {
    if (!PLAYER_RE.test(b.player || '')) return err('bad player');
    const blob = String(b.blob || '');
    if (blob.length < 10 || blob.length > 250000 || !/^[A-Za-z0-9_-]+$/.test(blob)) return err('bad data');
    if (!(await limit(db, `sys:${ipk}`, 20, 3600))) return err('slow down', 429);
    await db.prepare('DELETE FROM sync WHERE player = ? OR created < ?').bind(b.player, Date.now() - 30 * DAY).run();
    const c = code(8);
    await db.prepare('INSERT INTO sync (code, player, blob, created) VALUES (?, ?, ?, ?)').bind(c, b.player, blob, Date.now()).run();
    return ok({ code: c, days: 30 });
  }
  if (b.op === 'load') {
    if (!(await limit(db, `syl:${ipk}`, 15, 3600))) return err('too many tries: wait an hour', 429);
    const c = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const r = await db.prepare('SELECT blob FROM sync WHERE code = ? AND created >= ?').bind(c, Date.now() - 30 * DAY).first();
    return r ? ok({ blob: r.blob }) : err('no profile with that code (codes last 30 days)', 404);
  }
  return err('unknown op');
}
