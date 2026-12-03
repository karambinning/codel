// Renders video/film.html to codel-advent-promo.mp4.
// node video/render.mjs                → full film (30fps, with soundtrack)
// node video/render.mjs stills 1 3.5 … → PNG stills at those times into video/stills/
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const PORT = 8790, CDP = 9334, FPS = 30;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  try {
    const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT)) throw 0;
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(PORT);

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=/private/tmp/claude-502/film-profile-${Date.now()}`, '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let info;
for (let i = 0; i < 60; i++) { try { info = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(info.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') console.error('PAGE ERROR', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled') console.log('page:', m.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result.result.value;
};
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/video/film.html?v=${Date.now()}` });
for (let i = 0; i < 100 && !(await ev('!!window.filmReady').catch(() => false)); i++) await sleep(100);
await ev('document.fonts.ready.then(() => true)');

const frame = async (t, type = 'jpeg') => {
  const url = await ev(`renderAt(${t}).then(() => document.getElementById('c').toDataURL('image/${type}', .93))`);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};

const args = process.argv.slice(2);
try {
  if (args[0] === 'stills') {
    await mkdir(join(HERE, 'stills'), { recursive: true });
    for (const t of args.slice(1)) { await writeFile(join(HERE, 'stills', `t${(+t).toFixed(2)}.png`), await frame(+t, 'png')); console.log('still', t); }
  } else {
    const DUR = await ev('FILM.DUR'), wav = join(HERE, 'stills', 'soundtrack.wav');
    await mkdir(join(HERE, 'stills'), { recursive: true });
    await writeFile(wav, Buffer.from(await ev('renderAudio()'), 'base64'));
    console.log('audio done');
    const out = join(HERE, 'codel-advent-promo.mp4');
    const ff = spawn('/opt/homebrew/bin/ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
    const n = Math.round(DUR * FPS), t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await frame(i / FPS);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log('wrote', out);
  }
} finally { ws.close(); chrome.kill(); server.close(); }
