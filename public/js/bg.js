// Full-screen ASCII background: procedural fields rendered with a character ramp.
// Site mode: cyan (classic themes) or red / green / white with snow (Christmas).
// Zen mode: the player designs it (pattern, colours, characters, symmetry, brushes, a word) and can export it.
// Each row is drawn once per colour bucket (a few hundred fillText calls a frame).

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const LEVELS = 6;
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

// Character sets (first char must be a space).
export const RAMPS = {
  flow: RAMP,
  blocks: ' .:░░▒▒▓▓██',
  binary: ' ..::0101010011',
  dots: ' .·:oO0@',
  code: " .,;:=+*{}()[]<>/\\|#",
  stars: ' .  ·  +  *  ✦',
  lines: ' .-~=≈≡',
  hearts: ' .·:♡♥',
};
export const MODES = ['flow', 'rings', 'vortex', 'waves', 'rain', 'tunnel', 'clouds', 'grid', 'code'];

/* ---------- code mode: the player's own formula, maths only ----------
   Allowed: numbers, + - * / % ** ( ) , comparisons, ? :, && || !, and the names below. No strings, dots,
   brackets or assignment, so a formula (even one from a shared link) can only do arithmetic. */
const ZFN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, sqrt: Math.sqrt, pow: Math.pow, min: Math.min, max: Math.max,
  floor: Math.floor, ceil: Math.ceil, round: Math.round, atan2: Math.atan2, hypot: Math.hypot, exp: Math.exp, log: Math.log,
  sign: Math.sign, PI: Math.PI, TAU: Math.PI * 2,
  fract: (v) => v - Math.floor(v), mix: (p, q, k) => p + (q - p) * k, clamp: (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)),
  noise: (p, q) => vnoise(p, q), rnd: (p, q = 0) => hash(p, q),
};
export const CODE_VARS = ['x', 'y', 'u', 'v', 't', 'd', 'a', 'mx', 'my', 'md'];
/** Compile a formula into plain closures (no eval: the page's security policy forbids it anyway).
    Returns { fn } or { error }. fn(x, y, u, v, t, d, a, mx, my, md) gives a number. */
