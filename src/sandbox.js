// Codel live canvas host. Runs inside <iframe sandbox="allow-scripts"> (opaque origin).
// Player code never runs on this thread: it runs in a blob Worker that draws to an OffscreenCanvas,
// so a hung script is simply terminated and nothing else freezes.
'use strict';

/* ------------------------------------------------------------------ */
/*  The runtime that runs inside the Worker (stringified into a blob)  */
/* ------------------------------------------------------------------ */
function RUNTIME() {
  'use strict';
  // Keep a private handle on postMessage, then take it away from player code, so a piece can only talk to the
  // host through the API below (it cannot forge snapshots, statuses or flood the page).
  const pm = self.postMessage.bind(self);
  const post = (m) => pm(m);
  // Belt and braces: the page CSP already forbids all network. Remove the APIs anyway.
  const KILL = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'WebTransport', 'indexedDB',
    'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'RTCPeerConnection', 'Request', 'Response', 'postMessage', 'close'];
  for (const k of KILL) {
    for (let o = self; o; o = Object.getPrototypeOf(o)) { try { delete o[k]; } catch (e) { /* ignore */ } }
    try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (e) { /* ignore */ }
  }

  const MAXW = 160, MAXH = 90;
  let canvas = null, g = null, vw = 300, vh = 200, dpr = 1;
  let W = 64, H = 32, grid, fgs, pix, pctx, fgDef = '#00d4ff', bgCol = '#04080f';
  let ratio = 0.6, cw = 8, ch = 16, ox = 0, oy = 0, fontPx = 12;
  const FONT = (px) => `${px}px Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace`;
  const keys = new Set(), mouse = { x: -1, y: -1, down: false };
  let hooks = {}, t0 = 0, last = 0, frameCount = 0, alive = false, logs = 0;

  function alloc(w, h) {
    W = Math.max(8, Math.min(MAXW, Math.floor(w) || 64));
    H = Math.max(4, Math.min(MAXH, Math.floor(h) || 32));
    grid = Array.from({ length: H }, () => Array(W).fill(' '));
    fgs = Array.from({ length: H }, () => Array(W).fill(null));
    pix = new OffscreenCanvas(W * 8, H * 16);
    pctx = pix.getContext('2d');
    self.W = W; self.H = H; self.ctx = pctx; self.PW = pix.width; self.PH = pix.height;
    layout();
  }
  function layout() {
    if (!g) return;
    canvas.width = Math.max(1, Math.round(vw * dpr)); canvas.height = Math.max(1, Math.round(vh * dpr));
    g.font = FONT(100); ratio = g.measureText('M').width / 100 || 0.6;
    fontPx = Math.min(canvas.width / (W * ratio), canvas.height / (H * 1.2));
    cw = fontPx * ratio; ch = fontPx * 1.2;
    ox = Math.floor((canvas.width - cw * W) / 2); oy = Math.floor((canvas.height - ch * H) / 2);
  }
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const str = (c) => (c === null || c === undefined || c === false ? ' ' : String(c)[0] || ' ');

  /* ---------- player API ---------- */
  const api = {
    size(w, h) { alloc(w, h); },
    put(x, y, c = '#', fg) { x = Math.floor(x); y = Math.floor(y); if (inb(x, y)) { grid[y][x] = str(c); fgs[y][x] = fg || null; } },
    get(x, y) { x = Math.floor(x); y = Math.floor(y); return inb(x, y) ? grid[y][x] : ' '; },
    text(x, y, s, fg) { s = String(s); for (let i = 0; i < s.length; i++) api.put(x + i, y, s[i], fg); },
    fill(c = '#', fg) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { grid[y][x] = str(c); fgs[y][x] = fg || null; } },
    clear() { api.fill(' '); },
    cls() { api.fill(' '); pctx.clearRect(0, 0, pix.width, pix.height); },
    clearPixels() { pctx.clearRect(0, 0, pix.width, pix.height); },
    line(x0, y0, x1, y1, c = '#', fg) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy, n = 0;
      while (n++ < 4000) { api.put(x0, y0, c, fg); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    rect(x, y, w, h, c = '#', fg, filled = true) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (filled || !i || !j || i === w - 1 || j === h - 1) api.put(x + i, y + j, c, fg);
    },
    box(x, y, w, h, fg, title) {
      for (let i = 1; i < w - 1; i++) { api.put(x + i, y, '─', fg); api.put(x + i, y + h - 1, '─', fg); }
      for (let j = 1; j < h - 1; j++) { api.put(x, y + j, '│', fg); api.put(x + w - 1, y + j, '│', fg); }
      api.put(x, y, '┌', fg); api.put(x + w - 1, y, '┐', fg); api.put(x, y + h - 1, '└', fg); api.put(x + w - 1, y + h - 1, '┘', fg);
      if (title) api.text(x + 2, y, `[ ${title} ]`, fg);
    },
    circle(cx, cy, r, c = '#', fg, filled = false) {
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - 2 * r - 2); x <= cx + 2 * r + 2; x++) {
        const d = Math.hypot((x - cx) / 2, y - cy);
        if (filled ? d <= r : Math.abs(d - r) < 0.5) api.put(x, y, c, fg);
      }
    },
    color(c) { fgDef = String(c); },
    background(c) { bgCol = String(c); },
    hsl: (h, s = 100, l = 55) => `hsl(${h},${s}%,${l}%)`,
    rgb: (r, gg, b) => `rgb(${r},${gg},${b})`,
    rand: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
    rnd: (n) => Math.floor(Math.random() * n),
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    noise(x, y = 0) { // smooth value noise, 0..1
      const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
    key(k) { k = String(k); const m = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', space: ' ' }; return keys.has(m[k.toLowerCase()] || k.toLowerCase()); },
    beep(freq = 440, ms = 80, type = 'square', vol = 0.05) { post({ type: 'beep', freq, ms, wave: type, vol }); },
    log(...a) { if (logs++ < 200) post({ type: 'log', text: a.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' ').slice(0, 300) }); },
    keys, mouse,
  };
  api.print = api.log;
  Object.assign(self, api);
  for (const m of ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'atan', 'atan2', 'hypot', 'sign', 'pow', 'exp', 'log2', 'log10', 'random', 'PI', 'trunc']) self[m] = Math[m];
  self.TAU = Math.PI * 2;

  /* ---------- render ---------- */
  function render() {
    g.fillStyle = bgCol; g.fillRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(pix, ox, oy, cw * W, ch * H);
    g.font = FONT(fontPx); g.textBaseline = 'top';
    const dy = ch * 0.08;
    for (let y = 0; y < H; y++) {
      const row = grid[y], col = fgs[y];
      let x = 0;
      while (x < W) {
        if (row[x] === ' ') { x++; continue; }
        const c = col[x] || fgDef; let s = '', x0 = x;
        while (x < W && row[x] !== ' ' && (col[x] || fgDef) === c) s += row[x++];
        g.fillStyle = c; g.fillText(s, ox + x0 * cw, oy + y * ch + dy);
      }
    }
  }

  function tick() {
    if (!alive) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000; self.t = t; self.frameCount = frameCount++;
    try {
      if (hooks.frame) hooks.frame(t, dt);
      if (hooks.draw) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const v = hooks.draw(x, y, t);
          if (v === undefined) continue;
          if (Array.isArray(v)) { grid[y][x] = str(v[0]); fgs[y][x] = v[1] || null; } else { grid[y][x] = str(v); fgs[y][x] = null; }
        }
      }
      render();
    } catch (e) { alive = false; post({ type: 'error', text: String((e && e.message) || e) }); render(); return; }
    post({ type: 'hb' });
    const still = !hooks.frame && hooks.draw && hooks.draw.length < 3 && frameCount > 1;
    if (still) { post({ type: 'still' }); return; } // static picture: stop looping, save battery
    schedule();
  }
  const schedule = () => (self.requestAnimationFrame ? self.requestAnimationFrame(tick) : setTimeout(tick, 16));

  const cell = (px, py) => ({ x: Math.floor((px * dpr - ox) / cw), y: Math.floor((py * dpr - oy) / ch) });
  const call = (f, ...a) => { if (!f) return; try { f(...a); } catch (e) { alive = false; post({ type: 'error', text: String(e.message || e) }); } };

  self.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'init') { canvas = m.canvas; g = canvas.getContext('2d'); vw = m.vw; vh = m.vh; dpr = m.dpr; }
    else if (m.type === 'resize') { vw = m.vw; vh = m.vh; dpr = m.dpr; layout(); if (!alive && grid) render(); }
    else if (m.type === 'run') {
      alloc(m.w, m.h);
      try {
        const src = `${m.code}\n;return { setup: typeof setup === 'function' ? setup : undefined, draw: typeof draw === 'function' ? draw : undefined,
          frame: typeof frame === 'function' ? frame : (typeof update === 'function' ? update : undefined),
          keydown: typeof keydown === 'function' ? keydown : undefined, keyup: typeof keyup === 'function' ? keyup : undefined,
          click: typeof click === 'function' ? click : undefined, move: typeof move === 'function' ? move : undefined };`;
        hooks = new Function(src)() || {};
        if (hooks.setup) hooks.setup();
      } catch (err) { post({ type: 'error', text: String((err && err.message) || err) }); render(); return; }
      post({ type: 'size', w: W, h: H });
      alive = true; t0 = last = performance.now(); frameCount = 0; schedule();
    }
    else if (m.type === 'key') {
      const k = m.key.length === 1 ? m.key.toLowerCase() : m.key.toLowerCase();
      if (m.down) { keys.add(k); call(hooks.keydown, m.key); } else { keys.delete(k); call(hooks.keyup, m.key); }
    }
    else if (m.type === 'pointer') {
      const c = cell(m.x, m.y); mouse.x = c.x; mouse.y = c.y; mouse.px = (c.x / W) * (pix ? pix.width : 0);
      if (m.kind === 'down') { mouse.down = true; call(hooks.click, c.x, c.y); }
      else if (m.kind === 'up') mouse.down = false;
      else call(hooks.move, c.x, c.y);
    }
    else if (m.type === 'snap') {
      // An ASCII snapshot for the gallery: grid characters, plus the pixel layer turned into a shading ramp.
      const RAMP = ' .:-=+*#%@';
      let data = null;
      try { data = pctx.getImageData(0, 0, pix.width, pix.height).data; } catch (err) { data = null; }
      const BOX = { '─': '-', '│': '|', '┌': '+', '┐': '+', '└': '+', '┘': '+', '█': '#', '▓': '#', '▒': '+', '░': '.' };
      const rows = [];
      for (let y = 0; y < H; y++) {
        let r = '';
        for (let x = 0; x < W; x++) {
          let c = grid[y][x];
          if (c !== ' ') { const n = c.charCodeAt(0); r += n >= 32 && n <= 126 ? c : (BOX[c] || '#'); continue; }
          if (data) {
            let sum = 0, a = 0;
            for (let j = 2; j < 16; j += 4) for (let i = 1; i < 8; i += 3) {
              const p = ((y * 16 + j) * pix.width + x * 8 + i) * 4;
              sum += (data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11) * (data[p + 3] / 255); a++;
            }
            c = RAMP[Math.min(9, Math.floor((sum / a / 255) * 10))];
          }
          r += c;
        }
        rows.push(r);
      }
      post({ type: 'snap', rows, w: W, h: H });
    }
  };
}

