// Writes every advent target to JSON for the marketing image/video generator.
import { ADVENT, getPuzzle } from '../public/js/puzzles.js';
import { renderRef } from '../public/js/engine.js';
const out = ADVENT.map((p) => { const z = getPuzzle(`advent-2026-${String(p.n).padStart(2, '0')}`); return { n: p.n, title: p.title, icon: p.icon, w: z.w, h: z.h, rows: renderRef(z) }; });
process.stdout.write(JSON.stringify(out));
