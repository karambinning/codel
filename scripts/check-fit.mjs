// One screen, no scroll: opens every main view at common screen sizes in headless Chrome and reports
// anything that needs scrolling (the page itself, the main area, or any panel inside it).
// Usage: node scripts/check-fit.mjs [base url] (default http://localhost:8790, start it with `npm run dev`)
// Chrome: set CHROME=/path/to/chrome, otherwise Google Chrome or Playwright's headless shell is used.
// No dependencies: talks to Chrome over the DevTools protocol with Node's built-in WebSocket.
// Exits 1 if anything outside the long-form exemptions overflows.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, mkdtempSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';

const BASE = (process.argv[2] || 'http://localhost:8790').replace(/\/$/, '');
const SIZES = [[375, 667], [390, 844], [768, 1024], [720, 900], [1000, 800], [1280, 720], [1280, 800], [1366, 768], [1440, 900], [1536, 864], [1920, 1080]];
// Views that should fit on one screen (both editions: advent home and classic). Privacy and terms are long-form and exempt.
const VIEWS = (process.env.VIEWS || '/,/classic,/learn,/studio,/gallery,/stats,/history,/zen,/shop,/profile,/versus,/campaign,/play/daily-2026-12-07-1,/play/daily-2026-12-07-4,/play/advent-2026-07,/art/f-matrix')
  .split(',');
const SLACK = 2; // px of rounding we ignore

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (existsSync(mac)) return mac;
  const pw = join(homedir(), 'Library/Caches/ms-playwright');
  if (existsSync(pw)) for (const d of readdirSync(pw).filter((d) => d.startsWith('chromium_headless_shell')).sort().reverse()) {
    for (const sub of readdirSync(join(pw, d))) { const p = join(pw, d, sub, 'chrome-headless-shell'); if (existsSync(p)) return p; }
  }
  for (const p of ['/usr/bin/chromium', '/usr/bin/google-chrome']) if (existsSync(p)) return p;
  throw new Error('no Chrome found: set CHROME=/path/to/chrome');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(findChrome(), ['--headless=new', `--remote-debugging-port=${port}`, '--mute-audio', '--no-first-run',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'fit-'))}`, 'about:blank'], { stdio: 'ignore' });

let ws, seq = 0; const waiting = new Map();
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = ++seq; waiting.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId }));
});

// Runs inside the page: lists everything that scrolls.
const MEASURE = `(() => {
  const out = [], vh = innerHeight, vw = innerWidth, S = ${SLACK};
  const se = document.scrollingElement;
  if (se.scrollHeight > vh + S) out.push('page +' + (se.scrollHeight - vh) + 'px tall');
  if (se.scrollWidth > se.clientWidth + S) out.push('page +' + (se.scrollWidth - se.clientWidth) + 'px wide');
  if (document.body.scrollWidth > document.body.clientWidth + S) out.push('body +' + (document.body.scrollWidth - document.body.clientWidth) + 'px wide');
  // top nav: every tab shown in full, or folded into the menu
  const nav = document.getElementById('mainNav'), bar = document.querySelector('.bar');
  if (nav && nav.offsetParent && nav.scrollWidth > nav.clientWidth + 1) out.push('nav tabs cut off by ' + (nav.scrollWidth - nav.clientWidth) + 'px');
  if (bar && bar.scrollWidth > bar.clientWidth + 1) out.push('top bar +' + (bar.scrollWidth - bar.clientWidth) + 'px wide');
  if (nav && nav.offsetParent) for (const a of nav.children) { const r = a.getBoundingClientRect(); if (a.offsetParent && (r.right > vw + 1 || r.left < -1)) { out.push('nav tab off screen: ' + a.textContent.trim()); break; } }
  // windows and buttons that run off the right edge (main clips them, so they'd be cut off rather than scroll)
  for (const el of document.querySelectorAll('main .win, main .abtn, main .tabstrip, main .hvnode, main .hvcard')) {
    const r = el.getBoundingClientRect();
    if (el.offsetParent && r.width && r.right > vw + S && !el.closest('.pgoff,.zenpanel.gone')) { out.push((el.className || '').toString().split(' ').slice(0, 2).join('.') + ' cut off ' + Math.round(r.right - vw) + 'px at the right'); break; }
  }
  for (const el of document.querySelectorAll('main, main *')) {
    if (!el.offsetParent && el.tagName !== 'MAIN') continue;
    const cs = getComputedStyle(el);
    // code editors and console logs are meant to scroll as they fill; everything else must fit
    if (el.tagName === 'TEXTAREA' || el.classList.contains('stdout') || el.closest('dialog,[hidden],.cm,.editor')) continue;
    const scrollsY = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + S;
    const clipsY = cs.overflowY === 'hidden' && el.tagName === 'MAIN' && el.scrollHeight > el.clientHeight + S;
    if (scrollsY || clipsY) {
      const name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : '');
      out.push(name + ' +' + (el.scrollHeight - el.clientHeight) + 'px' + (clipsY ? ' (cut off)' : ''));
    }
  }
  if (out.length && ${!!process.env.DUMP}) {
    const pg = document.querySelector('main .page') || document.querySelector('main');
    out.push('parts: ' + [...pg.children].map((c) => (c.className || c.tagName).toString().split(' ').slice(0, 2).join('.') + '=' + Math.round(c.getBoundingClientRect().height)).join(', '));
  }
  return out;
})()`;

try {
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { await sleep(150); try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch (e) { /* not up yet */ } }
  if (!ver) throw new Error('Chrome did not start');
  ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); const w = waiting.get(d.id); if (w) { waiting.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result); } };
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  await S('Page.enable'); await S('Runtime.enable');
  // music off before any page script runs (standing rule: every tab we drive is muted)
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { const k='codel:v1', s=JSON.parse(localStorage.getItem(k)||'{}'); s.music=0; localStorage.setItem(k, JSON.stringify(s)); } catch (e) {}` });
  let bad = 0;
  for (const [w, h] of SIZES) {
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    for (const v of VIEWS) {
      await S('Page.navigate', { url: `${BASE}/#${v}` });
      await sleep(900);
      await S('Runtime.evaluate', { expression: 'location.reload()' }); // fresh layout at this size
      await sleep(1100);
      // wait for anything still loading (gallery, boards) so we measure the finished page
      for (let i = 0; i < 30; i++) {
        const busy = (await S('Runtime.evaluate', { expression: `!!document.querySelector('main .loading')`, returnByValue: true })).result.value;
        if (!busy) break; await sleep(200);
        if (i === 29) console.log(`  (${w}x${h} ${v} still loading after 6s)`);
      }
      await sleep(300);
      const r = (await S('Runtime.evaluate', { expression: MEASURE, returnByValue: true })).result.value || ['(could not measure)'];
      if (r.length) { bad++; console.log(`✖ ${w}x${h} ${v}: ${r.join('; ')}`); }
      else if (process.env.VERBOSE) console.log(`✔ ${w}x${h} ${v}`);
    }
  }
  console.log(bad ? `\n${bad} view/size pairs need scrolling` : `\nall ${SIZES.length * VIEWS.length} view/size pairs fit on one screen`);
  process.exitCode = bad ? 1 : 0;
} catch (e) { console.error(e.message); process.exitCode = 2; }
finally { try { ws && ws.close(); } catch (e) { /* ignore */ } chrome.kill(); }
