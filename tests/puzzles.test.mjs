import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STANDARD, BUDGET, TIERS, getPuzzle, ADVENT, standardFor, todaysIds } from '../public/js/puzzles.js';
import { renderRef, score, countChars } from '../public/js/engine.js';

// Same globals the in-browser runner gives player code (public/js/runner.js).
const MATH = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan2', 'hypot', 'sign', 'pow', 'random', 'PI'];
function runLikePlayer(code, W, H, t = 0) {
  const grid = Array.from({ length: H }, () => Array(W).fill(' '));
  const noop = () => {};
  const names = ['W', 'H', 'put', 'get', 'text', 'fill', 'print', 'log', ...MATH, 'self', 'globalThis'];
  const vals = [W, H, noop, noop, noop, noop, noop, noop, ...MATH.map((m) => Math[m]), undefined, undefined];
  const draw = new Function(...names, `"use strict";\n${code}\n;return typeof draw === "function" ? draw : null;`)(...vals);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = draw(x, y, t); grid[y][x] = v == null ? ' ' : String(v)[0]; }
  return grid.map((r) => r.join(''));
}

test('every reference solution runs in the player runtime, scores 100 and fits its budget', () => {
  const ids = ADVENT.map((p) => `advent-2026-${String(p.n).padStart(2, '0')}`);
  // walk enough days to hit every puzzle in every tier
  for (let d = 0; d < 60; d++) for (let t = 1; t <= TIERS.length; t++) ids.push(`daily-${new Date(Date.UTC(2026, 11, 26 + d)).toISOString().slice(0, 10)}-${t}`);
  const seen = new Set();
  for (const id of ids) {
    const p = getPuzzle(id);
    const key = p.title + p.palette + (p.v || '');
    if (seen.has(key)) continue;
    seen.add(key);
    for (let f = 0; f < (p.frames || 1); f++) {
      const out = runLikePlayer(p.src, p.w, p.h, p.frames ? f / p.frames : 0);
      assert.equal(score(renderRef(p, f), out), 100, `${id} ${p.title} frame ${f}: reference does not reproduce the target`);
    }
    if (p.budget) assert.ok(countChars(p.src) <= p.budget, `${p.title}: ${countChars(p.src)} chars is over the ${p.budget} budget`);
  }
  for (const tier of ['medium', 'hard']) assert.equal(STANDARD[tier].length >= 12, true);
  assert.ok(STANDARD.mega.length >= 8);
  // every pool item was reached by the 60-day walk
  for (const tier of TIERS) for (const s of STANDARD[tier]) assert.ok([...seen].some((k) => k.startsWith(s.title)), `${tier} ${s.title} never came up`);
});

test('budgets stop pasting the answer: raw target text is bigger than the budget', () => {
  for (const tier of ['medium', 'hard', 'mega']) for (const s of STANDARD[tier]) {
    const budget = s.budget !== undefined ? s.budget : BUDGET[tier];
    if (budget == null) continue; // mega: only the global code limit
    const raw = s.h * (s.w + 3); // rows as quoted strings
    assert.ok(raw > budget, `${s.title} (${s.w}x${s.h}) is small enough to hardcode under ${budget}`);
  }
});

test('four daily tiers: ids, per-item budgets and sizes', () => {
  assert.deepEqual(TIERS, ['easy', 'medium', 'hard', 'mega']);
  const ids = todaysIds('2027-01-04');
  assert.deepEqual(ids, [1, 2, 3, 4].map((t) => `daily-2027-01-04-${t}`));
  assert.equal(getPuzzle('daily-2027-01-04-5'), null);
  for (const [i, id] of ids.entries()) assert.equal(getPuzzle(id).tier, TIERS[i]);
  assert.equal(getPuzzle(ids[3]).budget, null, 'mega has no budget');
  assert.equal(todaysIds('2026-12-07').length, 1, 'advent days still show one door');
  // medium = the slope set (400) + the 48x22 art set, which keeps its 1000-char budget
  const med = STANDARD.medium;
  assert.ok(med.some((s) => s.budget === undefined) && med.some((s) => s.budget === 1000));
  for (let d = 0; d < 30; d++) {
    const p = getPuzzle(`daily-${new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)}-2`);
    assert.equal(p.budget, p.w == 48 ? 1000 : 400, `${p.title} budget`);
  }
  for (const s of STANDARD.hard) assert.ok(s.w >= 60 && s.h >= 24, `${s.title} is a big canvas`);
  for (const s of STANDARD.mega) assert.ok(s.w >= 80 && s.h >= 32, `${s.title} is a huge canvas`);
});

test('hard and mega targets render fast', () => {
  for (const t of [3, 4]) for (let d = 0; d < 24; d++) {
    const p = getPuzzle(`daily-${new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)}-${t}`);
    const t0 = performance.now();
    const rows = renderRef(p);
    const ms = performance.now() - t0;
    assert.ok(ms < 250, `${p.title} took ${ms.toFixed(0)}ms`);
    assert.ok(rows.join('').replace(/ /g, '').length > 300, `${p.title} has plenty of ink`);
  }
});

test('medium, hard and mega pictures change each time they come round (no repeat within 5 weeks)', () => {
  for (const t of [2, 3, 4]) {
    const seen = new Map();
    for (let d = 0; d < 120; d++) {
      const p = getPuzzle(`daily-${new Date(Date.UTC(2026, 11, 26 + d)).toISOString().slice(0, 10)}-${t}`);
      const k = renderRef(p).join('\n');
      assert.ok(!seen.has(k) || d - seen.get(k) >= 36, `tier ${t}: day ${d} repeats day ${seen.get(k)} exactly (${p.title})`);
      seen.set(k, d);
    }
  }
});

test('advent: 25 doors that grow steadily from door 1 to door 25', () => {
  assert.equal(ADVENT.length, 25);
  const area = (p) => p.w * p.h;
  const avg = (a, b) => ADVENT.slice(a - 1, b).reduce((s, p) => s + area(p), 0) / (b - a + 1);
  assert.ok(avg(1, 7) < avg(8, 15) && avg(8, 15) < avg(16, 22) && avg(16, 22) < avg(23, 25), 'each week is bigger than the last');
  assert.equal(Math.max(...ADVENT.map(area)), area(ADVENT[24]), 'door 25 is the biggest picture');
  for (const p of ADVENT) {
    const pz = getPuzzle(`advent-2026-${String(p.n).padStart(2, '0')}`);
    const ink = renderRef(pz).join('').replace(/ /g, '').length;
    assert.ok(ink >= 60 && ink < pz.w * pz.h * 0.85, `door ${p.n} ${p.title}: ${ink} inked cells`);
    assert.ok(p.icon.length <= 5, `door ${p.n} icon fits the mini door`);
    assert.ok(p.hint && p.hint.length < 200, `door ${p.n} has a short hint`);
    assert.equal(pz.budget, null, 'advent doors have no char budget');
  }
  assert.equal(getPuzzle('advent-2026-07').title, 'Snowflake');
});
