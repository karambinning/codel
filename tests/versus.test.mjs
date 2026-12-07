import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { handle } from '../api/handler.js';
import { openDb } from '../api/sqlite-d1.js';
import { getPuzzle } from '../public/js/puzzles.js';
import { renderRef } from '../public/js/engine.js';
import { zones, weekOf } from '../api/versus.js';

const env = { DB: openDb(':memory:', join(import.meta.dirname, '..', 'schema.sql')), IP_SALT: 't' };
const call = async (path, body, ip = '1.1.1.1') => {
  const r = await handle(new Request('http://t' + path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify(body) }), env);
  return { status: r.status, json: await r.json() };
};
const who = (c, nick) => ({ player: c.repeat(32), fid: (c + 'a').repeat(5).slice(0, 10).replace(/[01lo]/g, 'z'), nick, a: '(o_o)' });
const A = who('a', 'alice'), B = who('b', 'bob'), C = who('c', 'cara');
const vs = (me, op, extra = {}, ip) => call('/api/vs', { ...me, op, ...extra }, ip);

test('versus: claim, friends, inbox, read', async () => {
  for (const p of [A, B, C]) assert.equal((await vs(p, 'hello')).status, 200);
  // someone else cannot use alice's friend id
  assert.equal((await vs({ ...A, player: 'f'.repeat(32) }, 'hello')).status, 400);
  // strangers cannot message each other
  assert.equal((await vs(A, 'send', { to: B.fid, kind: 'nudge', body: {} })).status, 403);
  assert.equal((await vs(A, 'friend', { to: B.fid })).json.online, true);
  assert.equal((await vs(A, 'send', { to: B.fid, kind: 'challenge', body: { puzzle: 'daily-2026-12-07-1', pct: 90, runs: 2 } })).status, 200);
  let r = await vs(B, 'inbox');
  assert.equal(r.json.items.length, 1);
  assert.equal(r.json.items[0].nick, 'alice');
  assert.equal(r.json.items[0].body.pct, 90);
  assert.equal((await vs(B, 'hello')).json.unread, 1);
  await vs(B, 'read', { all: true });
  assert.equal((await vs(B, 'hello')).json.unread, 0);
  assert.equal((await vs(A, 'send', { to: B.fid, kind: 'evil', body: {} })).status, 400);
});

test('versus: groups create, join by code, tables, kick, leave and hand over', async () => {
  assert.equal((await vs(A, 'group-create', { name: 'x' })).status, 400);
  let r = await vs(A, 'group-create', { name: 'Desk Crew' });
  assert.equal(r.status, 200);
  const code = r.json.code;
  assert.match(code, /^[A-Z2-9]{6}$/);
  r = await vs(C, 'group-join', { code: code.toLowerCase() });
  assert.equal(r.json.week.length, 2);
  // group mates can message each other without being friends
  assert.equal((await vs(C, 'send', { to: A.fid, kind: 'nudge', body: {} })).status, 200);
  // points come from real results
  const id = 'daily-2026-12-07-1', pz = getPuzzle(id);
  await call('/api/result', { puzzle: id, player: C.player, output: renderRef(pz), runs: 1, code: pz.src, nick: 'cara' });
  r = await vs(A, 'group', { code });
  assert.equal(r.json.week[0].fid, C.fid, 'cara leads the week');
  assert.equal(r.json.week[0].pts, 100);
  assert.equal((await vs(C, 'group-kick', { code, who: A.fid })).status, 403, 'members cannot kick');
  assert.equal((await vs(A, 'group-leave', { code })).status, 200);
  r = await vs(C, 'group', { code });
  assert.equal(r.json.owner, C.fid, 'ownership passes on');
  assert.equal((await vs(A, 'group-join', { code: 'ZZZZZZ' })).status, 404);
});

test('versus: league joins a cohort in tier 0 with points from this week', async () => {
  const r = await vs(B, 'league');
  assert.equal(r.status, 200);
  assert.equal(r.json.tierName, 'BIT');
  assert.equal(r.json.week, weekOf().key);
  assert.ok(r.json.table.some((x) => x.fid === B.fid));
  assert.deepEqual(zones(30, 0), { up: 5, down: 0 });
  assert.deepEqual(zones(30, 5), { up: 0, down: 5 });
  assert.deepEqual(zones(4, 2), { up: 1, down: 0 });
});

test('sync: save a profile and load it with the code', async () => {
  let r = await call('/api/sync', { op: 'save', player: A.player, blob: 'abc_DEF-123xyz' });
  assert.match(r.json.code, /^[A-Z2-9]{8}$/);
  const c = r.json.code;
  r = await call('/api/sync', { op: 'load', code: c.toLowerCase() });
  assert.equal(r.json.blob, 'abc_DEF-123xyz');
  assert.equal((await call('/api/sync', { op: 'save', player: A.player, blob: '<script>' })).status, 400);
  assert.equal((await call('/api/sync', { op: 'load', code: 'NOPE2345' })).status, 404);
});