/* ------------------------------------------------------------------ */
/*  Host: owns the canvas, input, sound and the watchdog               */
/* ------------------------------------------------------------------ */
(function host() {
  const stage = document.getElementById('stage');
  const toParent = (m) => parent.postMessage(m, '*');
  const blobUrl = URL.createObjectURL(new Blob([`(${RUNTIME.toString()})()`], { type: 'text/javascript' }));
  let worker = null, canvas = null, lastHb = 0, running = false, audio = null;

  function stop(reason) {
    if (worker) { worker.terminate(); worker = null; }
    running = false;
    if (reason) toParent({ type: 'status', state: reason });
  }

  function start(code, w, h) {
    stop();
    canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    stage.replaceChildren(canvas);
    if (!canvas.transferControlToOffscreen) { toParent({ type: 'error', text: 'This browser is too old for the live canvas (needs OffscreenCanvas).' }); return; }
    const off = canvas.transferControlToOffscreen();
    worker = new Worker(blobUrl);
    let logWin = 0, logN = 0;
    const clip = (v) => String(v).slice(0, 300);
    worker.onmessage = (e) => {
      // Only known messages, with clamped fields, ever reach the page.
      const m = e.data || {};
      if (m.type === 'hb') lastHb = performance.now();
      else if (m.type === 'still') { running = false; toParent({ type: 'status', state: 'done' }); }
      else if (m.type === 'beep') beep(m);
      else if (m.type === 'error') { running = false; toParent({ type: 'error', text: clip(m.text) }); }
      else if (m.type === 'log') {
        const now = performance.now();
        if (now - logWin > 1000) { logWin = now; logN = 0; }
        if (++logN <= 30) toParent({ type: 'log', text: clip(m.text) });
      }
      else if (m.type === 'size') toParent({ type: 'size', w: Math.max(8, Math.min(160, m.w | 0)), h: Math.max(4, Math.min(90, m.h | 0)) });
      else if (m.type === 'snap') {
        const w = Math.max(8, Math.min(160, m.w | 0)), h = Math.max(4, Math.min(90, m.h | 0));
        const rows = Array.isArray(m.rows) && m.rows.length === h ? m.rows.map((r) => String(r).slice(0, w).padEnd(w).replace(/[^\x20-\x7e]/g, '#')) : null;
        toParent({ type: 'snap', w, h, rows });
      }
    };
    worker.onerror = (e) => { e.preventDefault(); running = false; toParent({ type: 'error', text: e.message || 'script error' }); };
    worker.postMessage({ type: 'init', canvas: off, vw: innerWidth, vh: innerHeight, dpr: Math.min(2, devicePixelRatio || 1) }, [off]);
    worker.postMessage({ type: 'run', code, w, h });
    running = true; lastHb = performance.now() + 1500; // allow a slow setup()
    toParent({ type: 'status', state: 'running' });
    bindInput();
  }

  function bindInput() {
    const send = (m) => worker && worker.postMessage(m);
    const pt = (kind) => (e) => {
      if (kind === 'down') { canvas.focus(); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); unlockAudio(); }
      const r = canvas.getBoundingClientRect();
      send({ type: 'pointer', kind, x: e.clientX - r.left, y: e.clientY - r.top });
    };
    canvas.addEventListener('pointerdown', pt('down'));
    canvas.addEventListener('pointermove', pt('move'));
    canvas.addEventListener('pointerup', pt('up'));
  }
  const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab']);
  addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.key)) e.preventDefault();
    if (!e.repeat && worker) worker.postMessage({ type: 'key', down: true, key: e.key });
  });
  addEventListener('keyup', (e) => { if (worker) worker.postMessage({ type: 'key', down: false, key: e.key }); });
  addEventListener('resize', () => worker && worker.postMessage({ type: 'resize', vw: innerWidth, vh: innerHeight, dpr: Math.min(2, devicePixelRatio || 1) }));

  function unlockAudio() {
    try { audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; }
  }
  function beep({ freq, ms, wave, vol }) {
    if (!audio) return;
    try {
      const o = audio.createOscillator(), gn = audio.createGain();
      o.type = ['sine', 'square', 'sawtooth', 'triangle'].includes(wave) ? wave : 'square';
      o.frequency.value = Math.max(20, Math.min(8000, +freq || 440));
      gn.gain.value = Math.max(0, Math.min(0.3, +vol || 0.05));
      o.connect(gn).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + Math.max(0.01, Math.min(2, (+ms || 80) / 1000)));
    } catch (e) { /* ignore */ }
  }

  // watchdog: a script that stops answering for 2.5s is terminated
  setInterval(() => {
    if (running && !document.hidden && performance.now() - lastHb > 2500) { stop('hung'); toParent({ type: 'error', text: 'stopped: the script stopped responding (infinite loop?)' }); }
  }, 500);
  document.addEventListener('visibilitychange', () => { lastHb = performance.now(); });

  addEventListener('message', (e) => {
    if (e.source !== parent) return;
    const m = e.data || {};
    if (m.type === 'run') start(String(m.code || '').slice(0, 20000), m.w, m.h);
    else if (m.type === 'stop') stop('stopped');
    else if (m.type === 'snap') { if (worker) worker.postMessage({ type: 'snap' }); else toParent({ type: 'snap', rows: null }); }
    else if (m.type === 'focus') canvas && canvas.focus();
  });
  toParent({ type: 'ready' });
})();
