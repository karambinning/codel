// Minimal Cloudflare D1-compatible wrapper around node:sqlite (local dev, tests, self-hosting).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function openDb(file, schemaPath) {
  const sqlite = new DatabaseSync(file);
  sqlite.exec(readFileSync(schemaPath, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    run: async () => { const r = sqlite.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
}
