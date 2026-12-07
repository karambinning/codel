import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { handle } from '../api/handler.js';
import { openDb } from '../api/sqlite-d1.js';
import { ADVENT, getPuzzle, standardFor, TIERS } from '../public/js/puzzles.js';
import { renderRef, score } from '../public/js/engine.js';

const env = { DB: openDb(':memory:', join(import.meta.dirname, '..', 'schema.sql')), IP_SALT: 't', ADMIN_KEY: 'x'.repeat(20) };
const call = async (method, path, body, headers = {}) => {
  const r = await handle(new Request('http://t' + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, json: await r.json() };
};
const P = (c) => c.repeat(32);

test('every advent and daily target is drawable and scores 100 against itself', () => {
  for (const p of ADVENT) {
    const pz = getPuzzle(`advent-2026-${String(p.n).padStart(2, '0')}`);
    const t = renderRef(pz);
    assert.equal(t.length, pz.h);
    assert.ok(t.join('').trim().length > 5, `door ${p.n} has ink`);
    assert.equal(score(t, t), 100);
  }
  for (let d = 0; d < 60; d++) for (let t = 0; t < TIERS.length; t++) {
    const date = new Date(Date.UTC(2026, 11, 26 + d)).toISOString().slice(0, 10);
    const pz = getPuzzle(`daily-${date}-${t + 1}`);
    assert.ok(pz, date);
    assert.equal(pz.tier, TIERS[t]);
    assert.ok(renderRef(pz).join('').trim().length > 5);
  }
});

test('scoring: empty is 0, half credit for wrong char', () => {
  const t = ['#  ', ' # '];
  assert.equal(score(t, ['   ', '   ']), 0);
  assert.equal(score(t, ['*  ', ' * ']), 50);
  assert.equal(score(t, ['#  ', ' # ']), 100);
  assert.equal(score(t, ['###', '###']), 33);
});

test('results are re-scored on the server and only first result counts', async () => {
  const pz = getPuzzle('advent-2026-03');
  const target = renderRef(pz);
  const empty = Array(pz.h).fill(' '.repeat(pz.w));
  let r = await call('POST', '/api/result', { puzzle: pz.id, player: P('a'), output: target, runs: 2, code: 'x', nick: 'elf' });
  assert.equal(r.status, 200);
  assert.equal(r.json.pct, 100);
  r = await call('POST', '/api/result', { puzzle: pz.id, player: P('b'), output: empty, runs: 6 });
  assert.equal(r.json.pct, 0);
  assert.equal(r.json.stats.players, 2);
  assert.equal(r.json.stats.top[0].nick, 'elf');
  r = await call('POST', '/api/result', { puzzle: pz.id, player: P('a'), output: empty, runs: 6 });
  assert.equal(r.json.stats.you.pct, 100, 'second submit ignored');
});

test('rejects future doors, bad grids and unknown puzzles', async () => {
  assert.equal((await call('POST', '/api/result', { puzzle: 'advent-2026-25', player: P('c'), output: [], runs: 1 })).status, 403);
  assert.equal((await call('POST', '/api/result', { puzzle: 'nope', player: P('c'), output: [], runs: 1 })).status, 400);
  assert.equal((await call('POST', '/api/result', { puzzle: 'advent-2026-03', player: 'bad', output: [], runs: 1 })).status, 400);
});

test('gallery: post, list, like once, moderation, report auto-hide', async () => {
  const out = Array(4).fill('#'.repeat(8));
  let r = await call('POST', '/api/gallery', { player: P('d'), w: 8, h: 4, output: out, code: 'fill()', title: 'Block', nick: 'me' });
  assert.equal(r.status, 200);
  const id = r.json.id;
  r = await call('POST', '/api/gallery', { player: P('d'), w: 8, h: 4, output: out, code: '', title: 'f u c k', nick: '' });
  assert.equal(r.status, 400, 'profanity blocked');
  r = await call('GET', '/api/gallery');
  assert.equal(r.json.items[0].title, 'Block');
  await call('POST', `/api/gallery/${id}/like`, { player: P('e') });
  r = await call('POST', `/api/gallery/${id}/like`, { player: P('e') });
  assert.equal(r.json.likes, 1);
  // three reports from ONE network do not hide a piece (fresh player ids are free to mint)...
  for (const p of 'abc') await call('POST', `/api/gallery/${id}/report`, { player: P(p), reason: 'test' });
  assert.equal((await call('GET', '/api/gallery')).json.items.length, 1, 'one network cannot hide a piece');
  // ...three distinct networks do
  for (const p of 'f12') await call('POST', `/api/gallery/${id}/report`, { player: P(p), reason: 'test' }, { 'cf-connecting-ip': `10.0.0.${p.charCodeAt(0)}` });
  r = await call('GET', '/api/gallery');
  assert.equal(r.json.items.length, 0, 'hidden after 3 reports');
  assert.equal((await call('GET', '/api/admin/reports')).status, 401);
  r = await call('GET', '/api/admin/reports', null, { 'x-admin-key': env.ADMIN_KEY });
  assert.equal(r.json.items[0].id, id);
});

test('golf count ignores comments and whitespace but not strings', async () => {
  const { countChars } = await import('../public/js/engine.js');
  assert.equal(countChars("// hi\nreturn '//x' /* c */ + 1"), "return'//x'+1".length);
});

test('streaks: same-day plays build a streak, old puzzles do not, leaders + weekly challenge', async () => {
  const realNow = Date.now;
  Date.now = () => Date.parse('2026-12-20T12:00:00Z');
  try {
    const play = async (id, player, nick, perfect = true) => {
      const pz = getPuzzle(id);
      const out = perfect ? renderRef(pz) : Array(pz.h).fill(' '.repeat(pz.w));
      return (await call('POST', '/api/result', { puzzle: id, player, output: out, runs: 1, code: pz.src, nick }, { 'cf-connecting-ip': `9.9.9.${nick.length}` })).json;
    };
    let r = await play('daily-2026-12-19-1', P('d'), 'streaky');
    assert.deepEqual(r.streak, { streak: 1, best: 1 });
    r = await play('daily-2026-12-20-1', P('d'), 'streaky');
    assert.deepEqual(r.streak, { streak: 2, best: 2 });
    r = await play('daily-2026-12-20-3', P('d'), 'streaky', false);
    assert.equal(r.streak.streak, 2, 'second puzzle on the same day does not double count');
    r = await play('daily-2026-12-05-1', P('d'), 'streaky');
    assert.equal(r.streak.streak, 2, 'replaying an old puzzle does not build a streak');
    await play('daily-2026-12-20-1', P('e'), 'newbie');
    const L = (await call('GET', `/api/leaders?player=${P('d')}`)).json;
    assert.equal(L.streaks[0].nick, 'streaky');
    assert.equal(L.streaks[0].streak, 2);
    assert.equal(L.you.rank, 1);
    assert.equal(L.you.perfect, 3);
    // weekly challenge entry shows in the week tab
    const out = Array(10).fill('#'.repeat(20));
    const a = await call('POST', '/api/gallery', { player: P('d'), nick: 'streaky', title: 'snow', w: 20, h: 10, output: out, code: '', challenge: true }, { 'cf-connecting-ip': '7.7.7.7' });
    assert.equal(a.status, 200);
    const wk = (await call('GET', '/api/gallery?sort=week')).json;
    assert.ok(wk.items.some((x) => x.id === a.json.id));
    const ch = (await call('GET', '/api/challenge')).json;
    assert.equal(ch.week, '2026-W51');
    assert.equal(ch.theme, 'the big night');
  } finally { Date.now = realNow; }
});

test('mega results carry every frame and are scored over all of them', async () => {
  const { renderFrames, FRAMES } = await import('../public/js/engine.js');
  const pz = getPuzzle('daily-2026-12-05-4'), F = renderFrames(pz);
  assert.equal(F.length, FRAMES);
  let r = await call('POST', '/api/result', { puzzle: pz.id, player: P('d'), output: F[0], runs: 1 });
  assert.equal(r.status, 400, 'one frame is not enough for an animated puzzle');
  r = await call('POST', '/api/result', { puzzle: pz.id, player: P('d'), output: F, runs: 1, code: 'x' });
  assert.equal(r.status, 200);
  assert.equal(r.json.pct, 100);
  r = await call('POST', '/api/result', { puzzle: pz.id, player: P('e'), output: F.map(() => F[0]), runs: 3 });
  assert.ok(r.json.pct < 100, 'a still frame repeated does not match the animation');
});
