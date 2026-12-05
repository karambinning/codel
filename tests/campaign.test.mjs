// Every campaign level must be solvable with the player API, fit the screen, and (from level 11) be impossible to
// hard-code: the character budget is smaller than the picture, so the player has to write the algorithm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { runPlayer } from './run-player.mjs';
import { countChars } from '../public/js/engine.js';

const CH = [];
for (let i = 1; i <= 10; i++) {
  const f = new URL(`../public/js/campaign/ch${String(i).padStart(2, '0')}.js`, import.meta.url);
  if (existsSync(f)) CH.push([i, (await import(f)).default]);
}

for (const [i, ch] of CH) {
  test(`chapter ${i}: ${ch.name}`, () => {
    assert.equal(ch.n, i, 'chapter number');
    assert.ok(ch.name && ch.about, 'chapter name and about');
    assert.equal(ch.levels.length, 10, '10 levels per chapter');
    const seen = new Set();
    ch.levels.forEach((L, j) => {
      const n = (i - 1) * 10 + j + 1, tag = `level ${n} (${L.title})`;
      for (const k of ['title', 'brief', 'hint', 'solution']) assert.ok(typeof L[k] === 'string' && L[k].trim(), `${tag}: ${k}`);
      assert.ok(Number.isInteger(L.w) && L.w >= 4 && L.w <= 56, `${tag}: w 4..56`);
      assert.ok(Number.isInteger(L.h) && L.h >= 3 && L.h <= 22, `${tag}: h 3..22`);
      assert.ok(!/\brandom\s*\(/.test(L.solution), `${tag}: no random()`);
      if (L.given) assert.ok(L.solution.includes(L.given.trim()), `${tag}: solution must contain the given code`);
      const t0 = performance.now();
      const rows = runPlayer(L.solution, L.w, L.h);
      assert.ok(performance.now() - t0 < 300, `${tag}: solution must run in < 300ms`);
      const ink = rows.join('').replace(/ /g, '').length;
      assert.ok(ink >= 4, `${tag}: target is (almost) empty`);
      assert.ok(rows.every((r) => /^[\x20-\x7e]*$/.test(r)), `${tag}: printable ascii`);
      const key = rows.join('\n');
      assert.ok(!seen.has(key), `${tag}: same picture as another level`); seen.add(key);
      const used = countChars(L.solution);
      if (L.budget != null) {
        assert.ok(used <= L.budget, `${tag}: solution ${used} chars is over its budget ${L.budget}`);
        assert.ok(L.budget <= 5000, `${tag}: budget max 5000`);
      }
      if (n > 10) {
        assert.ok(L.budget != null, `${tag}: levels after 10 need a budget`);
        assert.ok(L.budget < ink, `${tag}: budget ${L.budget} must be below the inked cells (${ink}) so it cannot be hard-coded`);
      }
    });
  });
}

test('chapters are numbered 1..n with no gaps', () => {
  CH.forEach(([i], k) => assert.equal(i, k + 1));
});
