// Runs player code in a Web Worker. The page kills this worker if it takes too long.
// Network and storage APIs are removed before any player code runs.
'use strict';

const send = self.postMessage.bind(self);
// Remove them along the whole prototype chain too (WorkerGlobalScope.prototype.fetch would otherwise still work).
for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches',
  'BroadcastChannel', 'Worker', 'SharedWorker', 'WebTransport', 'RTCPeerConnection', 'Request', 'Response', 'postMessage']) {
  for (let o = self; o; o = Object.getPrototypeOf(o)) { try { delete o[k]; } catch (e) { /* ignore */ } }
  try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (e) { /* ignore */ }
}

const MATH = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan2', 'hypot', 'sign', 'pow', 'random', 'PI'];

self.onmessage = (e) => {
  const { code, W, H } = e.data, frames = Math.max(1, Math.min(16, Math.floor(e.data.frames) || 1));
  const grid = Array.from({ length: H }, () => Array(W).fill(' '));
  const logs = [];
  let cursor = 0, badC = null, warned = false;
  const warn = (x, y) => { if (badC != null && !warned) { warned = true; logs.unshift(`warning: '${badC}' at x=${x}, y=${y} is not a keyboard (ASCII) character, so it shows as '?'. use characters from your keyboard.`); } badC = null; };
  const ch = (c) => {
    if (c === null || c === undefined || c === false) return ' ';
    c = String(c);
    if (!c.length) return ' ';
    const n = c.charCodeAt(0);
    if (n >= 32 && n <= 126) return c[0];
    badC = String.fromCodePoint(c.codePointAt(0)); return '?';
  };
  const api = {
    W, H,
    put: (x, y, c = '#') => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) { grid[y][x] = ch(c); warn(x, y); } },
    get: (x, y) => (grid[Math.floor(y)] || [])[Math.floor(x)] || ' ',
    text: (x, y, s) => { s = String(s); for (let i = 0; i < s.length; i++) api.put(x + i, y, s[i]); },
    fill: (c = '#') => { for (const r of grid) r.fill(ch(c)); },
    print: (...a) => { if (cursor < H) api.text(0, cursor++, a.join(' ')); },
    log: (...a) => { if (logs.length < 20) logs.push(a.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' ').slice(0, 200)); },
  };
  const names = [...Object.keys(api), ...MATH, 'self', 'globalThis', 'postMessage', 'onmessage', 'close'];
  const values = [...Object.values(api), ...MATH.map((m) => Math[m]), undefined, undefined, undefined, undefined, undefined];
  try {
    const fn = new Function(...names, `"use strict";\n${code}\n;return typeof draw === "function" ? draw : null;`);
    const draw = fn(...values);
    // an animated puzzle asks draw(x, y, t) once per frame, t = 0, 1/F, ... ; anything put() at the top level shows in every frame
    const base = grid.map((r) => r.slice()), out = [];
    for (let f = 0; f < frames; f++) {
      const t = frames > 1 ? f / frames : 0;
      if (f) base.forEach((r, y) => { grid[y] = r.slice(); });
      if (draw) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = draw(x, y, t);
        if (v !== undefined) { grid[y][x] = ch(v); if (badC != null) warn(x, y); }
      }
      out.push(grid.map((r) => r.join('')));
    }
    send({ ok: true, rows: out[0], frames: frames > 1 ? out : undefined, logs });
  } catch (err) {
    send({ ok: false, error: String((err && err.message) || err).slice(0, 300), rows: grid.map((r) => r.join('')), logs });
  }
};
