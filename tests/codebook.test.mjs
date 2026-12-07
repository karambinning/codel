// Every recipe and snippet in the Studio code book runs without errors in a stand-in for the studio runtime.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOK, SNIPPETS, RECIPES } from '../public/js/codebook.js';

const MATH = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan', 'atan2', 'hypot', 'sign', 'pow', 'exp', 'log2', 'log10', 'random', 'PI', 'trunc'];
function runStudio(code, frames = 90) {
  let W = 80, H = 30, ink = 0;
  const grid = new Map(), keys = new Set(['arrowleft', ' ']), mouse = { x: 10, y: 5, down: true };
  const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) { grid.set(`${x},${y}`, String(c)[0]); ink++; } };
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  const api = {
    size: (w, h) => { W = w; H = h; }, put, get: (x, y) => grid.get(`${Math.floor(x)},${Math.floor(y)}`) || ' ',
    text: (x, y, s) => [...String(s)].forEach((c, i) => put(x + i, y, c)), fill: () => {}, clear: () => grid.clear(), cls: () => grid.clear(), clearPixels: () => {},
    line: (a, b, c, d, ch) => { put(a, b, ch); put(c, d, ch); }, rect: (x, y, w, h, c) => put(x, y, c), box: (x, y) => put(x, y, '┌'), circle: (x, y, r, c) => put(x, y, c),
    color: () => {}, background: () => {}, hsl: (h, s, l) => `hsl(${h},${s}%,${l}%)`, rgb: (r, g, b) => `rgb(${r},${g},${b})`,
    rand: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), rnd: (n) => Math.floor(Math.random() * n), pick: (a) => a[Math.floor(Math.random() * a.length)],
    noise: (x, y) => (Math.sin(x * 12.9 + y * 78.2) + 1) / 2, key: (k) => k === 'left' || k === 'space', beep: () => {}, log: () => {}, print: () => {}, keys, mouse, ctx, PW: 640, PH: 480, TAU: Math.PI * 2,
  };
  const names = [...Object.keys(api), ...MATH, 'W', 'H'];
  const f = new Function(...names, `"use strict";\n${code}\n;return { setup: typeof setup == 'function' ? setup : null, frame: typeof frame == 'function' ? frame : null, draw: typeof draw == 'function' ? draw : null, keydown: typeof keydown == 'function' ? keydown : null, click: typeof click == 'function' ? click : null }`);
  const fns = f(...Object.values(api), ...MATH.map((m) => Math[m]), W, H);
  fns.setup?.();
  for (let i = 0; i < frames; i++) {
    fns.frame?.(i / 60, 1 / 60);
    if (i % 30 === 0) { fns.click?.(10, 5); fns.keydown?.('ArrowUp'); fns.keydown?.(' '); }
  }
  if (fns.draw) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = fns.draw(x, y, 1); if (v != null && (Array.isArray(v) ? v[0] : v) !== ' ') ink++; }
  return ink;
}

test('code book: every recipe and snippet runs and draws something', () => {
  for (const r of [...RECIPES, ...SNIPPETS]) {
    if (/^helpers/.test(r.name)) { assert.doesNotThrow(() => runStudio(r.code), r.name); continue; }
    let ink = 0;
    assert.doesNotThrow(() => { ink = runStudio(r.code); }, r.name);
    assert.ok(ink > 0, `${r.name} draws nothing`);
  }
  assert.ok(RECIPES.length >= 8 && SNIPPETS.length >= 12);
});

test('code book: every example parses, and every studio function is documented', () => {
  for (const s of BOOK) for (const it of s.items) if (it.ex) assert.doesNotThrow(() => new Function(it.ex), `${s.name}: ${it.sig}`);
  const doc = BOOK.flatMap((s) => s.items.map((i) => i.sig)).join(' ');
  for (const fn of ['setup', 'frame', 'draw', 'keydown', 'click', 'move', 'key(', 'mouse', 'put', 'text', 'get', 'line', 'rect', 'box', 'circle', 'fill', 'size', 'hsl', 'rgb', 'color', 'background', 'ctx', 'clearPixels', 'beep', 'rand', 'rnd', 'pick', 'noise', 'log'])
    assert.ok(doc.includes(fn), `${fn} is in the code book`);
});
