// Chapter 5: data. Every level hands you input data and asks you to chart, sort, count or tabulate it.
export default {
  n: 5,
  name: 'data',
  about: 'charts, tables and calendars from given data',
  levels: [
    {
      title: 'Bar Chart',
      w: 31, h: 16,
      brief: 'The input D holds 10 values. Draw a vertical bar for each one: bar i is 2 columns wide at x = 3i + 1 and 3i + 2, made of #, and stands D[i] rows tall on top of a baseline of - that fills the bottom row.',
      hint: 'x % 3 is 0 in the gaps between bars, and floor(x / 3) tells you which bar you are in.',
      budget: 150,
      given: 'const D = [4, 9, 6, 11, 14, 7, 10, 5, 13, 3];',
      solution: `const D = [4, 9, 6, 11, 14, 7, 10, 5, 13, 3];
function draw(x, y) {
  if (y == H - 1) return '-'
  if (x % 3 && D[floor(x / 3)] >= H - 1 - y) return '#'
}`,
    },
    {
      title: 'Fruit Ranking',
      w: 54, h: 10,
      brief: 'N holds fruit names and V their sales. List them from the biggest sale to the smallest (there are no ties), one per row from the top. Each row is the name padded to 6 chars, then |, then one = per sale, then a space and the number.',
      hint: 'Pair each name with its value, sort the pairs, then build each row as one string with padEnd and repeat.',
      budget: 300,
      given: `const N = ['fig', 'kiwi', 'plum', 'pear', 'lime', 'date', 'apple', 'grape', 'melon', 'peach'];
const V = [23, 8, 41, 17, 30, 4, 36, 12, 27, 44];`,
      solution: `const N = ['fig', 'kiwi', 'plum', 'pear', 'lime', 'date', 'apple', 'grape', 'melon', 'peach'];
const V = [23, 8, 41, 17, 30, 4, 36, 12, 27, 44];
N.map((n, i) => [V[i], n]).sort((a, b) => b[0] - a[0])
  .forEach(([v, n], y) => text(0, y, n.padEnd(6) + '|' + '='.repeat(v) + ' ' + v))`,
    },
    {
      title: 'Digits of Pi',
      w: 49, h: 17,
      brief: 'P is the first 100 digits of pi. Count how often each digit 0-9 appears and draw a histogram. Digit d has a bar of # 4 wide (x = 5d to 5d+3), as tall as its count, standing on a row of - just above the bottom row. On the bottom row the digit d is written at x = 5d+1, and the count is written on the row just above its bar, also starting at x = 5d+1.',
      hint: 'Count first into an array of 10 zeros, then draw. With t = H - 2 - count, the bar fills rows t to H - 3.',
      budget: 400,
      given: `const P = '3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067';`,
      solution: `const P = '3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067';
const C = Array(10).fill(0);
for (const c of P) C[c]++;
function draw(x, y) {
  const d = floor(x / 5), m = x % 5, t = H - 2 - C[d];
  if (y == H - 1) return m == 1 ? d : ' ';
  if (y == H - 2) return '-';
  if (m < 4 && y >= t) return '#';
  if (y == t - 1) return String(C[d])[m - 1];
}`,
    },
    {
      title: 'Stacked Bars',
      w: 47, h: 22,
      brief: 'Each string in D is one column of 3 single-digit amounts: bottom, middle, top. Column i is 3 wide at x = 4i to 4i+2. Stack the amounts on a baseline of - (bottom row, full width): the bottom amount as # rows, then = rows, then : rows. Above each stack, write its total right-aligned in the 3 columns.',
      hint: 'For a cell at height h above the baseline, walk up the three amounts to find which band it is in.',
      budget: 380,
      given: `const D = ['325', '461', '234', '573', '652', '384', '196', '745', '263', '518', '427', '876'];`,
      solution: `const D = ['325', '461', '234', '573', '652', '384', '196', '745', '263', '518', '427', '876'];
function draw(x, y) {
  const s = D[floor(x / 4)], h = H - 2 - y;
  if (y == H - 1) return '-';
  if (x % 4 == 3) return;
  const a = +s[0], b = a + +s[1], c = b + +s[2];
  if (h < a) return '#';
  if (h < b) return '=';
  if (h < c) return ':';
  if (h == c) return String(c).padStart(3)[x % 4];
}`,
    },
    {
      title: 'Area Chart',
      w: 49, h: 14,
      brief: 'D holds 13 readings placed 4 columns apart, reading i at x = 4i. Between readings the height goes in a straight line: at x = 4i + t (t = 0..3) it is round(D[i] + (D[i+1] - D[i]) * t / 4). Height h is drawn at row H - 2 - h: O on the reading columns, * between them, and : fills every cell below it. The bottom row is a baseline of -.',
      hint: 'Work out the height of each column, then compare y with the row that height maps to.',
      budget: 260,
      given: 'const D = [2, 5, 4, 8, 11, 9, 6, 7, 12, 10, 4, 3, 6];',
      solution: `const D = [2, 5, 4, 8, 11, 9, 6, 7, 12, 10, 4, 3, 6];
function draw(x, y) {
  const i = floor(x / 4), t = x % 4, a = D[i], b = D[i + 1] ?? a;
  const r = H - 2 - round(a + (b - a) * t / 4);
  if (y == H - 1) return '-';
  if (y == r) return t ? '*' : 'O';
  if (y > r) return ':';
}`,
    },
    {
      title: 'Eight Ways',
      w: 38, h: 18,
      brief: 'P is an 8x8 picture. Draw all 8 ways it can be turned and flipped, as 8x8 tiles with a 2-cell gap (tile i, j at x = 10i, y = 10j). Top row, left to right: P turned 0, 1, 2 and 3 quarter turns clockwise. Bottom row: the same four tiles, each mirrored left to right.',
      hint: 'Do not build new arrays: for a cell in a tile, work backwards to which cell of P it came from. One clockwise turn maps (row r, col c) back to (7 - c, r).',
      budget: 300,
      given: `const P = ['######..', '##...##.', '##...##.', '######..', '##.##...', '##..##..', '##...##.', '........'];`,
      solution: `const P = ['######..', '##...##.', '##...##.', '######..', '##.##...', '##..##..', '##...##.', '........'];
function draw(x, y) {
  let i = floor(x / 10), c = x % 10, r = y % 10;
  if (c > 7 || r > 7) return;
  if (y > 9) c = 7 - c;
  for (let k = 0; k < i; k++) [r, c] = [7 - c, r];
  return P[r][c];
}`,
    },
    {
      title: 'Mountain Walk',
      w: 50, h: 10,
      brief: 'S is a walk: + goes up, - goes down, = stays level. The altitude a starts at 0 and step i is drawn in column i. For +, draw / at altitude a, then a goes up by 1. For -, a goes down by 1 first, then draw \\ at altitude a. For =, draw _ at altitude a. Altitude a is row H - 1 - a, and every cell below a drawn step is filled with :.',
      hint: 'A running total. Keep a, and for each step put one slope char and fill the column under it.',
      budget: 260,
      given: `const S = '+++=+-++=+-+--=++++=-+=---++-=--+++=+--=---+-=---=';`,
      solution: `const S = '+++=+-++=+-+--=++++=-+=---++-=--+++=+--=---+-=---=';
let a = 0;
[...S].forEach((c, x) => {
  if (c == '-') a--;
  put(x, H - 1 - a, c == '+' ? '/' : c == '-' ? '\\\\' : '_');
  for (let k = 0; k < a; k++) put(x, H - 1 - k, ':');
  if (c == '+') a++;
});`,
    },
    {
      title: 'Half a Year',
      w: 42, h: 21,
      brief: 'Calendars for January to June 2027 in 2 columns: month m has its top-left corner at x = 22 * (m % 2), y = 7 * floor(m / 2). Each month is the header "Mo Tu We Th Fr Sa Su" and then its days, right-aligned in 2 columns, 3 columns apart, one week per row. Weeks start on Monday. January 1st is a Friday (START = 4, with Monday = 0), and each month starts on the day after the previous one ends.',
      hint: 'Day d (counting from 0) of a month that starts on weekday s sits in column (s + d) % 7 of week floor((s + d) / 7). The next month starts on weekday (s + days) % 7.',
      budget: 300,
      given: 'const START = 4, DAYS = [31, 28, 31, 30, 31, 30];',
      solution: `const START = 4, DAYS = [31, 28, 31, 30, 31, 30];
let s = START;
DAYS.forEach((n, m) => {
  const X = 22 * (m % 2), Y = 7 * floor(m / 2);
  text(X, Y, 'Mo Tu We Th Fr Sa Su');
  for (let d = 0; d < n; d++) text(X + (s + d) % 7 * 3, Y + 1 + floor((s + d) / 7), String(d + 1).padStart(2));
  s = (s + n) % 7;
});`,
    },
    {
      title: 'Critical Path',
      w: 47, h: 16,
      brief: 'T lists tasks: a name, a one-digit duration in days, then the names of the tasks it waits for. Every task comes after the tasks it waits for. A task starts on the day all of them have ended (day 0 if none) and ends duration days later. Row 0 is a day ruler: the digit day % 10 for each day of the project, starting at x = 2. Then one row per task, in order: its name, a space, and one char per day: # on days it runs if it is critical, = on days it runs if not, . on all other days. Critical: go through the tasks backwards. A task must finish by the project end, and also by the latest start of every task that waits for it. Its latest start is that finish minus its duration. It is critical when its latest start equals its start.',
      hint: 'Two passes. Forwards for each start and end, backwards for each latest finish. Keep the tasks in an object keyed by name.',
      budget: 620,
      given: `const T = 'A5 B7A C4A D6B E8BC F3C G9D H5EF I6E J4GH K7H L3IJ M8K N5LM O4F';`,
      solution: `const T = 'A5 B7A C4A D6B E8BC F3C G9D H5EF I6E J4GH K7H L3IJ M8K N5LM O4F';
const L = T.split(' ').map(s => ({ n: s[0], d: +s[1], p: [...s.slice(2)] })), K = {};
for (const t of L) { K[t.n] = t; t.s = max(0, ...t.p.map(q => K[q].e)); t.e = t.s + t.d; }
const E = max(...L.map(t => t.e));
for (const t of L) t.f = E;
for (const t of [...L].reverse()) { t.l = t.f - t.d; for (const q of t.p) K[q].f = min(K[q].f, t.l); }
for (let d = 0; d < E; d++) put(2 + d, 0, d % 10);
L.forEach((t, y) => {
  text(0, y + 1, t.n);
  for (let d = 0; d < E; d++) put(2 + d, y + 1, d < t.s || d >= t.e ? '.' : t.l == t.s ? '#' : '=');
});`,
    },
    {
      title: 'Sales Report',
      w: 53, h: 21,
      brief: 'R holds records name:region:sales. Make a table with columns Name (4 wide), R (1), Sales (5) and Chart (30), and a header row with those names. A row is | and then, for each cell, a space, the content padded to the column width, a space and |. Sales is right-aligned, the rest left-aligned. A rule of - with + at every column edge goes above and below the header, below the data and at the very bottom. Data rows are sorted by sales, biggest first (no ties). The chart is one # per 5 sales (rounded down), then . to fill its 30 cells. The last row is Sum, an empty region, the total, and in the chart cell "mean " and the mean rounded to a whole number.',
      hint: 'Write a row(cells) function that pads and joins, and a rule() for the +--+ lines. After that it is a short list of print calls.',
      budget: 860,
      given: `const R = 'Ana:N:132 Ben:S:87 Cy:E:145 Dee:N:64 Eli:W:118 Fay:S:99 Gus:E:73 Hal:W:150 Ivy:N:105 Jo:E:41 Kim:S:126 Lee:W:58 Max:N:111 Ned:E:92 Oz:S:30';`,
      solution: `const R = 'Ana:N:132 Ben:S:87 Cy:E:145 Dee:N:64 Eli:W:118 Fay:S:99 Gus:E:73 Hal:W:150 Ivy:N:105 Jo:E:41 Kim:S:126 Lee:W:58 Max:N:111 Ned:E:92 Oz:S:30';
const C = [4, 1, 5, 30];
const row = (a) => '|' + a.map((c, i) => ' ' + String(c)[i == 2 ? 'padStart' : 'padEnd'](C[i]) + ' |').join('');
const rule = () => '+' + C.map((w) => '-'.repeat(w + 2) + '+').join('');
const D = R.split(' ').map((s) => s.split(':')).sort((a, b) => b[2] - a[2]);
const sum = D.reduce((t, d) => t + +d[2], 0);
print(rule()); print(row(['Name', 'R', 'Sales', 'Chart'])); print(rule());
for (const [n, r, s] of D) { const k = floor(s / 5); print(row([n, r, s, '#'.repeat(k) + '.'.repeat(30 - k)])); }
print(rule()); print(row(['Sum', '', sum, 'mean ' + round(sum / D.length)])); print(rule());`,
    },
  ],
};
