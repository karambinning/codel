import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERAS, HITS } from '../public/js/history.js';

// the puzzle worker's globals (public/js/runner.js): what the still preview runs with
const MATH = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan2', 'hypot', 'sign', 'pow', 'random', 'PI'];
function runWorker(code, W, H) {
  const names = ['W', 'H', ...MATH], vals = [W, H, ...MATH.map((m) => Math[m])];
  const fn = new Function(...names, `"use strict";\n${code}\n;return { draw: typeof draw === 'function' ? draw : null, frame: typeof frame === 'function' ? frame : null };`);
  const hooks = fn(...vals);
  const rows = [];
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const v = hooks.draw(x, y); r += v == null ? ' ' : String(v)[0] || ' '; } rows.push(r); }
  return { rows, hooks };
}

test('history: a full timeline with a year, a reason and a small picture each', () => {
  assert.ok(ERAS.length >= 16);
  for (const e of ERAS) {
    assert.ok(e.year && e.title && e.why.length > 40, e.title);
    assert.ok(e.art.split('\n').length <= 6 && e.art.split('\n').every((l) => [...l].length <= 14), `${e.title} art is small`);
  }
});

test('history: every hit draws a real picture in the preview runtime and keeps running in the studio', () => {
  assert.ok(HITS.length >= 10);
  for (const hit of HITS) {
    const { rows, hooks } = runWorker(hit.code, hit.w, hit.h);
    const ink = rows.join('').replace(/ /g, '').length;
    assert.ok(ink >= 20, `${hit.name}: only ${ink} inked cells`);
    assert.ok(rows.every((r) => /^[\x20-\x7e]*$/.test(r)), `${hit.name}: printable ASCII only`);
    // studio: frame(t, dt) then draw(x, y, t) for a few frames, no errors
    for (let f = 1; f < 4; f++) {
      const t = f * 0.2;
      if (hooks.frame) hooks.frame(t, 0.2);
      for (let y = 0; y < hit.h; y += 3) for (let x = 0; x < hit.w; x += 3) hooks.draw(x, y, t);
    }
    assert.ok(hit.steps.length >= 3 && hit.blurb, `${hit.name} has a walkthrough`);
  }
});

test('history: every era has a deeper layer, and every toy it names exists', async () => {
  const { TRY } = await import('../public/js/tryit.js');
  assert.ok(ERAS.length >= 25, `${ERAS.length} eras`);
  const ids = new Set();
  for (const e of ERAS) {
    assert.ok(e.id && !ids.has(e.id), `${e.title} has its own id`); ids.add(e.id);
    assert.ok(e.people && e.more.length > 80 && e.changed.length >= 3, `${e.title} has people, what changed and the longer story`);
    if (e.try) assert.equal(typeof TRY[e.try], 'function', `${e.title}: toy ${e.try}`);
    if (e.hit) assert.ok(HITS.some((x) => x.id === e.hit), `${e.title}: hit ${e.hit}`);
  }
  const interactive = ERAS.filter((e) => e.try).length + HITS.length;
  assert.ok(interactive >= 30, `${interactive} interactive stops`);
});

test('history: every stop goes deep, says what came next and cites 2–5 sources', async () => {
  const { DEEP } = await import('../public/js/history-deep.js');
  const keys = [...ERAS.map((e) => e.id), ...HITS.map((x) => `hit:${x.id}`)];
  assert.ok(ERAS.length >= 45, `${ERAS.length} eras`);
  for (const k of keys) {
    const d = DEEP[k];
    assert.ok(d, `${k} has a deep entry`);
    assert.ok(d.src.length >= 2 && d.src.length <= 5, `${k}: ${d.src.length} sources`);
    for (const [label, url] of d.src) {
      assert.ok(label.length > 4, `${k}: source label`);
      assert.ok(/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(url) && !/\s/.test(url), `${k}: ${url} is a plain web link`);
    }
    if (!k.startsWith('hit:')) {
      assert.ok(d.story.length >= 3 && d.story.every((p) => p.length > 150), `${k}: several real paragraphs`);
      assert.ok(d.led && d.led.length > 30, `${k}: says what came next`);
    }
  }
  for (const k of Object.keys(DEEP)) assert.ok(keys.includes(k), `${k} belongs to a stop`);
  // the whole arc is covered
  for (const id of ['abacus', 'pascal', 'leibniz', 'loom', 'engine', 'noteg', 'logic', 'census', 'turing', 'zuse', 'colossus', 'eniac', 'stored', 'assembly', 'compiler', 'cobol', 'fortran', 'lisp', 'algol', 'ascii', 'timeshare', 'basic', 'unix', 'alto', 'home', 'maze', 'demo', 'ansi', 'mac', 'web', 'js', 'linux', 'python', 'open', 'mobile', 'cloud', 'ml', 'ai', 'typeart'])
    assert.ok(ERAS.some((e) => e.id === id), `the timeline has ${id}`);
});
