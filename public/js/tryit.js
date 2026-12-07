// History "try it" toys: one small hands-on piece per stop, written from scratch for Codel.
// Each toy is make(root, ctx) -> stop(). ctx: { reduce, runCode }. No network, no storage, no eval of page code
// (the JavaScript toy runs player code in the same locked worker the puzzles use).
import { h } from './ui.js?v=20261207zi';

const pre = (cls = '') => h('pre', { class: `tpre ${cls}` });
const b = (label, on, title) => h('button', { type: 'button', class: 'abtn small', title: title || null, onclick: on }, h('span', { class: 'bb', text: '[' }), h('span', { class: 'bl', text: label }), h('span', { class: 'bb', text: ']' }));
const row = (...k) => h('div', { class: 'trow2' }, ...k);
const note = (t) => h('p', { class: 'tnote', text: t });
const say = (el, t) => { el.textContent = t; };
/** setInterval that pauses while the tab is hidden; returns stop. */
function tick(fn, ms) { const id = setInterval(() => { if (!document.hidden) fn(); }, ms); return () => clearInterval(id); }

/* 1804 · Jacquard: punch the card, watch the cloth */
function loom(root) {
  const W = 16, H = 6, card = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x + y) % 4 === 0));
  const grid = h('div', { class: 'tcard', role: 'grid', 'aria-label': 'punched card: 6 rows of 16 holes' });
  const cloth = pre('cloth');
  const draw = () => {
    grid.replaceChildren(...card.map((r, y) => h('div', { role: 'row', class: 'tcrow' }, ...r.map((on, x) => h('button', {
      type: 'button', role: 'gridcell', class: `thole ${on ? 'on' : ''}`, 'aria-pressed': String(on), 'aria-label': `row ${y + 1} hole ${x + 1}`,
      text: on ? 'o' : '.', onclick: () => { card[y][x] = !card[y][x]; draw(); },
    })))));
    // each card row lifts the threads with a hole; the cloth repeats the card, mirrored, like a woven border
    const lines = [];
    for (let i = 0; i < 12; i++) { const r = card[i % H]; lines.push([...r, ...r.slice().reverse()].map((on) => (on ? '█' : '░')).join('')); }
    say(cloth, lines.join('\n'));
  };
  draw();
  root.append(note('Click holes to punch or fill them. Each row of the card lifts the threads where there is a hole: that is one row of cloth.'), grid, cloth,
    row(b('stripes', () => { card.forEach((r, y) => r.fill(y % 2 === 0)); draw(); }), b('diamond', () => { card.forEach((r, y) => r.forEach((_, x) => { r[x] = Math.abs((x % 8) - 4) === Math.abs(y - 3) || Math.abs((x % 8) - 4) + Math.abs(y - 3) === 0; })); draw(); }), b('clear', () => { card.forEach((r) => r.fill(false)); draw(); })));
  return () => {};
}

/* 1822 · Babbage: the difference engine adds its way to a table of squares-plus */
function engine(root) {
  let n = 0, cols = [41, 2, 2]; // f(x) = x^2 + x + 41, first difference 2, second difference 2
  const out = pre(), log = [];
  const show = () => say(out, ['  x   f(x)   Δ1   Δ2', ...log.slice(-8)].join('\n'));
  const crank = () => {
    log.push(`${String(n).padStart(3)} ${String(cols[0]).padStart(6)} ${String(cols[1]).padStart(4)} ${String(cols[2]).padStart(4)}`);
    cols = [cols[0] + cols[1], cols[1] + cols[2], cols[2]]; n++; show();
  };
  show();
  root.append(note('No multiplying: each turn of the crank only ADDS each column to the one on its left. The table for x² + x + 41 falls out.'), out,
    row(b('turn the crank', crank), b('reset', () => { n = 0; cols = [41, 2, 2]; log.length = 0; show(); })));
  return () => {};
}

