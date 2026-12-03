import { ADVENT, STANDARD, getPuzzle } from '../public/js/puzzles.js';
import { renderRef } from '../public/js/engine.js';
const which = process.argv[2] || 'advent';
const list = which === 'advent' ? ADVENT.map(p => getPuzzle(`advent-2026-${String(p.n).padStart(2,'0')}`))
  : Object.entries(STANDARD).flatMap(([t, a]) => a.map(p => ({...p, draw:(x,y,W,H)=>p.draw(x,y,W,H,'#+'), title:t+': '+p.title})));
for (const p of list) { console.log(`== ${p.label||''} ${p.title} (${p.w}x${p.h})`); console.log(renderRef(p).map(r=>'|'+r+'|').join('\n')); }