export function compileFormula(src) {
  src = String(src || '').slice(0, 400);
  if (!src.trim()) return { error: 'type a formula' };
  const toks = [], re = /\s*(?:(\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?|([A-Za-z_]\w*)|(\*\*|==|!=|<=|>=|&&|\|\||[-+*/%()<>!?:,]))/y;
  let m, i = 0;
  while (i < src.length) {
    re.lastIndex = i; m = re.exec(src);
    if (!m) { if (/^\s*$/.test(src.slice(i))) break; return { error: `can't read "${src.slice(i).trim().slice(0, 8)}"` }; }
    i = re.lastIndex;
    if (m[1] !== undefined) toks.push({ n: parseFloat(m[0]) });
    else if (m[2]) toks.push({ id: m[2] });
    else if (m[3]) toks.push({ op: m[3] });
  }
  let p = 0;
  const peek = () => toks[p], isOp = (o) => toks[p] && toks[p].op === o;
  const need = (o) => { if (!isOp(o)) throw new Error(`expected ${o}`); p++; };
  const VI = Object.fromEntries(CODE_VARS.map((k, j) => [k, j]));
  function primary() {
    const t = toks[p++];
    if (!t) throw new Error('formula ends too soon');
    if (t.n !== undefined) { const c = t.n; return () => c; }
    if (t.op === '(') { const e = ternary(); need(')'); return e; }
    if (t.op === '-') { const e = unary(); return (s) => -e(s); }
    if (t.op === '+') return unary();
    if (t.op === '!') { const e = unary(); return (s) => (e(s) ? 0 : 1); }
    if (t.id) {
      if (Object.hasOwn(VI, t.id)) { const j = VI[t.id]; return (s) => s[j]; }
      if (!Object.hasOwn(ZFN, t.id)) throw new Error(`unknown name: ${t.id}`);
      const f = ZFN[t.id];
      if (typeof f === 'number') return () => f;
      need('(');
      const args = [];
      if (!isOp(')')) { args.push(ternary()); while (isOp(',')) { p++; args.push(ternary()); } }
      need(')');
      if (args.length === 1) { const [a0] = args; return (s) => f(a0(s)); }
      if (args.length === 2) { const [a0, a1] = args; return (s) => f(a0(s), a1(s)); }
      return (s) => f(...args.map((g) => g(s)));
    }
    throw new Error(`unexpected ${t.op}`);
  }
  function unary() {
    if (isOp('-')) { p++; const e = unary(); return (s) => -e(s); }
    if (isOp('!')) { p++; const e = unary(); return (s) => (e(s) ? 0 : 1); }
    const b = primary();
    if (isOp('**')) { p++; const e = unary(); return (s) => b(s) ** e(s); }
    return b;
  }
  const BIN = [
    [['||'], { '||': (x, y) => (x || y) }], [['&&'], { '&&': (x, y) => (x && y) }],
    [['==', '!='], { '==': (x, y) => +(x === y), '!=': (x, y) => +(x !== y) }],
    [['<', '>', '<=', '>='], { '<': (x, y) => +(x < y), '>': (x, y) => +(x > y), '<=': (x, y) => +(x <= y), '>=': (x, y) => +(x >= y) }],
    [['+', '-'], { '+': (x, y) => x + y, '-': (x, y) => x - y }],
    [['*', '/', '%'], { '*': (x, y) => x * y, '/': (x, y) => x / y, '%': (x, y) => x % y }],
  ];
  function level(k) {
    if (k >= BIN.length) return unary();
    let l = level(k + 1);
    while (peek() && BIN[k][0].includes(peek().op)) {
      const f = BIN[k][1][toks[p++].op], L = l, R = level(k + 1);
      l = (s) => f(L(s), R(s));
    }
    return l;
  }
  function ternary() {
    const c = level(0);
    if (!isOp('?')) return c;
    p++; const y = ternary(); need(':'); const n = ternary();
    return (s) => (c(s) ? y(s) : n(s));
  }
  try {
    const e = ternary();
    if (p < toks.length) throw new Error(`unexpected ${toks[p].op || toks[p].id || toks[p].n}`);
    const st = new Float64Array(CODE_VARS.length);
    const fn = (...v) => { for (let j = 0; j < v.length; j++) st[j] = v[j]; return +e(st); };
    fn(1, 1, 0.1, 0.1, 0, 0.2, 0.5, 0, 0, 1);
    return { fn };
  } catch (err) { return { error: err.message }; }
}

const PALETTES = {
  classic: [
    [[0, 40, 58], [0, 74, 104], [0, 116, 158], [0, 164, 214], [0, 212, 255], [200, 244, 255]],
    [[12, 26, 46], [22, 44, 74], [36, 66, 104], [62, 98, 140], [110, 146, 186], [216, 236, 255]],
  ],
  festive: [
    [[60, 4, 12], [100, 8, 22], [150, 14, 34], [200, 24, 48], [240, 48, 72], [255, 120, 136]],
    [[4, 40, 18], [8, 70, 34], [14, 108, 52], [24, 150, 74], [44, 200, 106], [130, 245, 170]],
    [[30, 33, 34], [58, 62, 62], [96, 100, 100], [140, 144, 142], [196, 200, 196], [255, 255, 250]],
  ],
};
/** Six brightness steps of one colour, from dark to a near-white peak. */
export const ramp = (r, g, b) => [.16, .3, .48, .68, .86, 1].map((k, i) => i === 5 ? [r, g, b].map((v) => Math.round(v + (255 - v) * .6)) : [r, g, b].map((v) => Math.round(v * k)));
const THEMED = {
  amber: [ramp(255, 176, 0), ramp(150, 96, 40)],
  phosphor: [ramp(51, 255, 102), ramp(40, 120, 70)],
  synth: [ramp(255, 79, 216), ramp(120, 80, 255)],
  mono: [ramp(220, 224, 228), ramp(90, 100, 110)],
};
export const hexRgb = (hx) => [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16) || 0);

