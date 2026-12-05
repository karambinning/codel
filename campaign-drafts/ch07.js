// Chapter 7: recursion. Shapes that contain smaller copies of themselves, and curves built by rewriting rules.
export default {
  n: 7,
  name: 'recursion',
  about: 'self-similar shapes, fractals and recursive curves',
  levels: [
    {
      title: 'Pascal Odd',
      w: 31, h: 16,
      brief: "Draw the first 16 rows of Pascal's triangle. Each entry is the sum of the two above it, and every row starts and ends with 1. Row y (0 at the top) has y+1 entries, and entry k of row y sits at column 15-y+2k. Odd entries are *, even entries are a dot.",
      hint: 'Build each row from the one above. You only need to know if a number is odd, so keep every entry mod 2.',
      budget: 135,
      solution: `let r = [1]
for (let y = 0; y < 16; y++) {
  r.forEach((v, k) => put(15 - y + 2 * k, y, v ? '*' : '.'))
  r = [1, ...r.map((v, k) => (v + (r[k + 1] || 0)) % 2)]
}`,
    },
    {
      title: 'Ruler',
      w: 49, h: 7,
      brief: 'A ruler three inches long, with an inch every 16 columns (columns 0, 16, 32, 48). The tick in the middle of any two ticks is one shorter than they are: inch ticks are 5 tall, half inches 4, then 3, 2, and every odd column 1. Ticks are | standing on a row of = in the bottom row. The inch numbers 0 to 3 sit in the top row above their ticks.',
      hint: 'A column that divides by 2 k times (up to 4) gets a tick k+1 tall.',
      budget: 140,
      solution: `function draw(x, y) {
  let h = 1
  for (let v = x; v % 2 < 1 && h < 5; v /= 2) h++
  if (y == 6) return '='
  if (y == 0) return x % 16 ? ' ' : x / 16
  return 6 - y <= h ? '|' : ' '
}`,
    },
    {
      title: 'Cantor Dust',
      w: 54, h: 11,
      brief: 'The Cantor set, step by step. Bar 0 covers all 54 columns. Each next bar is the one above with the middle third of every piece removed. Draw bars 0 to 3 in #, each 2 rows tall, with one empty row between bars.',
      hint: 'Write a function that draws a piece, then calls itself on its left and right thirds one bar lower.',
      budget: 200,
      solution: `function c(x, w, b) {
  if (b > 3) return
  for (let i = 0; i < w; i++) { put(x + i, b * 3, '#'); put(x + i, b * 3 + 1, '#') }
  c(x, w / 3, b + 1)
  c(x + w * 2 / 3, w / 3, b + 1)
}
c(0, 54, 0)`,
    },
    {
      title: 'Carpet',
      w: 27, h: 14,
      brief: "A Sierpinski carpet of 27 by 27 pixels: split the square into 3x3 blocks, empty the middle one, and repeat inside the other eight, down to single pixels. Each character holds two pixels stacked: pixel rows 2y and 2y+1 of column x. Show both set as :, only the top as ', only the bottom as . and none as a space. Pixel row 27 does not exist.",
      hint: 'A pixel is empty if, at some digit position, its x and y written in base 3 both have a 1.',
      budget: 220,
      solution: `function f(a, b) {
  if (b > 26) return 0
  for (; a + b; a = a / 3 | 0, b = b / 3 | 0) if (a % 3 == 1 && b % 3 == 1) return 0
  return 1
}
function draw(x, y) {
  return " '.:"[f(x, 2 * y) + 2 * f(x, 2 * y + 1)]
}`,
    },
    {
      title: 'Merge Sort',
      w: 48, h: 9,
      brief: "Show merge sort on the 16 letters of S. Letter i always sits at column 3i+1. A run of letters from i to j gets [ at column 3i and ] at column 3j+2. Rows 0 to 4: S cut into runs of 16, 8, 4, 2 and 1 letters. Rows 5 to 8: the runs merged back into sorted runs of 2, 4, 8 and 16 letters.",
      hint: 'A recursive merge sort can write its run into the row for its depth on the way down, and its sorted run into row 8 minus its depth on the way back up.',
      budget: 200,
      given: "const S = 'RECURSIONISMAGIC'",
      solution: `const S = 'RECURSIONISMAGIC'
for (let y = 0; y < 9; y++) {
  const n = y < 5 ? 16 >> y : 1 << (y - 4)
  for (let i = 0; i < 16; i += n) {
    const a = [...S.slice(i, i + n)]
    if (y > 4) a.sort()
    text(3 * i, y, '[' + a.join('  ') + ']')
  }
}`,
    },
    {
      title: 'H-Tree',
      w: 43, h: 15,
      brief: "An H-tree of 3 levels. An H centred at (x,y) with sizes a and b is a bar of - from x-a to x+a in row y, then bars of | from y-b to y+b in columns x-a and x+a. Then the same H with half the sizes is drawn centred on each of its 4 tips (x-a,y-b), (x+a,y-b), (x-a,y+b), (x+a,y+b). Start at (21,7) with a=12, b=4. Later drawing covers earlier.",
      hint: 'Draw one H, then make 4 recursive calls. Stop after the third level.',
      budget: 270,
      solution: `function H(x, y, a, b, d) {
  if (!d) return
  for (let i = -a; i <= a; i++) put(x + i, y, '-')
  for (let j = -b; j <= b; j++) { put(x - a, y + j, '|'); put(x + a, y + j, '|') }
  for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H(x + p * a, y + q * b, a / 2, b / 2, d - 1)
}
H(21, 7, 12, 4, 3)`,
    },
    {
      title: 'Balanced',
      w: 34, h: 14,
      brief: 'List every string of 5 ( and 5 ) that is balanced: reading left to right, the number of ) never gets ahead of the number of (. There are 42. Sort them with ( before ), and write them in 3 columns of 14, top to bottom then left to right. Columns start at x = 0, 12 and 24.',
      hint: 'Build strings one character at a time: add ( while you still have some, add ) only while it stays balanced. Try ( first.',
      budget: 180,
      solution: `let n = 0
function g(s, o, c) {
  if (s.length == 10) { text(12 * (n / 14 | 0), n % 14, s); n++; return }
  if (o < 5) g(s + '(', o + 1, c)
  if (c < o) g(s + ')', o, c + 1)
}
g('', 0, 0)`,
    },
    {
      title: 'Koch Square',
      w: 55, h: 14,
      brief: "A quadratic Koch curve. Start with the string F and 3 times replace every F with F+F-F-F+F. Then walk it: F is one step forward, + turns left 90 degrees, - turns right. Start at lattice point (0,14) facing east (y grows downwards). A step between (x,y) and (x+1,y) draws _ in row y-1 at columns 2x, 2x+1 and 2x+2. A step between (x,y) and (x,y+1) draws | at column 2x, row y. A | always wins over a _. Finally shade the land: an empty cell gets : when there is an odd number of | to its left in its row.",
      hint: 'Grow the string with replace, then walk it with a direction number 0..3. Draw all the _ first, then the |. For the fill, walk each row and flip a flag at every |.',
      budget: 400,
      solution: `let s = 'F', x = 0, y = 14, a = 1, b = 0
for (let i = 0; i < 3; i++) s = s.replace(/F/g, 'F+F-F-F+F')
for (const c of s) {
  if (c == '+') [a, b] = [b, -a]
  if (c == '-') [a, b] = [-b, a]
  if (c != 'F') continue
  if (b) put(2 * x, y + min(b, 0), '|')
  else for (let i = 2 * (x + min(a, 0)), j = i + 3; i < j; i++) if (get(i, y - 1) != '|') put(i, y - 1, '_')
  x += a; y += b
}
function draw(x, y) {
  let p = 0
  for (let i = 0; i < x; i++) p ^= get(i, y) == '|'
  if (p && get(x, y) == ' ') return ':'
}`,
    },
    {
      title: 'Dragon',
      w: 47, h: 16,
      brief: 'The dragon curve of 256 steps. Start at lattice point (5,6) facing east (y grows downwards). After step i (counting from 1), turn right if the bit just above the lowest set bit of i is 1, else turn left. Draw it like the Koch Square, without the shading: a step between (x,y) and (x+1,y) draws _ in row y-1 at columns 2x to 2x+2, a step between (x,y) and (x,y+1) draws | at column 2x, row y, and | wins over _.',
      hint: 'i & -i is the lowest set bit of i. Shift it left by one and test it against i.',
      budget: 300,
      solution: `let x = 5, y = 6, d = 0
for (let i = 1; i <= 256; i++) {
  const u = x + [1, 0, -1, 0][d], v = y + [0, -1, 0, 1][d], m = 2 * min(x, u)
  if (v != y) put(2 * x, min(y, v), '|')
  else for (let k = m; k < m + 3; k++) if (get(k, y - 1) != '|') put(k, y - 1, '_')
  x = u; y = v
  d = ((i & -i) << 1) & i ? (d + 3) % 4 : (d + 1) % 4
}`,
    },
    {
      title: 'Hilbert',
      w: 31, h: 16,
      brief: "BOSS. The order-4 Hilbert curve visits every point of a 16x16 lattice. Order 1 is a U: up, right, down. Order n is four order n-1 curves: bottom left (mirrored across its rising diagonal), top left, top right, then bottom right (mirrored across its falling diagonal), joined by single steps. It starts at the bottom left (lattice point (0,16), y grows downwards) and ends at the bottom right. Draw it like the Koch Square, without the shading: a step between (x,y) and (x+1,y) draws _ in row y-1 at columns 2x to 2x+2, a step between (x,y) and (x,y+1) draws | at column 2x, row y, and | wins over _.",
      hint: 'Write a function that turns a step number 0..255 into a point by looking at 2 bits at a time, flipping or swapping x and y for the bottom quarters.',
      budget: 380,
      solution: `function pt(t) {
  let x = 0, y = 0
  for (let s = 1; s < 16; s *= 2) {
    const rx = 1 & (t / 2), ry = 1 & (t ^ rx)
    if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y } [x, y] = [y, x] }
    x += s * rx; y += s * ry; t = t / 4 | 0
  }
  return [x, 16 - y]
}
for (let t = 0; t < 255; t++) {
  const [x, y] = pt(t), [u, v] = pt(t + 1), m = 2 * min(x, u)
  if (y != v) put(2 * x, min(y, v), '|')
  else for (let i = m; i < m + 3; i++) if (get(i, y - 1) != '|') put(i, y - 1, '_')
}`,
    },
  ],
};