/* 1843 · Lovelace: step through a Note G style program for Bernoulli numbers */
function noteg(root) {
  // B0..B8 by the recurrence sum_{k<m} C(m+1,k) B_k = -(m+1) B_m, shown one operation at a time
  const fr = (p, q = 1) => { const g = (a, c) => (c ? g(c, a % c) : Math.abs(a)); const d = g(p, q) * Math.sign(q); return [p / d, q / d]; };
  const add = (a, c) => fr(a[0] * c[1] + c[0] * a[1], a[1] * c[1]), mul = (a, k) => fr(a[0] * k, a[1]);
  const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i; return r; };
  const steps = [], B = [fr(1)];
  for (let m = 1; m <= 8; m++) {
    let s = fr(0);
    for (let k = 0; k < m; k++) { s = add(s, mul(B[k], C(m + 1, k))); steps.push(`V${m}: add C(${m + 1},${k}) × B${k}  → ${s[0]}/${s[1]}`); }
    B.push(fr(-s[0], s[1] * (m + 1))); steps.push(`B${m} = −sum / ${m + 1} = ${B[m][0]}/${B[m][1]}`);
  }
  let i = 0;
  const out = pre(), res = h('div', { class: 'tnote' });
  const show = () => { say(out, steps.slice(Math.max(0, i - 7), i).join('\n') || '(press step)'); say(res, `operation ${i} of ${steps.length}`); };
  show();
  root.append(note('Ada wrote her program as a table of operations on numbered variables. Step through the same idea: every Bernoulli number is built from the ones before.'), out, res,
    row(b('step', () => { if (i < steps.length) i++; show(); }), b('×10', () => { i = Math.min(steps.length, i + 10); show(); }), b('reset', () => { i = 0; show(); })));
  return () => {};
}

/* 1844 · Morse: type, see dots and dashes */
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
function morse(root) {
  const inp = h('input', { class: 'zin', value: 'what hath god wrought', maxlength: 40, 'aria-label': 'Message to send in Morse code', spellcheck: 'false' });
  const out = pre('wrap');
  const go = () => say(out, inp.value.toLowerCase().split('').map((c) => (c === ' ' ? '/' : MORSE[c] || '')).filter(Boolean).join(' ').replace(/\./g, '•').replace(/-/g, '—'));
  inp.addEventListener('input', go); go();
  root.append(note('Two signals, short and long, are enough to send any message down a wire. Type below.'), inp, out);
  return () => {};
}

/* 1854 · Boole: switches and gates */
function logic(root) {
  const s = { A: true, B: false };
  const out = pre();
  const sw = (k) => { const el = b(`${k} = ${s[k] ? 1 : 0}`, () => { s[k] = !s[k]; el.querySelector('.bl').textContent = `${k} = ${s[k] ? 1 : 0}`; show(); }); return el; };
  const lamp = (v) => (v ? '●' : '○');
  const show = () => {
    const { A, B } = s;
    say(out, [`A AND B   ${lamp(A && B)}`, `A OR  B   ${lamp(A || B)}`, `A XOR B   ${lamp(A !== B)}`, `NOT A     ${lamp(!A)}`, `A NAND B  ${lamp(!(A && B))}`].join('\n'));
  };
  show();
  root.append(note('True and false, 1 and 0, with AND, OR and NOT. A century later these became the switches inside every chip. Flip A and B.'), row(sw('A'), sw('B')), out);
  return () => {};
}

/* 1890 · Hollerith: punch census cards, the machine counts */
function census(root) {
  const cats = ['under 20', '20-39', '40-59', '60+'], count = [0, 0, 0, 0];
  const out = pre();
  const show = () => say(out, cats.map((c, i) => `${c.padEnd(9)} ${'▮'.repeat(count[i])}${' '.repeat(Math.max(0, 20 - count[i]))} ${count[i]}`).join('\n'));
  show();
  root.append(note('Each person became a card with a hole in the right place. Pins dropped through the holes and moved the dials. Punch some cards:'),
    row(...cats.map((c, i) => b(c, () => { count[i] = Math.min(20, count[i] + 1); show(); }))), out,
    row(b('random 10', () => { for (let k = 0; k < 10; k++) { const i = Math.floor(Math.random() * 4); count[i] = Math.min(20, count[i] + 1); } show(); }), b('reset', () => { count.fill(0); show(); })));
  return () => {};
}

