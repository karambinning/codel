import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { handle } from '../api/handler.js';
import { openDb } from '../api/sqlite-d1.js';
import { getPuzzle } from '../public/js/puzzles.js';
import { renderRef } from '../public/js/engine.js';

const env = { DB: openDb(':memory:', join(import.meta.dirname, '..', 'schema.sql')), IP_SALT: 't' };
const req = async (method, path, body, h = {}) => {
  const r = await handle(new Request('http://t' + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '2.2.2.2', ...h }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, json: await r.json() };
};
const post = (p, b, h) => req('POST', p, b, h);
const get = (p, h) => req('GET', p, null, h);
const who = (c, nick) => ({ player: c.repeat(32), fid: (c + 'k').repeat(5), nick });
const A = who('a', 'alice'), B = who('b', 'bob'), C = who('c', 'cara');
const today = new Date(Date.now()).toISOString().slice(0, 10);

test('leaderboards: global, friends and national', async () => {
  const pz = getPuzzle(`daily-${today}-1`), out = renderRef(pz);
  const empty = Array(pz.h).fill(' '.repeat(pz.w));
  await post('/api/result', { puzzle: pz.id, player: A.player, output: out, runs: 1, nick: 'alice' }, { 'cf-ipcountry': 'GB', 'cf-connecting-ip': '3.3.3.1' });
  await post('/api/result', { puzzle: pz.id, player: B.player, output: out, runs: 2, nick: 'bob' }, { 'cf-ipcountry': 'US', 'cf-connecting-ip': '3.3.3.2' });
  await post('/api/result', { puzzle: pz.id, player: C.player, output: empty.map((r, i) => (i < 3 ? out[i] : r)), runs: 3, nick: 'cara' }, { 'cf-ipcountry': 'GB', 'cf-connecting-ip': '3.3.3.3' });
  let r = await get(`/api/board?scope=global&metric=week&player=${A.player}`);
  assert.deepEqual(r.json.rows.map((x) => x.nick).slice(0, 2).sort(), ['alice', 'bob']);
  assert.equal(r.json.you.rank <= 2, true);
  r = await get(`/api/board?scope=country&metric=week&player=${A.player}`);
  assert.equal(r.json.cc, 'GB');
  assert.deepEqual(r.json.rows.map((x) => x.nick), ['alice', 'cara'], 'only players from the same country');
  // friends: by public friend id (needs the friend to have said hello on versus)
  for (const p of [A, B]) await post('/api/vs', { ...p, op: 'hello' });
  r = await get(`/api/board?scope=friends&metric=week&player=${A.player}&fids=${B.fid},bad'id`);
  assert.deepEqual(r.json.rows.map((x) => x.nick).sort(), ['alice', 'bob']);
  r = await get(`/api/board?scope=global&metric=streak&player=${C.player}`);
  assert.equal(r.json.rows.length, 3);
  assert.equal((await get('/api/board?scope=global&metric=perfect')).json.rows.length, 2);
});

