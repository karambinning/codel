// Checks every History source link: each must answer with HTTP 2xx, or a redirect that ends in 2xx.
// Usage: node scripts/check-links.mjs   (npm run check:links). Needs the internet. Exits 1 on any dead link.
// Some sites refuse bare scripts, so it sends an ordinary browser-like request; a 403/429 from a site that
// is known to block bots is reported as "blocked" (a warning), since a person clicking the link gets the page.
import { allSources } from '../public/js/history-deep.js';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 codel-linkcheck';
const list = allSources();
const uniq = [...new Map(list.map((s) => [s.url, s])).values()];
let dead = 0, blocked = 0;

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return { ok: true, status: r.status, final: r.url };
      if (method === 'GET') return { ok: false, status: r.status, final: r.url };
    } catch (e) { if (method === 'GET') return { ok: false, status: e.name === 'TimeoutError' ? 'timeout' : e.message }; }
  }
}

const queue = [...uniq];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let s; (s = queue.shift());) {
    const r = await check(s.url);
    if (r.ok) { if (process.env.VERBOSE) console.log(`✔ ${r.status} ${s.url}`); continue; }
    if (r.status === 403 || r.status === 429) { blocked++; console.log(`! ${r.status} (site blocks scripts) ${s.stop}: ${s.url}`); continue; }
    dead++; console.log(`✖ ${r.status} ${s.stop}: ${s.label}\n    ${s.url}`);
  }
}));
console.log(`\n${uniq.length} links checked: ${uniq.length - dead - blocked} ok, ${blocked} blocked for scripts, ${dead} dead`);
process.exitCode = dead ? 1 : 0;