/* 1936 · Turing: a machine that adds one to a binary number */
function turing(root) {
  let tape, head, state, steps, stop = () => {};
  const out = pre(), st = h('div', { class: 'tnote' });
  const reset = () => { tape = ' 1011 '.split(''); head = 4; state = 'carry'; steps = 0; show(); };
  // rules: in carry, 1 -> write 0 move left; 0 or blank -> write 1, halt
  const step = () => {
    if (state === 'halt') return;
    const c = tape[head];
    if (c === '1') { tape[head] = '0'; head--; if (head < 0) { tape.unshift(' '); head = 0; } } else { tape[head] = '1'; state = 'halt'; }
    steps++; show();
  };
  const show = () => {
    say(out, `${tape.join('')}\n${' '.repeat(head)}▲\n${' '.repeat(head)}${state}`);
    say(st, `${state === 'halt' ? 'halted' : 'running'} after ${steps} steps · rule: read 1 → write 0, move left · read 0 or blank → write 1, halt`);
  };
  reset();
  root.append(note('A tape, a head and two rules. This machine adds 1 to the binary number on its tape. Step it, or run it on a bigger number.'), out, st,
    row(b('step', step), b('run', () => { stop(); stop = tick(() => { step(); if (state === 'halt') stop(); }, 300); }), b('new number', () => { stop(); tape = (' ' + (Math.floor(Math.random() * 60) + 4).toString(2) + ' ').split(''); head = tape.length - 2; state = 'carry'; steps = 0; show(); }), b('reset', () => { stop(); reset(); })));
  return () => stop();
}

/* 1945 · ENIAC: wire the units in the right order */
function eniac(root) {
  const units = ['INPUT', 'MULTIPLY', 'ADD', 'PRINT'], want = ['INPUT', 'MULTIPLY', 'ADD', 'PRINT'];
  let wires = [];
  const out = pre(), st = h('div', { class: 'tnote' });
  const show = () => {
    const chain = wires.length ? wires.join(' ══▶ ') : '(no cables yet)';
    say(out, `[${units.map((u) => (wires.includes(u) ? '█' : '░')).join('] [')}]\n${chain}`);
    if (wires.length === 4) say(st, wires.every((w, i) => w === want[i]) ? 'it runs: 7 × 6 + 0.5 = 42.5 · the shell lands 42.5 m away' : 'sparks! the order is wrong: input, multiply, add, print');
    else say(st, `plug ${4 - wires.length} more cable${wires.length === 3 ? '' : 's'}`);
  };
  show();
  root.append(note('There was no keyboard: the six programmers planned on paper, then wired units together by hand. Plug the cables in order to compute one point of a firing table.'),
    row(...units.map((u) => b(u, () => { if (!wires.includes(u) && wires.length < 4) wires.push(u); show(); }))), out, st, row(b('unplug all', () => { wires = []; show(); })));
  return () => {};
}

/* 1948 · Shannon: eight bits make a byte */
function bits(root) {
  const v = [0, 1, 0, 0, 0, 0, 0, 1];
  const r = h('div', { class: 'trow2' }), out = pre();
  const show = () => {
    r.replaceChildren(...v.map((x, i) => b(String(x), () => { v[i] = 1 - v[i]; show(); }, `bit worth ${2 ** (7 - i)}`)));
    const n = parseInt(v.join(''), 2);
    say(out, `${v.join('')} = ${n}${n >= 32 && n < 127 ? ` = '${String.fromCharCode(n)}'` : ''}`);
  };
  show();
  root.append(note('Claude Shannon measured information in bits: yes or no. Eight of them make 256 possibilities, enough for a letter. Flip the bits.'), r, out);
  return () => {};
}

/* 1952 · Hopper: words in, machine steps out */
function compiler(root) {
  const inp = h('input', { class: 'zin', value: 'ADD 7 TO TOTAL', maxlength: 32, spellcheck: 'false', 'aria-label': 'A statement to compile' });
  const out = pre();
  const go = () => {
    const m = /^\s*(ADD|SUBTRACT|MULTIPLY)\s+(\w+)\s+(TO|FROM|BY)\s+(\w+)\s*$/i.exec(inp.value);
    if (!m) return say(out, 'try: ADD 7 TO TOTAL · SUBTRACT 2 FROM X · MULTIPLY PRICE BY 3');
    const op = { add: 'ADD', subtract: 'SUB', multiply: 'MUL' }[m[1].toLowerCase()];
    say(out, [`LOAD  R1, ${m[4].toUpperCase()}`, `LOAD  R2, ${m[2].toUpperCase()}`, `${op.padEnd(5)} R1, R2`, `STORE R1, ${m[4].toUpperCase()}`].join('\n'));
  };
  inp.addEventListener('input', go); go();
  root.append(note('Grace Hopper\'s idea: write something close to English and let a program translate it into machine steps. Type a statement.'), inp, out);
  return () => {};
}

