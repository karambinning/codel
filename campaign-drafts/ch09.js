// Chapter 9: search. Flood fill, BFS, distance maps, backtracking and scheduling: find things, then draw them.
export default {
  n: 9,
  name: 'search',
  about: 'flood fill, BFS, backtracking and shortest paths',
  levels: [
    {
      title: 'Flood Fill',
      w: 48, h: 18,
      brief: 'The given wall(x, y) says which cells are walls (the border is always wall). Draw walls as #. Then pour paint at (24, 9): mark every open cell you can reach from there, moving up, down, left or right, with a dot. Open cells you cannot reach stay empty.',
      hint: 'Keep a stack of cells to visit. Pop one; if it is a wall or already painted, skip it, else paint it and push its 4 neighbours.',
      budget: 360,
      given: 'const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 7.31 + y * 41.7) * 43758.5453) % 1 < .35;',
      solution: `const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 7.31 + y * 41.7) * 43758.5453) % 1 < .35;
const st = [[24, 9]];
while (st.length) {
  const [x, y] = st.pop();
  if (wall(x, y) || get(x, y) != ' ') continue;
  put(x, y, '.');
  st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
function draw(x, y) {
  if (wall(x, y)) return '#';
}`,
    },
    {
      title: 'Islands',
      w: 48, h: 16,
      brief: 'The given land(x, y) says which cells are land; the rest is sea, drawn as ~. Land cells that touch up, down, left or right belong to the same island (diagonal does not count). Scan row by row from the top, left to right: each time you meet land with no letter yet, give its whole island the next letter, a, b, c and so on.',
      hint: 'A recursive fill(x, y, letter) that stops at sea, at the edge, or at a cell that already has a letter.',
      budget: 480,
      given: 'const land = (x, y) => sin(x * .45) * sin(y * .8) + sin(x * .13 + y * .29) * .5 > .3;',
      solution: `const land = (x, y) => sin(x * .45) * sin(y * .8) + sin(x * .13 + y * .29) * .5 > .3;
let n = 97;
const fl = (x, y, c) => {
  if (x < 0 || y < 0 || x >= W || y >= H || !land(x, y) || get(x, y) != ' ') return;
  put(x, y, c);
  fl(x + 1, y, c); fl(x - 1, y, c); fl(x, y + 1, c); fl(x, y - 1, c);
};
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if (land(x, y) && get(x, y) == ' ') fl(x, y, String.fromCharCode(n++));
function draw(x, y) {
  if (!land(x, y)) return '~';
}`,
    },
    {
      title: 'Distance Map',
      w: 48, h: 18,
      brief: 'Walls come from the given wall(x, y); draw them as #. Run a breadth-first search from (24, 9), moving up, down, left or right. Write each reachable cell\'s step count from the start, last digit only (0 at the start, 10 shows as 0). Unreachable cells stay empty.',
      hint: 'A queue (an array plus a read index) and a map from "x,y" to distance. Neighbours get distance + 1 the first time you see them.',
      budget: 450,
      given: 'const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 < .3;',
      solution: `const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 < .3;
const D = { '24,9': 0 }, q = [[24, 9]];
for (let i = 0; i < q.length; i++) {
  const [x, y] = q[i];
  for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
    if (!wall(...n) && !(n in D)) { D[n] = D[[x, y]] + 1; q.push(n); }
}
function draw(x, y) {
  if (wall(x, y)) return '#';
  if ([x, y] in D) return D[[x, y]] % 10;
}`,
    },
    {
      title: 'Way Out',
      w: 48, h: 18,
      brief: 'Walls from the given wall(x, y) are #, open cells are dots. Find a shortest path from S at (1, 1) to E at (46, 16), moving up, down, left or right, and mark it with o. To pick one path among equals: get every cell\'s BFS distance to E, then walk from S, each step going to the first neighbour that is one step closer, trying right, down, left, up in that order.',
      hint: 'BFS from E, not from S. Then the walk from S only ever needs to look one step ahead.',
      budget: 560,
      given: 'const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 6.13 + y * 29.7) * 43758.5453) % 1 < .34;',
      solution: `const wall = (x, y) => !x || !y || x > W - 2 || y > H - 2 || abs(sin(x * 6.13 + y * 29.7) * 43758.5453) % 1 < .34;
const D = { '46,16': 0 }, q = [[46, 16]];
const nb = (x, y) => [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]];
for (let i = 0; i < q.length; i++)
  for (const n of nb(...q[i]))
    if (!wall(...n) && !(n in D)) { D[n] = D[q[i]] + 1; q.push(n); }
let p = [1, 1];
while (D[p]) {
  p = nb(...p).find((n) => D[n] === D[p] - 1);
  put(p[0], p[1], 'o');
}
put(1, 1, 'S');
put(46, 16, 'E');
function draw(x, y) {
  if (wall(x, y)) return '#';
  if (get(x, y) == ' ') return '.';
}`,
    },
    {
      title: 'Knight Moves',
      w: 55, h: 15,
      brief: 'A 28 x 15 board, drawn on every other column (square (c, r) is at x = 2c, y = r). Squares where the given hole(c, r) is true are # and cannot be landed on. A knight starts at (14, 7), drawn as N. On every other square write the fewest knight moves needed to reach it. Squares it can never reach stay empty.',
      hint: 'BFS where the 8 neighbours are the knight jumps (±1, ±2) and (±2, ±1). Holes block landing, not jumping over.',
      budget: 400,
      given: 'const hole = (c, r) => (c * c + r * r * 3 + c * r) % 13 == 4;',
      solution: `const hole = (c, r) => (c * c + r * r * 3 + c * r) % 13 == 4;
put(28, 7, 'N');
const q = [[14, 7, 0]];
for (const [c, r, d] of q)
  for (let a = -2; a < 3; a++)
    for (let b = -2; b < 3; b++) {
      const u = c + a, v = r + b;
      if (a * a + b * b == 5 && u >= 0 && v >= 0 && u < 28 && v < 15 && !hole(u, v) && get(2 * u, v) == ' ') {
        put(2 * u, v, d + 1);
        q.push([u, v, d + 1]);
      }
    }
function draw(x, y) {
  if (x % 2 == 0 && hole(x / 2, y)) return '#';
}`,
    },
    {
      title: 'Queens',
      w: 55, h: 10,
      brief: 'For N = 4 to 10, place N queens on an N x N board so no two attack each other (same row, column or diagonal). Use the first solution found by backtracking: row by row from the top, trying columns left to right. Draw the boards left to right with 1 empty column between them, bottoms on the last row, Q for a queen and . for an empty square.',
      hint: 'A recursive place(row) that tries each column, checks it against the queens already placed above, and backs up when nothing fits.',
      budget: 350,
      solution: `let X = 0;
for (let n = 4; n < 11; n++) {
  const q = [];
  const go = (r) => {
    if (r == n) return 1;
    for (let c = 0; c < n; c++) {
      q.length = r;
      if (q.every((d, i) => d != c && abs(d - c) != r - i) && ((q[r] = c), go(r + 1))) return 1;
    }
  };
  go(0);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) put(X + c, H - n + r, q[r] == c ? 'Q' : '.');
  X += n + 1;
}`,
    },
    {
      title: 'Critical Path',
      w: 54, h: 16,
      brief: 'Each task in T is a letter, a duration in days (one digit), then the letters of the tasks it waits for. A task starts as soon as all its prerequisites finish (day 0 if none); the project ends when the last task does. Its slack is how many days it could finish later without delaying any task that waits for it, or the project end. List tasks in topological order (repeatedly take the alphabetically first task whose prerequisites are all listed). Each row: the letter, a space, then 2 columns per day up to the project end: . before the start, a bar [==] 2 x duration wide, - for the slack days, then . again. Bars of tasks with no slack use # instead of =.',
      hint: 'Forward pass: start = latest finish of the prerequisites. Backward pass, in reverse order: latest finish = earliest latest-start of the tasks that wait for it (or the project end).',
      budget: 800,
      given: "const T = 'a3 b2h c4a d2 e3cd f5b g2e h4 i3fg j2d k4ij l1c m3kl n2m o4h p2no';",
      solution: `const T = 'a3 b2h c4a d2 e3cd f5b g2e h4 i3fg j2d k4ij l1c m3kl n2m o4h p2no';
const J = T.split(' ').map((w) => [w[0], +w[1], [...w.slice(2)]]);
const ord = [], S = {}, F = {}, L = {};
while (ord.length < J.length) {
  const j = J.find(([n, , p]) => !(n in F) && p.every((q) => q in F));
  S[j[0]] = max(0, ...j[2].map((q) => F[q]));
  F[j[0]] = S[j[0]] + j[1];
  ord.push(j);
}
const end = max(...Object.values(F));
for (const [n] of [...ord].reverse())
  L[n] = min(end, ...ord.filter((j) => j[2].includes(n)).map((j) => L[j[0]] - j[1]));
const rep = (c, k) => c.repeat(2 * k);
ord.forEach(([n, d], r) => {
  const b = L[n] > F[n] ? '=' : '#';
  text(0, r, n + ' ' + rep('.', S[n]) + '[' + b.repeat(2 * d - 2) + ']' + rep('-', L[n] - F[n]) + rep('.', end - L[n]));
});`,
    },
    {
      title: 'Cheapest Path',
      w: 48, h: 16,
      brief: 'Each cell costs the digit given by cost(x, y). Go from the top-left cell to the bottom-right one, moving up, down, left or right, paying the cost of every cell you enter. Draw every cell\'s digit, but mark the cheapest route (both ends included) with #. To pick one route among equals: from each cell, step to the first neighbour that stays on a cheapest route, trying right, down, left, up.',
      hint: 'Work out D = cheapest cost from each cell to the end (relax until nothing changes, or Dijkstra). Then a neighbour n is on a cheapest route when D[n] + cost(n) == D[here].',
      budget: 620,
      given: 'const cost = (x, y) => 1 + abs(sin(x * 9.17 + y * 51.3) * 43758.5453) % 9 | 0;',
      solution: `const cost = (x, y) => 1 + abs(sin(x * 9.17 + y * 51.3) * 43758.5453) % 9 | 0;
const D = {};
D[[W - 1, H - 1]] = 0;
const nb = (x, y) => [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H);
for (let ch = 1; ch; ) {
  ch = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (const n of nb(x, y))
        if (D[n] + cost(...n) < (D[[x, y]] ?? 1e9)) { D[[x, y]] = D[n] + cost(...n); ch = 1; }
}
let p = [0, 0];
put(0, 0, '#');
while (D[p]) {
  p = nb(...p).find((n) => D[n] + cost(...n) == D[p]);
  put(p[0], p[1], '#');
}
function draw(x, y) {
  return get(x, y) == '#' ? '#' : cost(x, y);
}`,
    },
    {
      title: 'Water Jugs',
      w: 47, h: 19,
      brief: 'Jugs of 9 and 13 litres start empty. A move is one of: fill A, fill B, empty A, empty B, pour A into B, pour B into A (pouring stops when one jug is empty or the other is full). BFS in that move order until a jug holds exactly 2 litres; follow the first path found. Row i shows the state after i moves: i right-aligned in 2 columns, a space, then each jug as | + 2 columns per litre (## full, .. empty) + |, with one space between the jugs.',
      hint: 'States are pairs (a, b). Remember each state\'s parent the first time you see it, then walk back from the goal.',
      budget: 540,
      solution: `const A = 9, B = 13, P = { '0,0': 0 };
let q = [[0, 0]], g;
for (let i = 0; !g; i++) {
  const [a, b] = q[i];
  if (a == 2 || b == 2) g = q[i];
  const x = min(a, B - b), y = min(b, A - a);
  for (const n of [[A, b], [a, B], [0, b], [a, 0], [a - x, b + x], [a + y, b - y]])
    if (!(n in P)) { P[n] = q[i]; q.push(n); }
}
const path = [];
for (let s = g; s; s = P[s]) path.unshift(s);
const jug = (v, c) => '|' + '##'.repeat(v) + '..'.repeat(c - v) + '|';
path.forEach(([a, b], i) => text(0, i, String(i).padStart(2) + ' ' + jug(a, A) + ' ' + jug(b, B)));`,
    },
    {
      title: 'Sudoku',
      w: 55, h: 19,
      brief: 'Solve the sudoku in P (81 cells row by row, . is empty): every row, column and 3x3 box holds 1 to 9 once. Draw it with cells 6 wide and 2 tall: + at corners, = on box edges and - on other row lines, | on box edges and : on other column lines. Each digit sits in the 3rd column of its cell; the original clues get brackets, like [8].',
      hint: 'Backtracking: find the first empty cell, try 1 to 9, recurse, undo on failure. This one is famous for being hard, but brute force still takes milliseconds.',
      budget: 740,
      given: "const P = '8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..';",
      solution: `const P = '8..........36......7..9.2...5...7.......457.....1...3...1....68..85...1..9....4..';
const g = [...P].map((c) => +c || 0);
const ok = (i, v) => {
  for (let j = 0; j < 81; j++)
    if (g[j] == v && (j % 9 == i % 9 || (j / 9 | 0) == (i / 9 | 0) || ((j / 27 | 0) == (i / 27 | 0) && (j % 9 / 3 | 0) == (i % 9 / 3 | 0)))) return 0;
  return 1;
};
const solve = () => {
  const i = g.indexOf(0);
  if (i < 0) return 1;
  for (let v = 1; v < 10; v++)
    if (ok(i, v)) { g[i] = v; if (solve()) return 1; g[i] = 0; }
};
solve();
function draw(x, y) {
  const c = x % 6, i = (y >> 1) * 9 + (x / 6 | 0);
  if (y % 2 == 0) return c ? (y % 6 ? '-' : '=') : '+';
  if (x % 18 == 0) return '|';
  if (!c) return ':';
  if (c == 3) return g[i];
  if (P[i] > 0 && c % 2 == 0) return c == 2 ? '[' : ']';
}`,
    },
  ],
};
