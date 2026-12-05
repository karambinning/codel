// Node copy of public/js/runner.js: runs player code with exactly the same API, for checking campaign levels.
const MATH = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan2', 'hypot', 'sign', 'pow', 'random', 'PI'];
export function runPlayer(code, W, H) {
  const grid = Array.from({ length: H }, () => Array(W).fill(' '));
  let cursor = 0;
  const ch = (c) => {
    if (c === null || c === undefined || c === false) return ' ';
    c = String(c); if (!c.length) return ' ';
    const n = c.charCodeAt(0); return n >= 32 && n <= 126 ? c[0] : '?';
  };
  const api = {
    W, H,
    put: (x, y, c = '#') => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) grid[y][x] = ch(c); },
    get: (x, y) => (grid[Math.floor(y)] || [])[Math.floor(x)] || ' ',
    text: (x, y, s) => { s = String(s); for (let i = 0; i < s.length; i++) api.put(x + i, y, s[i]); },
    fill: (c = '#') => { for (const r of grid) r.fill(ch(c)); },
    print: (...a) => { if (cursor < H) api.text(0, cursor++, a.join(' ')); },
    log: () => {},
  };
  const names = [...Object.keys(api), ...MATH];
  const values = [...Object.values(api), ...MATH.map((m) => Math[m])];
  const fn = new Function(...names, `"use strict";\n${code}\n;return typeof draw === "function" ? draw : null;`);
  const draw = fn(...values);
  if (draw) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = draw(x, y); if (v !== undefined) grid[y][x] = ch(v); }
  return grid.map((r) => r.join(''));
}