/* 1957 · FORTRAN: a DO loop */
function fortran(root) {
  const n = h('input', { class: 'zin', type: 'number', min: 1, max: 12, value: 5, 'aria-label': 'Loop to N' });
  const out = pre();
  const go = () => { const N = Math.max(1, Math.min(12, +n.value || 1)); const l = [`      DO 10 I = 1, ${N}`, `   10 PRINT *, I, I*I`, '']; for (let i = 1; i <= N; i++) l.push(`${String(i).padStart(4)}${String(i * i).padStart(6)}`); say(out, l.join('\n')); };
  n.addEventListener('input', go); go();
  root.append(note('Scientists could finally write a loop like a formula. Change N:'), n, out);
  return () => {};
}

/* 1958 · LISP: watch an expression reduce */
function lisp(root) {
  const steps = ['(+ 1 (* 2 (- 9 4)))', '(+ 1 (* 2 5))', '(+ 1 10)', '11'];
  let i = 0;
  const out = pre();
  const show = () => say(out, steps.slice(0, i + 1).map((s, k) => `${k ? '→ ' : '  '}${s}`).join('\n'));
  show();
  root.append(note('In LISP everything is a list, and the innermost list is worked out first. Reduce it one step at a time:'), out,
    row(b('reduce', () => { if (i < steps.length - 1) i++; show(); }), b('reset', () => { i = 0; show(); })));
  return () => {};
}

/* 1962 · Spacewar!: a ship falling round a star */
function spacewar(root, { reduce }) {
  const W = 41, H = 15, s = { x: 30, y: 7, vx: 0, vy: 0.55 };
  const out = pre('field');
  let trail = [];
  const draw = () => {
    const g = Array.from({ length: H }, () => Array(W).fill(' '));
    trail.forEach(([x, y]) => { if (g[y]?.[x] !== undefined) g[y][x] = '.'; });
    g[7][20] = '*';
    const X = Math.round(s.x), Y = Math.round(s.y);
    if (g[Y]?.[X] !== undefined) g[Y][X] = 'A';
    say(out, g.map((r) => r.join('')).join('\n'));
  };
  const step = () => {
    const dx = 20 - s.x, dy = (7 - s.y) * 2, d = Math.max(1.5, Math.hypot(dx, dy)), f = 9 / (d * d);
    s.vx += (f * dx) / d; s.vy += ((f * dy) / d) / 2; s.x += s.vx; s.y += s.vy;
    if (s.x < 0 || s.x >= W || s.y < 0 || s.y >= H || d < 2) Object.assign(s, { x: 30, y: 7, vx: 0, vy: 0.55 });
    trail.push([Math.round(s.x), Math.round(s.y)]); trail = trail.slice(-40); draw();
  };
  draw();
  let stop = reduce ? () => {} : tick(step, 90);
  root.append(note('The star pulls the ship in. Give it a push and see if it stays in orbit.'), out,
    row(b('thrust →', () => { s.vx += 0.25; }), b('thrust ↑', () => { s.vy -= 0.15; }), b(reduce ? 'step' : 'pause', function () { if (reduce) return step(); stop(); stop = () => {}; }), b('reset', () => { Object.assign(s, { x: 30, y: 7, vx: 0, vy: 0.55 }); trail = []; draw(); })));
  return () => stop();
}

/* 1963 · ASCII: every character has a number */
function ascii(root) {
  const inp = h('input', { class: 'zin', value: 'Hi!', maxlength: 8, spellcheck: 'false', 'aria-label': 'Characters to look up' });
  const out = pre();
  const go = () => say(out, [...inp.value].slice(0, 8).map((c) => { const n = c.charCodeAt(0); return n < 128 ? `'${c}'  ${String(n).padStart(3)}  ${n.toString(2).padStart(7, '0')}` : `'${c}'  not ASCII`; }).join('\n') || 'type something');
  inp.addEventListener('input', go); go();
  root.append(note('128 codes, 7 bits each. 95 of them print: those are every brush Codel gives you.'), inp, out);
  return () => {};
}

