import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeScore, countChars } from '../public/js/engine.js';
import { getPuzzle } from '../public/js/puzzles.js';

test('code accuracy: short code and few runs score high, scaled by the picture', () => {
  assert.equal(codeScore({ chars: 50, par: 60, runs: 1, visual: 100 }), 100, 'under par, first run, perfect picture');
  assert.equal(codeScore({ chars: 120, par: 60, runs: 1, visual: 100 }), 63, 'twice par: half the length points');
  assert.equal(codeScore({ chars: 60, par: 60, runs: 6, visual: 100 }), 81, 'six runs cost 15 points each, from the 25');
  assert.equal(codeScore({ chars: 10, par: 60, runs: 1, visual: 0 }), 0, 'tiny code that draws nothing scores 0');
  assert.equal(codeScore({ chars: 60, par: 60, runs: 1, visual: 50 }), 50);
  assert.equal(codeScore({ chars: 0, par: 60, runs: 1, visual: 100 }), 0);
  assert.equal(codeScore({ chars: 80, par: 0, runs: 1, visual: 100 }), 100, 'no par known: only runs count');
});

test('every puzzle kind has a par to beat', () => {
  for (const id of ['advent-2026-07', 'learn-1', 'daily-2026-12-07-1', 'daily-2026-12-07-4', 's1-001']) {
    const p = getPuzzle(id);
    assert.ok(p, id);
    assert.ok(countChars(p.src) > 0, `${id} has a reference solution`);
  }
});
