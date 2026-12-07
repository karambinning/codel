// Never-crash checks: every date has a full set of dailies; bad ids return null instead of throwing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { todaysIds, getPuzzle, ADVENT, doorOpenDate, LAUNCH, TIERS } from '../public/js/puzzles.js';
import { renderRef } from '../public/js/engine.js';

const days = (from, n) => Array.from({ length: n }, (_, i) => { const d = new Date(`${from}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });

test('every date from launch through 2028 has dailies that load and render', () => {
  const seen = new Set();
  for (const day of days(LAUNCH, 800)) {
    // home screen ids plus every daily tier (dailies stay playable during advent too)
    const ids = [...todaysIds(day), ...TIERS.map((_, t) => `daily-${day}-${t + 1}`)];
    assert.ok(todaysIds(day).length >= 1, `${day}: nothing to play`);
    for (const id of ids) {
      const p = getPuzzle(typeof id === 'string' ? id : id.id);
      assert.ok(p && p.w > 0 && p.h > 0, `${day} ${JSON.stringify(id)} missing`);
      const key = p.id || JSON.stringify(id);
      if (!seen.has(key)) { seen.add(key); const rows = renderRef(p); assert.equal(rows.length, p.h, `${key} rows`); }
    }
  }
});

test('all 25 advent doors load, render and open on their December date', () => {
  for (const d of ADVENT) {
    const p = getPuzzle(`advent-2026-${String(d.n).padStart(2, '0')}`);
    assert.ok(p, `door ${d.n}`); assert.equal(renderRef(p).length, p.h);
    const want = `2026-12-${String(d.n).padStart(2, '0')}`; assert.equal(doorOpenDate(d.n), want < LAUNCH ? LAUNCH : want);
  }
});

test('bad or hostile ids never throw', () => {
  for (const id of [undefined, null, '', 'x', 'advent-2026-00', 'advent-2026-26', 'advent-1999-01', 'learn-0', 'learn-999', 's1-000', 's1-999',
    '__proto__', 'constructor', 'daily-easy-9999-99-99', '../../etc/passwd', 'a'.repeat(5000), '2026-13-45', '<script>']) {
    assert.doesNotThrow(() => getPuzzle(id), String(id).slice(0, 30));
  }
});