/* 1963 · Sketchpad: click two points, get a line */
function sketch(root) {
  const W = 32, H = 12, g = Array.from({ length: H }, () => Array(W).fill(' '));
  let a = null;
  const box = h('div', { class: 'tsketch', role: 'grid', 'aria-label': 'drawing grid: click two cells to draw a line' });
  const draw = () => box.replaceChildren(...g.map((r, y) => h('div', { class: 'tcrow' }, ...r.map((c, x) => h('button', { type: 'button', class: `tcell ${a && a[0] === x && a[1] === y ? 'on' : ''}`, 'aria-label': `${x}, ${y}`, text: c === ' ' ? '·' : c, onclick: () => pick(x, y) })))));
  const pick = (x, y) => {
    if (!a) { a = [x, y]; return draw(); }
    let [x0, y0] = a; const dx = Math.abs(x - x0), dy = -Math.abs(y - y0), sx = x0 < x ? 1 : -1, sy = y0 < y ? 1 : -1; let e = dx + dy;
    const ch = dx > -dy * 2 ? '-' : -dy > dx * 2 ? '|' : (sx === sy ? '\\' : '/');
    for (let n = 0; n < 200; n++) { g[y0][x0] = ch; if (x0 === x && y0 === y) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    a = null; draw();
  };
  draw();
  root.append(note('Ivan Sutherland drew on a screen with a light pen and the computer kept the lines. Click a start cell, then an end cell.'), box, row(b('clear', () => { g.forEach((r) => r.fill(' ')); a = null; draw(); })));
  return () => {};
}

/* 1964 · BASIC: a two-line program */
function basic(root, { reduce }) {
  const inp = h('input', { class: 'zin', value: 'HELLO', maxlength: 12, spellcheck: 'false', 'aria-label': 'What line 10 prints' });
  const out = pre('scroll'), lines = [];
  let stop = () => {};
  const run = () => { stop(); lines.length = 0; let k = 0; const once = () => { lines.push(`${inp.value.toUpperCase().replace(/[^ -~]/g, '')}`.padStart(1 + (k++ % 8) * 2 + inp.value.length)); if (lines.length > 9) lines.shift(); say(out, lines.join('\n')); }; if (reduce) { for (let i = 0; i < 9; i++) once(); } else stop = tick(once, 160); };
  root.append(note('Made so any student could program. 10 PRINT, 20 GOTO 10: the first program millions ever typed.'), h('pre', { class: 'tpre', text: '10 PRINT "' }), inp, h('pre', { class: 'tpre', text: '"\n20 GOTO 10' }), row(b('RUN', run), b('BREAK', () => stop())), out);
  return () => stop();
}

/* 1969 · ARPANET: L, O, crash */
function arpanet(root) {
  let i = 0;
  const frames = [
    'UCLA [L] ──────────▶ SRI      sent: L',
    'UCLA [O] ──────────▶ SRI      sent: LO',
    'UCLA [G] ────╳        SRI      crash!',
    'UCLA     ══════════▶ SRI      an hour later: LOGIN',
  ];
  const out = pre();
  const show = () => say(out, frames.slice(0, i + 1).join('\n'));
  show();
  root.append(note('29 October 1969: the first message between two computers was meant to be LOGIN. Send it a letter at a time.'), out,
    row(b('send next', () => { if (i < frames.length - 1) i++; show(); }), b('reset', () => { i = 0; show(); })));
  return () => {};
}

/* 1970 · Life: click cells, then run */
function life(root, { reduce }) {
  const W = 30, H = 14; let g = Array.from({ length: H }, () => Array(W).fill(0));
  [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([x, y]) => { g[y + 2][x + 3] = 1; });
  const box = h('div', { class: 'tsketch', role: 'grid', 'aria-label': 'Game of Life grid: click cells to toggle' });
  const draw = () => box.replaceChildren(...g.map((r, y) => h('div', { class: 'tcrow' }, ...r.map((c, x) => h('button', { type: 'button', class: `tcell ${c ? 'on' : ''}`, 'aria-label': `${x}, ${y} ${c ? 'alive' : 'empty'}`, text: c ? '█' : '·', onclick: () => { g[y][x] ^= 1; draw(); } })))));
  const step = () => { g = g.map((r, y) => r.map((c, x) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) n += g[(y + j + H) % H][(x + i + W) % W]; return n === 3 || (c && n === 2) ? 1 : 0; })); draw(); };
  let stop = () => {};
  draw();
  root.append(note('Four rules: too few or too many neighbours and a cell dies, exactly three and one is born. That glider walks forever.'), box,
    row(b('step', step), b(reduce ? 'step ×5' : 'run', () => { if (reduce) { for (let i = 0; i < 5; i++) step(); return; } stop(); stop = tick(step, 150); }), b('stop', () => stop()), b('random', () => { g = g.map((r) => r.map(() => (Math.random() < 0.3 ? 1 : 0))); draw(); }), b('clear', () => { stop(); g = g.map((r) => r.map(() => 0)); draw(); })));
  return () => stop();
}

