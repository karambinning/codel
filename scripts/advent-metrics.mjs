// Difficulty of each advent door, measured from its reference solution and target.
// Used by tests/advent.test.mjs and the audit table: node scripts/advent-metrics.mjs
import { ADVENT, getPuzzle } from '../public/js/puzzles.js';
import { renderRef, countChars } from '../public/js/engine.js';

const FEATS = [/\bfor\b|\bwhile\b|\.some\(|\.map\(|\.find\(/, /\b(sin|cos|atan2|tan)\b/, /\b(hypot|sqrt)\b/, /%/, /\[\[|\]\]|\[.*,.*\]/, /\babs\b/];
/** chars: reference code; area: cells; glyphs: distinct characters; ink: share of non-space cells;
 *  feats: techniques used (loops, trig, distance, repeats, tables, symmetry); score: one number to rank by. */
export function doorMetrics(p) {
  const pz = getPuzzle(`advent-2026-${String(p.n).padStart(2, '0')}`);
  const rows = renderRef(pz), cells = rows.join('');
  const chars = countChars(pz.src), area = pz.w * pz.h;
  const glyphs = new Set(cells.replace(/ /g, '')).size, ink = cells.replace(/ /g, '').length / cells.length;
  const feats = FEATS.filter((r) => r.test(pz.src)).length;
  const score = Math.round(chars + area / 4 + glyphs * 12 + feats * 25);
  return { n: p.n, title: p.title, w: pz.w, h: pz.h, chars, area, glyphs, ink: +ink.toFixed(2), feats, score };
}
export const allMetrics = () => ADVENT.map(doorMetrics);

if (process.argv[1]?.endsWith("advent-metrics.mjs")) {
  console.log('| door | title | size | ref chars | glyphs | techniques | score |\n|---|---|---|---|---|---|---|');
  for (const m of allMetrics()) console.log(`| ${m.n} | ${m.title} | ${m.w}x${m.h} | ${m.chars} | ${m.glyphs} | ${m.feats} | ${m.score} |`);
}
