import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADVENT, getPuzzle } from '../public/js/puzzles.js';
import { renderRef, score, countChars, MAX_CODE } from '../public/js/engine.js';
import { allMetrics } from '../scripts/advent-metrics.mjs';

// Doors 1-7 were open on 7 December 2026 when the ramp was audited: people have played them, so they stay as they are.
const OPENED = ['Frosted Window', 'Let It Snow', 'O Tannenbaum', 'Wrapped Up', 'Candy Cane', 'Little Candle', 'Snowflake'];

test('open doors keep their pictures (ids and titles stay put)', () => {
  OPENED.forEach((t, i) => assert.equal(ADVENT[i].title, t, `door ${i + 1}`));
  ADVENT.forEach((p, i) => assert.equal(p.n, i + 1));
});

test('every door is solvable: the reference reproduces the target and fits the code limit', () => {
  for (const p of ADVENT) {
    const pz = getPuzzle(`advent-2026-${String(p.n).padStart(2, '0')}`);
    const grid = Array.from({ length: pz.h }, () => Array(pz.w).fill(' '));
    const draw = new Function('abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan2', 'hypot', 'sign', 'pow', 'PI', 'W', 'H',
      `"use strict";\n${pz.src}\nreturn draw;`)(Math.abs, Math.min, Math.max, Math.floor, Math.ceil, Math.round, Math.sqrt, Math.sin, Math.cos, Math.tan, Math.atan2, Math.hypot, Math.sign, Math.pow, Math.PI, pz.w, pz.h);
    for (let y = 0; y < pz.h; y++) for (let x = 0; x < pz.w; x++) grid[y][x] = String(draw(x, y) ?? ' ')[0];
    assert.equal(score(renderRef(pz), grid.map((r) => r.join(''))), 100, `door ${p.n} ${p.title}`);
    const chars = countChars(pz.src);
    assert.ok(chars <= MAX_CODE, `door ${p.n}: ${chars} chars is over the ${MAX_CODE} code limit`);
    if (pz.budget) assert.ok(chars <= pz.budget, `door ${p.n}: over budget`);
    assert.ok(pz.w <= 65 && pz.h <= 28, `door ${p.n} is bigger than the play canvas`);
  }
});

test('the doors get harder: locked doors never step down, and door 25 is the hardest', () => {
  const m = allMetrics(), open = m.slice(0, OPENED.length), rest = m.slice(OPENED.length);
  const openMax = Math.max(...open.map((d) => d.score));
  assert.ok(rest[0].score >= openMax * 0.9, `door 8 (${rest[0].score}) is much easier than the open doors (${openMax})`);
  for (let i = 1; i < rest.length; i++) assert.ok(rest[i].score >= rest[i - 1].score, `door ${rest[i].n} (${rest[i].score}) is easier than door ${rest[i - 1].n} (${rest[i - 1].score})`);
  const last = m[24];
  assert.ok(m.slice(0, 24).every((d) => d.score < last.score), 'door 25 is the hardest');
  // the weekly averages climb too, open doors included
  const avg = (a, b) => m.slice(a, b).reduce((s, d) => s + d.score, 0) / (b - a);
  assert.ok(avg(0, 7) < avg(7, 14) && avg(7, 14) < avg(14, 21) && avg(14, 21) < avg(21, 25));
});

test('door 25 is the advent calendar: a star, 25 numbered doors in tree rows, a trunk', () => {
  const rows = renderRef(getPuzzle('advent-2026-25')), all = rows.join('\n');
  assert.equal(ADVENT[24].title, 'The Advent Calendar');
  assert.match(rows[1], /- \* -/);
  for (let n = 1; n <= 24; n++) assert.ok(all.includes(`| ${String(n).padStart(2, '0')} |`), `door ${n} on the calendar`);
  assert.ok(all.includes('|*25*|'), 'door 25 on top');
  assert.match(all, /\|#####\|/);
  const order = [...all.matchAll(/\| (\d\d) \||\|\*(25)\*\|/g)].map((x) => +(x[1] || x[2]));
  assert.deepEqual(order, [25, ...Array.from({ length: 24 }, (_, i) => i + 1)], 'rows read 25, then 1 to 24 like the home tree');
});