/* 1972 · Pong: play to 5 against the computer */
function pong(root, { reduce }) {
  const W = 40, H = 13, P = 3;
  let ball, you = 5, cpu = 5, sc = [0, 0], stop = () => {}, up = 0;
  const out = pre('field'), st = h('div', { class: 'tnote' });
  const serve = (d = 1) => { ball = { x: 20, y: 6, vx: d * 0.9, vy: Math.random() < 0.5 ? 0.45 : -0.45 }; };
  const draw = () => {
    const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 20 && y % 2 ? ':' : ' ')));
    for (let i = 0; i < P; i++) { g[you + i] && (g[you + i][1] = '█'); g[cpu + i] && (g[cpu + i][W - 2] = '█'); }
    g[Math.round(ball.y)][Math.round(ball.x)] = 'o';
    say(out, g.map((r) => r.join('')).join('\n')); say(st, `you ${sc[0]} · ${sc[1]} computer · ↑ ↓ (or the buttons) move your bat`);
  };
  const step = () => {
    you = Math.max(0, Math.min(H - P, you + up));
    cpu += Math.sign(ball.y - (cpu + 1)) * 0.5; cpu = Math.max(0, Math.min(H - P, cpu));
    ball.x += ball.vx; ball.y += ball.vy;
    if (ball.y < 0 || ball.y > H - 1) { ball.vy *= -1; ball.y = Math.max(0, Math.min(H - 1, ball.y)); }
    if (ball.x <= 2 && ball.y >= you - 0.5 && ball.y <= you + P - 0.5) { ball.vx = Math.abs(ball.vx) * 1.04; ball.vy += (ball.y - (you + 1)) * 0.15; }
    if (ball.x >= W - 3 && ball.y >= cpu - 0.5 && ball.y <= cpu + P - 0.5) ball.vx = -Math.abs(ball.vx);
    if (ball.x < 0) { sc[1]++; serve(1); } else if (ball.x > W - 1) { sc[0]++; serve(-1); }
    if (sc[0] >= 5 || sc[1] >= 5) { stop(); say(st, sc[0] >= 5 ? 'you win! press play for another game' : 'the computer wins. press play to try again'); }
    draw();
  };
  const key = (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); up = e.type === 'keydown' ? (e.key === 'ArrowUp' ? -1 : 1) : 0; } };
  out.tabIndex = 0; out.setAttribute('aria-label', 'Pong court: focus it and use the up and down arrow keys');
  out.addEventListener('keydown', key); out.addEventListener('keyup', key);
  const hold = (d) => { const el = b(d < 0 ? '▲' : '▼', null); el.addEventListener('pointerdown', () => { up = d; }); ['pointerup', 'pointerleave'].forEach((k) => el.addEventListener(k, () => { up = 0; })); return el; };
  serve(); draw();
  root.append(note('Two bats, a ball, a score. Click the court, then use ↑ ↓.'), out, st,
    row(b('play', () => { stop(); sc = [0, 0]; serve(); out.focus(); stop = tick(step, reduce ? 140 : 70); }), hold(-1), hold(1), b('stop', () => stop())));
  return () => stop();
}