// cheap value noise for the "clouds" pattern
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function startPlasma(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cols = 0, rows = 0, cw = 0, chh = 0, dpr = 1, last = 0;
  let mx = -1, my = -1, festive = false, pal = PALETTES.classic, custom = null;
  let clock = 0, prevTs = 0, drawn = false;
  let zen = null; // zen config when the player is designing; null = site background
  const ripples = [];
  const snow = [];
  // paint layer: a fixed-size grid in screen proportions, so it exports at any size
  const IW = 400, IH = 240, ink = new Float32Array(IW * IH);
  let painting = false, lastPaint = null;

  const sizePx = () => (zen ? zen.size : PHONE ? 13 : 12);
  // Phones: draw the background at 1x and ~15 fps, and size it to the tallest the screen can get, so the address bar
  // sliding in and out on scroll never forces the canvas to be thrown away and rebuilt (that churn crashes iOS Safari).
  const PHONE = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
  const STEP = PHONE ? 140 : 80; // background is decoration: ~15-18 fps keeps laptops cool and the page snappy
  let sizedW = 0, sizedH = 0;
  function resize() {
    const w = innerWidth, hgt = PHONE ? Math.max(innerHeight, screen.height || 0, screen.width || 0) : innerHeight;
    if (PHONE && !zen && w === sizedW && hgt <= sizedH) return; // only the toolbar moved: keep the canvas
    sizedW = w; sizedH = hgt;
    dpr = zen && !PHONE ? Math.min(2, devicePixelRatio || 1) : 1; // 1x for the site background (4x fewer pixels on retina); zen keeps it sharp
    canvas.width = w * dpr; canvas.height = hgt * dpr;
    if (PHONE) { canvas.style.bottom = 'auto'; canvas.style.height = `${hgt}px`; } // drawn 1:1, the part under the toolbar is just off screen
    ctx.font = `${sizePx() * dpr}px ${FONT}`;
    cw = ctx.measureText('M').width; chh = sizePx() * 1.18 * dpr;
    cols = Math.ceil(canvas.width / cw); rows = Math.ceil(canvas.height / chh);
    snow.length = 0;
    for (let i = 0; i < Math.min(220, cols * 1.1); i++) snow.push({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.14, c: '*.+·'[i % 4], g: i % 7 === 0 });
    drawn = false;
  }

  /* ---------- the patterns. x, y in cells (y already stretched to look square), t in seconds ---------- */
  function field(mode, x, y, t, cx, cy) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    switch (mode) {
      case 'rings': return 0.5 + 0.32 * Math.sin(d * 0.22 - t * 2) + 0.18 * Math.sin(a * 6 + d * 0.05 - t * 0.7);
      case 'vortex': return 0.5 + 0.5 * Math.sin(a * 5 + d * 0.16 - t * 1.6 + 0.4 * Math.sin(d * 0.05 - t));
      case 'waves': { let v = 0; for (let k = 1; k <= 4; k++) v += Math.sin(x * 0.03 * k + t * (0.5 + k * 0.2) + Math.sin(y * 0.08 / k + t * 0.4) * 2) / k; return 0.5 + 0.5 * Math.sin(y * 0.18 + v * 1.4); }
      case 'rain': { const c = Math.floor(x), sp = 0.4 + hash(c, 7) * 1.2, ph = hash(c, 3) * 40; const f = ((y * 0.04 - t * sp + ph) % 1 + 1) % 1; return Math.pow(f, 6) + 0.12 * hash(c, Math.floor(y + t * 10)); }
      case 'tunnel': { const z = 18 / (d + 2); return 0.5 + 0.5 * Math.sin(z * 4 + t * 3) * Math.cos(a * 4 + t * 0.6 + z); }
      case 'clouds': { const q = x * 0.04, r = y * 0.04; return (vnoise(q + t * 0.15, r) * 0.55 + vnoise(q * 2.1 - t * 0.1, r * 2.1 + 5) * 0.3 + vnoise(q * 4.3, r * 4.3 - t * 0.2) * 0.15); }
      case 'grid': return 0.5 + 0.25 * (Math.sin(x * 0.3 + Math.sin(t + y * 0.05) * 2) + Math.sin(y * 0.3 + Math.cos(t * 0.8 + x * 0.04) * 2));
      default: { // flow: domain-warped plasma (the site background)
        const yy = y * 0.5, ccy = cy * 0.5;
        const wx = x + 6 * Math.sin(yy * 0.07 + t * 0.35) + 3 * Math.sin(yy * 0.19 - t * 0.6);
        const wy = yy + 4 * Math.cos(x * 0.045 - t * 0.28);
        const v = Math.sin(wx * 0.06 + t * 0.55) + Math.sin(wy * 0.13 - t * 0.42) + Math.sin((wx * 0.04 + wy * 0.09) + t * 0.31)
          + Math.sin(Math.hypot((wx - cx) * 0.5, wy - ccy) * 0.15 - t * 0.85) + 0.45 * Math.sin(wx * 0.23 - wy * 0.31 + t * 1.3);
        const n = (v + 4.45) / 8.9; return n * n * 1.3;
      }
    }
  }

  // a word written into the pattern: rendered once per size to a mask
  let mask = null;
  function textMask(text, C, R, aspect) {
    const key = `${text}|${C}|${R}`;
    if (mask && mask.key === key) return mask;
    const H = Math.round(R * aspect), m = document.createElement('canvas'); m.width = C; m.height = H;
    const c = m.getContext('2d'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = H * 0.5; c.font = `900 ${fs}px ${FONT}`;
    const w = c.measureText(text).width; if (w > C * 0.88) { fs *= (C * 0.88) / w; c.font = `900 ${fs}px ${FONT}`; }
    c.fillText(text, C / 2, H / 2);
    const px = c.getImageData(0, 0, C, H).data, out = new Float32Array(C * R);
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) out[y * C + x] = px[(Math.min(H - 1, Math.floor(y * aspect)) * C + x) * 4 + 3] / 255;
    mask = { key, out }; return mask;
  }

  /** Draw one frame of the background into any 2D context of size W x H. k = pixel ratio (fonts scale with it). */
  function paint(c2, W, H, t, k) {
    const size = sizePx() * k;
    c2.font = `${size}px ${FONT}`; c2.textBaseline = 'top';
    const CW = c2.measureText('M').width, CHH = size * 1.18;
    const C = Math.ceil(W / CW), R = Math.ceil(H / CHH), aspect = CHH / CW;
    const z = zen, mode = z ? z.mode : 'flow', chars = z ? z.chars : RAMP, P = z ? z.pal : pal;
    const scale = z ? z.scale : 1, contrast = z ? z.contrast : 1, drift = z ? z.drift : 1, mir = z ? z.mirror : 0;
    c2.fillStyle = z ? z.bg : festive ? '#03060a' : '#04080f';
    c2.fillRect(0, 0, W, H);
    const cx = C / 2, cy = (R * aspect) / 2, nb = P.length * LEVELS, NR = chars.length;
    const bufs = Array.from({ length: nb }, () => new Array(C).fill(' '));
    const tm = z && z.text ? textMask(z.text, C, R, aspect) : null;
    const pmx = mx >= 0 ? (mx / cols) * C : -1, pmy = my >= 0 ? (my / rows) * R * aspect : -1;
    for (let y = 0; y < R; y++) {
      const used = new Uint8Array(nb);
      for (let x = 0; x < C; x++) {
        // symmetry: fold the plane before sampling
        let fx = x, fy = y * aspect;
        if (mir) {
          let ddx = fx - cx, ddy = fy - cy;
          if (mir >= 6) { const n = mir, seg = (Math.PI * 2) / n; let an = Math.atan2(ddy, ddx), rr = Math.hypot(ddx, ddy); an = ((an % seg) + seg) % seg; if (an > seg / 2) an = seg - an; ddx = rr * Math.cos(an); ddy = rr * Math.sin(an); }
          else { ddx = -Math.abs(ddx); if (mir === 4) ddy = -Math.abs(ddy); }
          fx = cx + ddx; fy = cy + ddy;
        }
        const sx = cx + (fx - cx) / scale, sy = cy + (fy - cy) / scale;
        let v;
        if (mode === 'code') {
          const u = (sx - cx) / cy, vv = (cy - sy) / cy, mu = pmx >= 0 ? (pmx - cx) / cy : 0, mv = pmy >= 0 ? (cy - pmy) / cy : 0;
          v = z.fn ? z.fn(sx, sy / aspect, u, vv, t, Math.hypot(u, vv), Math.atan2(vv, u), mu, mv, Math.hypot(u - mu, vv - mv)) : 0;
          if (!(v === v)) v = 0; // NaN
        } else v = field(mode, sx, sy, t, cx, cy);
        if (pmx >= 0) { const d = Math.hypot(x - pmx, y * aspect - pmy); v += (z && z.brush === 'repel' ? -0.5 : 0.35) * Math.exp(-d * d / (90 * k * k)) * Math.sin(t * 5 - d * 0.7 / k); }
        for (const r of ripples) { const age = t - r.t, d = Math.hypot(x - r.x * C, y * aspect - r.y * R * aspect) - age * 14 * k; v += 0.5 * Math.exp(-d * d / (12 * k * k)) * Math.exp(-age * 0.6); }
        if (tm) v = Math.max(v * (1 - tm.out[y * C + x] * 0.35), tm.out[y * C + x] * 0.92);
        if (z) { const iv = ink[Math.min(IH - 1, Math.floor((y / R) * IH)) * IW + Math.min(IW - 1, Math.floor((x / C) * IW))]; if (iv) v = Math.max(v, iv); }
        v = (v - 0.5) * contrast + 0.5;
        v = v < 0 ? 0 : v > 0.999 ? 0.999 : v;
        const ci = Math.floor(v * NR);
        if (ci === 0) continue;
        const nh = P.length;
        const hue = nh > 1 ? Math.min(nh - 1, Math.floor(((Math.sin(x * 0.018 / k - y * 0.045 / k + t * 0.18 * drift) + Math.sin(y * 0.03 / k + t * 0.1 * drift)) / 4 + 0.5) * nh)) : 0;
        const b = hue * LEVELS + Math.min(LEVELS - 1, Math.floor(v * LEVELS));
        bufs[b][x] = chars[ci];
        used[b] = 1;
      }
      for (let b = 0; b < nb; b++) {
        if (!used[b]) continue;
        const [r, g, bl] = P[Math.floor(b / LEVELS)][b % LEVELS];
        c2.fillStyle = `rgb(${r},${g},${bl})`;
        c2.fillText(bufs[b].join(''), 0, y * CHH);
        bufs[b].fill(' ');
      }
    }
    const snowOn = z ? z.snow : festive;
    if (!z && !festive) {
      for (let i = 0; i < snow.length; i += 3) {
        const s = snow[i];
        if (Math.sin(t * 2.2 + s.v * 140) < 0.82) continue;
        c2.fillStyle = i % 2 ? '#f5c518' : '#d8ecff';
        c2.fillText(i % 2 ? '+' : '·', Math.floor(s.x * C) * CW, Math.floor(s.y * R) * CHH);
      }
    }
    if (snowOn) for (const s of snow) { c2.fillStyle = s.g ? '#ffcf4a' : '#ffffff'; c2.fillText(s.c, Math.floor(s.x * C) * CW, Math.floor(s.y * R) * CHH); }
  }

  function frame(ts) {
    if (!reduce || !drawn) requestAnimationFrame(frame);
    if (document.hidden || ts - last < (!zen && document.body.classList.contains("inner") ? 400 : STEP)) return; // inner pages dim the background to 20%: barely animate it there
    const dt = prevTs ? Math.min(.2, (ts - prevTs) / 1000) : 0;
    drawn = true; last = ts; prevTs = ts;
    clock += dt * (zen ? zen.speed : 1);
    while (ripples.length && clock - ripples[0].t > 6) ripples.shift();
    if (zen && zen.fade) for (let i = 0; i < ink.length; i++) if (ink[i]) ink[i] = ink[i] < 0.01 ? 0 : ink[i] * (1 - dt * 0.35);
    const snowOn = zen ? zen.snow : festive;
    if (snowOn) for (const s of snow) { s.y += (s.v * dt * 24) / rows; s.x += (Math.sin(clock * 0.8 + s.v * 60) * 0.04) / cols; if (s.y > 1) { s.y = -0.01; s.x = Math.random(); } }
    paint(ctx, canvas.width, canvas.height, clock, dpr);
  }

  /* ---------- pointer: stir, ripples, painting ---------- */
  function brushAt(e, erase) {
    const nx = e.clientX / innerWidth, ny = e.clientY / innerHeight;
    const pts = lastPaint ? Math.max(1, Math.ceil(Math.hypot(nx - lastPaint[0], ny - lastPaint[1]) * 200)) : 1;
    for (let s = 1; s <= pts; s++) {
      const px = lastPaint ? lastPaint[0] + ((nx - lastPaint[0]) * s) / pts : nx, py = lastPaint ? lastPaint[1] + ((ny - lastPaint[1]) * s) / pts : ny;
      const r = zen.brushSize, ax = innerHeight / innerWidth;
      for (let yy = -r; yy <= r; yy++) for (let xx = -Math.ceil(r / ax / 1.67); xx <= Math.ceil(r / ax / 1.67); xx++) {
        const gx = Math.floor(px * IW) + xx, gy = Math.floor(py * IH) + yy;
        if (gx < 0 || gy < 0 || gx >= IW || gy >= IH) continue;
        const d = Math.hypot(xx * ax * 1.67, yy) / r; if (d > 1) continue;
        const i = gy * IW + gx, add = (1 - d * d) * 0.9;
        ink[i] = erase ? Math.max(0, ink[i] - add) : Math.min(0.99, Math.max(ink[i], add));
      }
    }
    lastPaint = [nx, ny];
  }
  const onUi = (e) => e.target.closest && e.target.closest('.zenpanel, .bar, button, input, a, select, label, dialog');
  let rzT = 0;
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(resize, 150); });
  addEventListener('pointermove', (e) => {
    mx = (e.clientX * dpr) / cw; my = (e.clientY * dpr) / chh;
    if (zen && painting) brushAt(e, zen.brush === 'erase');
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mx = my = -1; });
  addEventListener('pointerdown', (e) => {
    if (!zen || onUi(e)) return;
    if (zen.brush === 'paint' || zen.brush === 'erase') { painting = true; lastPaint = null; brushAt(e, zen.brush === 'erase'); return; }
    ripples.push({ x: e.clientX / innerWidth, y: e.clientY / innerHeight, t: clock }); if (ripples.length > 14) ripples.shift();
  });
  addEventListener('pointerup', () => { painting = false; lastPaint = null; });

  resize();
  requestAnimationFrame(frame);
  return {
    /** Zen: the player's design. null goes back to the site background. */
    setZen(cfg) {
      const sizeChanged = (zen ? zen.size : null) !== (cfg ? cfg.size : null);
      const fn = cfg && cfg.mode === 'code' ? compileFormula(cfg.expr).fn || null : null;
      zen = cfg ? { ...cfg, fn, pal: [ramp(...hexRgb(cfg.c1)), ramp(...hexRgb(cfg.c2))], chars: ' ' + (cfg.chars || RAMP).replace(/\s/g, '') } : null;
      if (sizeChanged) resize();
      drawn = false; if (reduce) requestAnimationFrame(frame);
    },
    clearInk() { ink.fill(0); },
    /** Render the current picture at any size as a PNG blob. k = how big the characters are (pixel ratio). */
    exportPNG(W, H, k) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      paint(c.getContext('2d', { alpha: false }), W, H, clock, k);
      return new Promise((res) => c.toBlob(res, 'image/png'));
    },
    /** Record the live background for a few seconds (the panel is not in it). Resolves to a video blob. */
    record(seconds, onTick) {
      const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
      const type = types.find((t) => self.MediaRecorder && MediaRecorder.isTypeSupported(t));
      if (!type || !canvas.captureStream) return Promise.reject(new Error('this browser cannot record video'));
      const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 12e6 }), parts = [];
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      return new Promise((res) => {
        rec.onstop = () => res(new Blob(parts, { type: type.split(';')[0] }));
        rec.start(250);
        let s = 0; const iv = setInterval(() => { s++; onTick && onTick(s); if (s >= seconds) { clearInterval(iv); rec.stop(); } }, 1000);
      });
    },
    setFestive(f, theme = 'signal', rgb = null) {
      if (theme === 'custom' && rgb) { const key = rgb.join(','); if (!custom || custom.k !== key) custom = { k: key, pal: [ramp(...rgb), ramp(...rgb.map((v) => Math.round(v * .45 + 40)))] }; }
      const next = f ? PALETTES.festive : theme === 'custom' && custom ? custom.pal : THEMED[theme] || PALETTES.classic;
      if (next === pal && festive === f) return;
      festive = f; pal = next; drawn = false; if (reduce) requestAnimationFrame(frame);
    },
  };
}
