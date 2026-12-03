// Zero-dependency local/self-host server (Node 22.5+). Serves /public and the API on SQLite.
//   node server.mjs            -> http://localhost:8787
// Production on Cloudflare Pages uses functions/ + D1 instead; same handler, same schema.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { openDb } from './api/sqlite-d1.js';
import { extname, join, normalize } from 'node:path';
import { handle } from './api/handler.js';

const PORT = +process.env.PORT || 8787;
const ROOT = join(import.meta.dirname, 'public');
const DB = openDb(process.env.DB_FILE || join(import.meta.dirname, 'codel.db'), join(import.meta.dirname, 'schema.sql'));
const env = { DB, ADMIN_KEY: process.env.ADMIN_KEY, IP_SALT: process.env.IP_SALT || 'dev', ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN };

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon' };

// Parse public/_headers (Cloudflare format) so local testing uses the real security headers.
const rules = [];
for (const line of readFileSync(join(ROOT, '_headers'), 'utf8').split('\n')) {
  if (!line.trim() || line.trim().startsWith('#')) continue;
  if (!/^\s/.test(line)) rules.push({ pat: line.trim(), set: {}, drop: [] });
  else { const t = line.trim(); if (t.startsWith('! ')) rules.at(-1).drop.push(t.slice(2).toLowerCase()); else { const i = t.indexOf(':'); rules.at(-1).set[t.slice(0, i).toLowerCase()] = t.slice(i + 1).trim(); } }
}
function headersFor(path) {
  const h = {};
  for (const r of rules) {
    const re = new RegExp('^' + r.pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    if (!re.test(path)) continue;
    for (const d of r.drop) delete h[d];
    Object.assign(h, r.set);
  }
  return h;
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const headers = { ...req.headers, 'cf-connecting-ip': req.socket.remoteAddress };
    const r = await handle(new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  let file = join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); }
  catch { if (!extname(file)) file += '.html'; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', ...headersFor(url.pathname) });
    res.end(data);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('404'); }
}).listen(PORT, () => console.log(`Codel running at http://localhost:${PORT}`));