/* 1982 · 10 PRINT: the maze, live */
function maze(root, { reduce }) {
  const W = 40, H = 12, out = pre('field');
  const p = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Chance of a backslash' });
  let rows = [], cur = '', stop = () => {};
  const add = () => { cur += Math.random() * 100 < +p.value ? '\\' : '/'; if (cur.length >= W) { rows.push(cur); cur = ''; if (rows.length > H - 1) rows.shift(); } say(out, [...rows, cur].join('\n')); };
  const start = () => { stop(); if (reduce) { for (let i = 0; i < W * H; i++) add(); return; } stop = tick(() => { for (let i = 0; i < 6; i++) add(); }, 40); };
  start();
  root.append(note('10 PRINT CHR$(205.5+RND(1)); : GOTO 10. Slide the odds and the maze changes character.'), out, row(h('label', { class: 'tnote', text: '/ ' }), p, h('label', { class: 'tnote', text: ' \\' }), b('again', () => { rows = []; cur = ''; start(); })));
  return () => stop();
}

/* 1985 · demoscene: a plasma you can speed up */
function plasma(root, { reduce }) {
  const W = 48, H = 14, R = ' .:-=+*#%@', out = pre('field');
  let t = 0, speed = 1, stop = () => {};
  const draw = () => { const l = []; for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) { const v = Math.sin(x / 5 + t) + Math.sin((y * 2) / 4 + t * 1.3) + Math.sin((x + y * 2) / 7 + t * 0.7) + Math.sin(Math.hypot(x - 24, y * 2 - 14) / 4 - t); s += R[Math.max(0, Math.min(9, Math.floor((v + 4) * 1.24)))]; } l.push(s); } say(out, l.join('\n')); };
  draw();
  if (!reduce) stop = tick(() => { t += 0.12 * speed; draw(); }, 50);
  root.append(note('Four sine waves added together, mapped to characters. Demo coders squeezed effects like this into a few kilobytes.'), out,
    row(b('slower', () => { speed = Math.max(0.25, speed / 2); }), b('faster', () => { speed = Math.min(8, speed * 2); }), reduce ? b('next frame', () => { t += 0.4; draw(); }) : ''));
  return () => stop();
}

/* 1980s · ANSI art: paint with characters */
function ansi(root) {
  const W = 28, H = 10, PAL = ['█', '▓', '▒', '░', '#', '*', ' ']; let brush = '█';
  const g = Array.from({ length: H }, () => Array(W).fill(' '));
  const box = h('div', { class: 'tsketch', role: 'grid', 'aria-label': 'paint grid' });
  let down = false;
  const draw = () => box.replaceChildren(...g.map((r, y) => h('div', { class: 'tcrow' }, ...r.map((c, x) => {
    const el = h('button', { type: 'button', class: 'tcell', 'aria-label': `${x}, ${y}`, text: c === ' ' ? '·' : c, onpointerdown: () => { down = true; g[y][x] = brush; el.textContent = brush === ' ' ? '·' : brush; } });
    el.addEventListener('pointerenter', () => { if (down) { g[y][x] = brush; el.textContent = brush === ' ' ? '·' : brush; } });
    return el;
  }))));
  const up = () => { down = false; };
  addEventListener('pointerup', up);
  const pal = row(...PAL.map((c) => b(c === ' ' ? 'erase' : c, () => { brush = c; })));
  draw();
  root.append(note('Bulletin-board artists painted with shaded blocks. Pick a brush, then click or drag.'), pal, box, row(b('clear', () => { g.forEach((r) => r.fill(' ')); draw(); })));
  return () => removeEventListener('pointerup', up);
}

/* 1991 · the web: three pages and their links */
function web(root) {
  const pages = {
    home: ['WELCOME TO THE WEB', 'This page links to [codes] and [people].'],
    codes: ['HTML', 'Pages are text with <a> links. See [people] or go [home].'],
    people: ['WHO', 'Tim Berners-Lee wrote the first server and browser at CERN. Back [home].'],
  };
  const box = h('div', { class: 'tweb' });
  const show = (k) => {
    const [t, body] = pages[k];
    box.replaceChildren(h('div', { class: 'tnote', text: `http://info.cern.ch/${k}.html` }), h('b', { text: t }), h('p', {}, ...body.split(/(\[\w+\])/).map((part) => { const m = /^\[(\w+)\]$/.exec(part); return m ? h('a', { href: '#', onclick: (e) => { e.preventDefault(); show(m[1]); }, text: m[1] }) : part; })));
  };
  show('home');
  root.append(note('The big idea was the link: any page can point at any other. Follow them.'), box);
  return () => {};
}

