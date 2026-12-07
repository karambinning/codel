import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STANDARD, getPuzzle } from '../public/js/puzzles.js';
import { renderFrames, scoreFrames, validFrames, score, countChars, MAX_CODE, FRAMES } from '../public/js/engine.js';

// The worker (public/js/runner.js), run here the way the browser runs it, frames and all.
const src = (await import('node:fs')).readFileSync(new URL('../public/js/runner.js', import.meta.url), 'utf8');
function runWorker(code, W, H, frames) {
  let reply = null;
  const self = { postMessage: (m) => { reply = m; } };
  new Function('self', src)(self);
  self.onmessage({ data: { code, W, H, frames } });
  return reply;
}
const megaIds = () => {
  const ids = new Map();
  for (let d = 0; d < 60 && ids.size < STANDARD.mega.length; d++) {
    const id = `daily-${new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)}-4`;
    ids.set(getPuzzle(id).title, id);
  }
  return [...ids.values()];
};

test('every mega puzzle is animated, and every frame moves', () => {
  assert.equal(STANDARD.mega.length >= 8, true);
  for (const s of STANDARD.mega) assert.equal(s.frames, FRAMES, `${s.title} is animated`);
  for (const id of megaIds()) {
    const p = getPuzzle(id), F = renderFrames(p);
    assert.equal(F.length, FRAMES);
    assert.ok(validFrames(F, p.w, p.h, FRAMES), `${p.title}: frames are well-formed`);
    for (let f = 0; f < FRAMES; f++) {
      const a = F[f].join(''), b = F[(f + 1) % FRAMES].join('');
      let changed = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changed++;
      assert.ok(changed >= 8, `${p.title}: frame ${f} -> ${(f + 1) % FRAMES} only changes ${changed} cells`);
    }
  }
});

test('mega references reproduce every frame in the real worker, inside the code limit and time', () => {
  for (const id of megaIds()) {
    const p = getPuzzle(id), F = renderFrames(p);
    assert.ok(countChars(p.src) <= MAX_CODE && p.src.length <= MAX_CODE, `${p.title}: reference fits the ${MAX_CODE} code limit`);
    const t0 = performance.now(), r = runWorker(p.src, p.w, p.h, FRAMES), ms = performance.now() - t0;
    assert.ok(r.ok, `${p.title}: ${r.error}`);
    assert.equal(r.frames.length, FRAMES);
    assert.equal(scoreFrames(F, r.frames), 100, `${p.title}: reference scores 100 over all frames`);
    assert.ok(ms < 3000, `${p.title}: ${Math.round(ms)}ms for all frames (the browser allows 6s)`);
  }
});

test('frame scoring: average of frames, 100 only when every frame is exact', () => {
  const T = [['ab', 'cd'], ['ba', 'dc']];
  assert.equal(scoreFrames(T, T), 100);
  assert.equal(scoreFrames(T, [T[0], T[0]]), Math.min(99, Math.floor((100 + score(T[1], T[0])) / 2)));
  assert.equal(scoreFrames(T, [T[0], ['  ', '  ']]), 50);
  assert.ok(scoreFrames(T, [T[0], ['ba', 'dd']]) <= 99);
  assert.equal(scoreFrames(T, null), 0);
  assert.equal(validFrames(T, 2, 2, 2), true);
  assert.equal(validFrames(T, 2, 2, 3), false);
  assert.equal(validFrames([['ab', 'c\u0001']], 2, 2, 1), false);
  assert.equal(validFrames('nope', 2, 2, 1), false);
});

test('stills are unchanged: one frame, and a still worker run returns no frames list', () => {
  const p = getPuzzle('daily-2027-01-04-1');
  assert.equal(p.frames || 1, 1);
  assert.equal(renderFrames(p).length, 1);
  const r = runWorker("const draw = (x, y) => x == y ? '#' : ' ';", 5, 5, 1);
  assert.equal(r.frames, undefined);
  assert.equal(r.rows[2], '  #  ');
});
