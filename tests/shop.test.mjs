import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, item, shopFor, isStarter, owns, wallet, lastSeen, nextSeen, dropFor, FREE_BELOW } from '../public/js/meta.js';

const days = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10));

test('shop: 2 featured + 10 daily, rare or better, nothing two days running, drops on their day only', () => {
  let prev = null;
  for (const d of days('2026-12-01', 60)) {
    const s = shopFor(d);
    assert.equal(s.daily.length, 10);
    assert.equal(s.featured.rarity, 'legendary');
    assert.equal(s.featured2.rarity, 'epic');
    assert.equal(new Set(s.all.map((i) => i.id)).size, s.all.length, 'no duplicates');
    assert.ok(s.all.every((i) => i.price >= FREE_BELOW && !i.unlock), 'only rare things are sold');
    assert.equal(s.daily.filter((i) => i.sale).length, 1);
    if (prev) { const y = new Set([...prev.featured ? [prev.featured.id, prev.featured2.id] : [], ...prev.daily.map((i) => i.id)]); assert.equal(s.daily.filter((i) => y.has(i.id)).length, 0, `${d} repeats yesterday`); }
    assert.equal(s.drop?.id || null, dropFor(d)?.id || null);
    prev = s;
  }
  // every exclusive is sold on exactly one day
  for (const it of ITEMS.filter((i) => i.drop)) {
    assert.equal(days('2026-11-01', 120).filter((d) => shopFor(d).all.some((i) => i.id === it.id)).length, 1, it.name);
    assert.equal(nextSeen(it.id, it.drop), null, 'never returns');
  }
  const t = shopFor('2026-12-20').daily[0];
  const ls = lastSeen(t.id, '2026-12-20');
  assert.ok(ls === null || ls < '2026-12-19');
});

test('shop: common items are free for everyone and earlier purchases are refunded', () => {
  const smile = item('av-smile'), robot = item('av-robot');
  assert.ok(isStarter(robot) && isStarter(smile));
  const store = { owned: { 'av-robot': 40, 'av-shades': 100 }, scores: {} };
  assert.ok(owns(store, new Set(), 'av-cat'), 'never bought, still yours');
  const w = wallet(store, new Set());
  assert.equal(w.spent, 100, 'the robot (40) is refunded, the rare one is not');
  assert.ok(!isStarter(ITEMS.find((i) => i.drop)));
});