/* 1995 · JavaScript: write a draw(x, y), run it in the locked worker */
function js(root, { runCode }) {
  const ta = h('textarea', { class: 'zin tcode', rows: 3, spellcheck: 'false', 'aria-label': 'A draw function to run' });
  ta.value = "const draw = (x, y) => (x * y) % 7 == 0 ? '#' : ' ';";
  const out = pre('field');
  const run = async () => { say(out, 'running...'); const r = await runCode(ta.value.slice(0, 600), 40, 12); say(out, r.ok ? r.rows.join('\n') : `error: ${r.error}`); };
  run();
  root.append(note('JavaScript was written in ten days and now runs in every browser. It is the language you write in Codel. Edit and run:'), ta, row(b('run', run)), out);
  return () => {};
}


/* c. 2500 BC · a soroban-style abacus: one bead worth 5 above the bar, four worth 1 below */
function abacus(root) {
  const v = [0, 0, 4, 2];
  const out = pre(), ctr = row(), val = pre();
  const col = (d) => {
    const up = d >= 5, lo = d % 5;
    return [up ? ' ' : '●', up ? '●' : ' ', '═', ...[0, 1, 2, 3, 4].map((i) => (i < lo ? '●' : i === lo ? ' ' : '●'))];
  };
  const show = () => {
    const cols = v.map(col);
    say(out, cols[0].map((_, r) => cols.map((c) => (c[r] === '═' ? '═══' : `│${c[r]}│`)).join(' ')).join('\n'));
    say(val, `= ${v.join('')}  (${v.map((d, i) => `${d}×${10 ** (3 - i)}`).join(' + ')})`);
  };
  v.forEach((_, i) => ctr.append(h('span', {}, b('+', () => { v[i] = (v[i] + 1) % 10; show(); }, `add 1 to the ${['thousands', 'hundreds', 'tens', 'units'][i]}`), b('−', () => { v[i] = (v[i] + 9) % 10; show(); }, 'take 1 away'))));
  show();
  root.append(note('Each rod is one digit. The top bead is worth 5, each bottom bead 1; beads pushed to the bar count. Add and take away, and watch the beads move.'), out, ctr, val);
  return () => {};
}

/* 1642 · the Pascaline: wheels that carry the ten by themselves */
function pascal(root, { reduce }) {
  const d = [0, 0, 9, 7];
  const out = pre(), msg = pre();
  let timer = 0, busy = false;
  const show = (carry = -1) => say(out, `┌${'───'.repeat(4)}┐\n│${d.map((x) => ` ${x} `).join('')}│\n│${d.map((_, i) => (i === carry ? ' ↑ ' : ' ◎ ')).join('')}│\n└${'───'.repeat(4)}┘`);
  const step = (left, done) => {
    if (left <= 0) { busy = false; done(); return; }
    let i = 3; d[i]++;
    let carry = -1;
    while (i > 0 && d[i] > 9) { d[i] = 0; i--; d[i]++; carry = i; }
    if (d[0] > 9) d[0] = 0;
    show(carry);
    if (carry >= 0) say(msg, `carry! a wheel passed 9 and pushed the wheel to its left`);
    if (reduce) step(left - 1, done); else timer = setTimeout(() => step(left - 1, done), carry >= 0 ? 260 : 90);
  };
  const add = (n) => { if (busy) return; busy = true; say(msg, `adding ${n}, one tooth at a time`); step(n, () => say(msg, `total ${Number(d.join(''))}`)); };
  show(); say(msg, 'press a button: each wheel turns one tooth per step');
  root.append(note('Pascal\'s wheels add by turning. When one passes 9 it falls back to 0 and nudges the next wheel on: the carry, done by the machine.'), out, row(b('+1', () => add(1)), b('+3', () => add(3)), b('+25', () => add(25)), b('reset', () => { if (!busy) { d.fill(0); show(); say(msg, 'all wheels at 0'); } })), msg);
  return () => clearTimeout(timer);
}

export const TRY = { abacus, pascal, loom, engine, noteg, morse, logic, census, turing, eniac, bits, compiler, fortran, lisp, spacewar, ascii, sketch, basic, arpanet, life, pong, maze, plasma, ansi, web, js };