test('gallery: comments, delete by author or artist, reports hide, shares count once per player', async () => {
  const out = Array(4).fill('#'.repeat(8));
  const art = (await post('/api/gallery', { player: A.player, w: 8, h: 4, output: out, code: '', title: 'Block', nick: 'alice' })).json.id;
  await post('/api/vs', { ...A, op: 'hello' });
  assert.equal((await post(`/api/gallery/${art}/comment`, { player: B.player, nick: 'bob', text: 'love this!' })).status, 200);
  assert.equal((await post(`/api/gallery/${art}/comment`, { player: B.player, nick: 'bob', text: 'f u c k' })).status, 400, 'profanity blocked');
  const c2 = (await post(`/api/gallery/${art}/comment`, { player: C.player, nick: 'cara', text: 'nice' })).json.id;
  let r = await get(`/api/gallery/${art}/comments?player=${A.player}`);
  assert.equal(r.json.items.length, 2);
  assert.ok(r.json.items.every((c) => c.canDelete), 'the artist can tidy their comments');
  assert.equal(r.json.items[0].player, undefined, 'private ids never leave the server');
  // the artist hears about it in their inbox
  r = await post('/api/vs', { ...A, op: 'inbox' });
  assert.ok(r.json.items.some((i) => i.kind === 'comment' && i.body.text === 'love this!'));
  assert.equal((await post(`/api/comment/${c2}/delete`, { player: B.player })).status, 403, 'not yours');
  assert.equal((await post(`/api/comment/${c2}/delete`, { player: C.player })).status, 200);
  const c3 = (await post(`/api/gallery/${art}/comment`, { player: C.player, nick: 'cara', text: 'meh' })).json.id;
  for (const ip of ['5.5.5.1', '5.5.5.2', '5.5.5.3']) await post(`/api/comment/${c3}/report`, { player: B.player }, { 'cf-connecting-ip': ip });
  assert.equal((await get(`/api/gallery/${art}/comments`)).json.items.length, 1, 'hidden after 3 networks report it');
  await post(`/api/gallery/${art}/share`, { player: B.player });
  await post(`/api/gallery/${art}/share`, { player: B.player });
  assert.equal((await post(`/api/gallery/${art}/share`, { player: C.player })).json.shares, 2);
  const item = (await get(`/api/gallery/${art}`)).json;
  assert.equal(item.ncom, 1);
  assert.equal(item.shares, 2);
  assert.equal((await get('/api/gallery')).json.items.find((i) => i.id === art).ncom, 1);
});

test('accounts: claim a name + secret, log in elsewhere, push the profile, wrong secrets are throttled', async () => {
  const D = who('d', 'dan');
  assert.equal((await post('/api/account', { op: 'claim', ...D, name: 'x', secret: 'snowy-pixel-42' })).status, 400, 'name too short');
  assert.equal((await post('/api/account', { op: 'claim', ...D, name: 'DanTheMan', secret: 'short' })).status, 400, 'secret too short');
  assert.equal((await post('/api/account', { op: 'claim', ...D, name: 'DanTheMan', secret: 'snowy-pixel-42', blob: 'v1' })).status, 200);
  assert.equal((await post('/api/account', { op: 'claim', ...B, name: 'danthemAN', secret: 'snowy-pixel-42' })).status, 409, 'names are unique, any case');
  assert.equal((await post('/api/account', { op: 'push', player: D.player, blob: 'v2' })).status, 200);
  assert.equal((await post('/api/account', { op: 'push', player: B.player, blob: 'x' })).status, 401);
  let r = await post('/api/account', { op: 'login', name: 'danTHEman', secret: 'snowy-pixel-42' });
  assert.equal(r.status, 200);
  assert.equal(r.json.player, D.player);
  assert.equal(r.json.fid, D.fid);
  assert.equal(r.json.blob, 'v2');
  assert.equal((await post('/api/account', { op: 'login', name: 'nobody', secret: 'snowy-pixel-42' })).status, 401);
  for (let i = 0; i < 7; i++) await post('/api/account', { op: 'login', name: 'DanTheMan', secret: 'wrong-guess-' + i }, { 'cf-connecting-ip': `6.6.6.${i}` });
  assert.equal((await post('/api/account', { op: 'login', name: 'DanTheMan', secret: 'snowy-pixel-42' }, { 'cf-connecting-ip': '6.6.7.1' })).status, 429, '8 tries an hour per name, from anywhere');
  assert.equal((await post('/api/account', { op: 'secret', player: D.player, old: 'nope', secret: 'new-secret-99' })).status, 401);
  assert.equal((await post('/api/account', { op: 'secret', player: D.player, old: 'snowy-pixel-42', secret: 'new-secret-99' })).status, 200);
  assert.equal((await post('/api/account', { op: 'me', player: D.player })).json.name, 'DanTheMan');
});
