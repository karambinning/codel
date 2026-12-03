// Full-screen ASCII plasma: a domain-warped flow field rendered with a 70-step character ramp.
// Cyan for classic Codel; red / green / white with gold-flecked snow for the Christmas edition.
// Each row is drawn once per colour bucket (a few hundred fillText calls a frame).

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const LEVELS = 6;

const PALETTES = {
  // classic follows the portfolio's "signal" palette: phosphor cyan over steel blue, crisp peaks
  classic: [
    [[0, 40, 58], [0, 74, 104], [0, 116, 158], [0, 164, 214], [0, 212, 255], [200, 244, 255]],     // phosphor
    [[12, 26, 46], [22, 44, 74], [36, 66, 104], [62, 98, 140], [110, 146, 186], [216, 236, 255]],  // steel
  ],
  festive: [
    [[60, 4, 12], [100, 8, 22], [150, 14, 34], [200, 24, 48], [240, 48, 72], [255, 120, 136]],   // reds
    [[4, 40, 18], [8, 70, 34], [14, 108, 52], [24, 150, 74], [44, 200, 106], [130, 245, 170]],   // greens
    [[30, 33, 34], [58, 62, 62], [96, 100, 100], [140, 144, 142], [196, 200, 196], [255, 255, 250]], // whites
  ],
};

// Classic colour themes: a bright ramp from the theme colour plus a muted second layer.
const ramp = (r, g, b) => [.16, .3, .48, .68, .86, 1].map((k, i) => i === 5 ? [r, g, b].map((v) => Math.round(v + (255 - v) * .6)) : [r, g, b].map((v) => Math.round(v * k)));
const THEMED = {
  amber: [ramp(255, 176, 0), ramp(150, 96, 40)],
  phosphor: [ramp(51, 255, 102), ramp(40, 120, 70)],
  synth: [ramp(255, 79, 216), ramp(120, 80, 255)],
  mono: [ramp(220, 224, 228), ramp(90, 100, 110)],
};

export function startPlasma(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cols = 0, rows = 0, cw = 0, chh = 0, dpr = 1, last = 0;
  let mx = -1, my = -1, festive = false, pal = PALETTES.classic;
  let bufs = [];
  const snow = [];

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const size = innerWidth < 600 ? 10 : 11;
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.font = `${size * dpr}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = 'top';
    cw = ctx.measureText('M').width; chh = size * 1.18 * dpr;
    cols = Math.ceil(canvas.width / cw); rows = Math.ceil(canvas.height / chh);
    bufs = Array.from({ length: pal.length * LEVELS }, () => new Array(cols).fill(' '));
    snow.length = 0;
    for (let i = 0; i < Math.min(220, cols * 1.1); i++) snow.push({ x: Math.random() * cols, y: Math.random() * rows, v: 0.04 + Math.random() * 0.14, c: '*.+·'[i % 4], g: i % 7 === 0 });
  }

  function field(x, y, t, cx, cy) {
    // domain warp gives the "flowing" look
    const wx = x + 6 * Math.sin(y * 0.07 + t * 0.35) + 3 * Math.sin(y * 0.19 - t * 0.6);
    const wy = y + 4 * Math.cos(x * 0.045 - t * 0.28);
    let v = Math.sin(wx * 0.06 + t * 0.55)
      + Math.sin(wy * 0.13 - t * 0.42)
      + Math.sin((wx * 0.04 + wy * 0.09) + t * 0.31)
      + Math.sin(Math.hypot((wx - cx) * 0.5, wy - cy) * 0.15 - t * 0.85)
      + 0.45 * Math.sin(wx * 0.23 - wy * 0.31 + t * 1.3); // fine detail
    if (mx >= 0) {
      const d = Math.hypot((x - mx) * 0.5, y - my);
      v += 1.6 * Math.exp(-d * d / 90) * Math.sin(t * 5 - d * 0.7);
    }
    return v;
  }

  let drawn = false;
  function frame(ts) {
    if (!reduce || !drawn) requestAnimationFrame(frame);
    if (document.hidden || ts - last < 42) return;
    drawn = true;
    last = ts;
    const t = ts / 1000;
    ctx.fillStyle = festive ? '#03060a' : '#04080f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cx = cols / 2, cy = rows / 2, nb = pal.length * LEVELS, R = RAMP.length;
    for (let y = 0; y < rows; y++) {
      const used = new Uint8Array(nb);
      for (let x = 0; x < cols; x++) {
        let v = (field(x, y, t, cx, cy) + 4.45) / 8.9;
        v = Math.max(0, Math.min(0.999, v * v * 1.3));
        const ci = Math.floor(v * R);
        if (ci === 0) continue;
        const nh = pal.length;
        const hue = nh > 1 ? Math.min(nh - 1, Math.floor(((Math.sin(x * 0.018 - y * 0.045 + t * 0.18) + Math.sin(y * 0.03 + t * 0.1)) / 4 + 0.5) * nh)) : 0;
        const b = hue * LEVELS + Math.min(LEVELS - 1, Math.floor(v * LEVELS));
        bufs[b][x] = RAMP[ci];
        used[b] = 1;
      }
      for (let b = 0; b < nb; b++) {
        if (!used[b]) continue;
        const [r, g, bl] = pal[Math.floor(b / LEVELS)][b % LEVELS];
        ctx.fillStyle = `rgb(${r},${g},${bl})`;
        ctx.fillText(bufs[b].join(''), 0, y * chh);
        bufs[b].fill(' ');
      }
    }
    if (!festive) {
      // classic: sparse signal glyphs that blink in amber / white, like a live feed
      for (let i = 0; i < snow.length; i += 3) {
        const s = snow[i];
        if (Math.sin(t * 2.2 + s.v * 140) < 0.82) continue;
        ctx.fillStyle = i % 2 ? '#f5c518' : '#d8ecff';
        ctx.fillText(i % 2 ? '+' : '\u00b7', Math.floor(s.x) * cw, Math.floor(s.y) * chh);
      }
    }
    if (festive) {
      for (const s of snow) {
        ctx.fillStyle = s.g ? '#ffcf4a' : '#ffffff';
        s.y += s.v; s.x += Math.sin(t * 0.8 + s.v * 60) * 0.04;
        if (s.y > rows) { s.y = -1; s.x = Math.random() * cols; }
        ctx.fillText(s.c, Math.floor(s.x) * cw, Math.floor(s.y) * chh);
      }
    }
  }

  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mx = (e.clientX * dpr) / cw; my = (e.clientY * dpr) / chh; }, { passive: true });
  document.addEventListener('pointerleave', () => { mx = my = -1; });
  requestAnimationFrame(frame);
  return {
    setFestive(f, theme = 'signal') {
      const next = f ? PALETTES.festive : THEMED[theme] || PALETTES.classic;
      if (next === pal) return;
      festive = f; pal = next; drawn = false; resize(); if (reduce) requestAnimationFrame(frame);
    },
  };
}
