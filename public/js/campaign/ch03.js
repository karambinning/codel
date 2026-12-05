// Chapter 3: geometry. Distance, angles, lines and polygons on a grid whose cells are about twice as tall as wide.
export default {
  n: 3,
  name: 'geometry',
  about: 'circles, lines, angles and polygons',
  levels: [
    {
      title: 'Crescent',
      w: 41, h: 21,
      brief: 'Cells are about twice as tall as they are wide, so measure distance as hypot((x - cx) / 2, y - cy). Fill with # every cell that is closer than 9.5 to (20, 10) but NOT closer than 9 to (28, 8).',
      hint: 'Two distance tests: inside the first circle and outside the second.',
      budget: 110,
      solution: `function draw(x, y) {
  if (hypot((x - 20) / 2, y - 10) < 9.5 && !(hypot((x - 28) / 2, y - 8) < 9)) return '#'
}`,
    },
    {
      title: 'Archery Target',
      w: 43, h: 21,
      brief: 'A target centred on (21, 10). Let d = hypot((x - 21) / 2, y - 10). Inside d < 10 the rings are 2 wide: the cell shows the digit 5 - floor(d / 2), so the centre is 5 and the outer ring is 1.',
      hint: 'floor(d / 2) gives the ring number.',
      budget: 100,
      solution: `function draw(x, y) {
  const d = hypot((x - 21) / 2, y - 10)
  if (d < 10) return 5 - floor(d / 2)
}`,
    },
    {
      title: 'Egg',
      w: 35, h: 22,
      brief: 'An egg centred on (17, 12). With dx = (x - 17) / 2 and dy = y - 12, a cell is inside when (dx / 7.5)^2 + (dy / b)^2 <= 1, where b = 10.5 above the centre (dy < 0) and b = 7.5 below. Inside cells that have a left, right, up or down neighbour outside are the shell #, the other inside cells are .',
      hint: 'Write an inside(x, y) function first, then ask it about the four neighbours.',
      budget: 270,
      solution: `function inside(x, y) {
  const dx = (x - 17) / 2, dy = y - 12, b = dy < 0 ? 10.5 : 7.5
  return (dx / 7.5) ** 2 + (dy / b) ** 2 <= 1
}
function draw(x, y) {
  if (!inside(x, y)) return
  return inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1) ? '.' : '#'
}`,
    },
    {
      title: 'String Art',
      w: 56, h: 22,
      brief: 'Join every pair of the 7 given points with a straight line of #, then mark each point with o. Draw a line from (x0, y0) to (x1, y1) in n = max(|x1 - x0|, |y1 - y0|) steps: for i = 0..n put a # at (round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)).',
      hint: 'Two nested loops over the points, one line function. Draw the o marks last.',
      budget: 350,
      given: 'const P = [[28, 1], [44, 5], [48, 13], [37, 20], [19, 20], [8, 13], [12, 5]];',
      solution: `const P = [[28, 1], [44, 5], [48, 13], [37, 20], [19, 20], [8, 13], [12, 5]];
function line(x0, y0, x1, y1) {
  const n = max(abs(x1 - x0), abs(y1 - y0))
  for (let i = 0; i <= n; i++) put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), '#')
}
for (const a of P) for (const b of P) if (a != b) line(...a, ...b)
for (const [x, y] of P) put(x, y, 'o')`,
    },
    {
      title: 'Pie Chart',
      w: 45, h: 21,
      brief: 'A pie of radius 10 centred on (22, 10), with d = hypot((x - 22) / 2, y - 10) < 10. Slices start at 12 o\'clock and go clockwise. The given list holds each slice as a percentage; slice 0 is A, slice 1 is B and so on. A cell at angle a (0 to 360 degrees, clockwise from straight up) belongs to the first slice whose running total is above a / 3.6.',
      hint: 'atan2(dx, -dy) is 0 straight up and grows clockwise. Add 2 * PI when it is negative.',
      budget: 290,
      given: 'const P = [35, 25, 20, 12, 8];',
      solution: `const P = [35, 25, 20, 12, 8];
function draw(x, y) {
  const dx = (x - 22) / 2, dy = y - 10
  if (hypot(dx, dy) >= 10) return
  let a = atan2(dx, -dy)
  if (a < 0) a += 2 * PI
  const p = a / (2 * PI) * 100
  let s = 0
  for (let i = 0; i < P.length; i++) { s += P[i]; if (p < s) return 'ABCDE'[i] }
}`,
    },
    {
      title: 'Hexagram',
      w: 56, h: 22,
      brief: 'Two filled triangles, given as x0, y0, x1, y1, x2, y2. A cell is inside a triangle when it is on the same side of all three edges (on an edge counts). Draw ^ where only the first triangle covers a cell, v where only the second does, and * where both do.',
      hint: 'The sign of (bx - ax) * (y - ay) - (by - ay) * (x - ax) tells you which side of edge a-b the point is on.',
      budget: 460,
      given: 'const T = [[28, 0, 50, 16, 6, 16], [28, 21, 6, 5, 50, 5]];',
      solution: `const T = [[28, 0, 50, 16, 6, 16], [28, 21, 6, 5, 50, 5]];
function side(ax, ay, bx, by, x, y) { return sign((bx - ax) * (y - ay) - (by - ay) * (x - ax)) }
function inside([a, b, c, d, e, f], x, y) {
  const s = [side(a, b, c, d, x, y), side(c, d, e, f, x, y), side(e, f, a, b, x, y)]
  return !s.includes(1) || !s.includes(-1)
}
function draw(x, y) {
  const p = inside(T[0], x, y), q = inside(T[1], x, y)
  if (p && q) return '*'
  if (p) return '^'
  if (q) return 'v'
}`,
    },
    {
      title: 'Spiral Galaxy',
      w: 45, h: 21,
      brief: 'Polar coordinates around (22, 10): dx = (x - 22) / 2, dy = y - 10, r = hypot(dx, dy), a = atan2(dy, dx). Let t = (r + 3 * a / PI) mod 6, always taken between 0 and 6. Inside r < 10.5, cells with t < 2 are #, cells with 3 <= t < 5 are o.',
      hint: 'JavaScript % can return negatives: use ((t % 6) + 6) % 6.',
      budget: 230,
      solution: `function draw(x, y) {
  const dx = (x - 22) / 2, dy = y - 10, r = hypot(dx, dy)
  if (r >= 10.5) return
  const t = ((r + 3 * atan2(dy, dx) / PI) % 6 + 6) % 6
  if (t < 2) return '#'
  if (t >= 3 && t < 5) return 'o'
}`,
    },
    {
      title: 'Tilted Tiles',
      w: 45, h: 21,
      brief: 'A checkerboard turned by A degrees, seen through a round window. Around (22, 10) with dx = (x - 22) / 2, dy = y - 10, rotate: u = dx cos A + dy sin A, v = dy cos A - dx sin A. Inside hypot(dx, dy) < 10.5, the cell is # when floor(u / S) + floor(v / S) is even and : when it is odd.',
      hint: 'Convert degrees to radians first. Bitwise & 1 works on negative whole numbers too.',
      budget: 280,
      given: 'const A = 30, S = 3;',
      solution: `const A = 30, S = 3;
const c = cos(A * PI / 180), s = sin(A * PI / 180)
function draw(x, y) {
  const dx = (x - 22) / 2, dy = y - 10
  if (hypot(dx, dy) >= 10.5) return
  const u = dx * c + dy * s, v = dy * c - dx * s
  return (floor(u / S) + floor(v / S)) & 1 ? ':' : '#'
}`,
    },
    {
      title: 'Polygon Parade',
      w: 56, h: 22,
      brief: 'Six filled regular polygons with 3, 4, 5 sides on the top row and 6, 7, 8 below, each drawn with its number of sides as the character. Centres are x = 8, 27, 46 and y = 5 (top) or 16 (bottom). Each has circumradius 4.4 (in the units dx = (x - cx) / 2, dy = y - cy) and one corner pointing straight up.',
      hint: 'With r and angle a measured from straight up, a point is inside an n-gon when r * cos((a mod (2PI / n)) - PI / n) <= R * cos(PI / n).',
      budget: 290,
      solution: `function draw(x, y) {
  const col = round((x - 8) / 19), row = y < 11 ? 0 : 1
  const n = 3 + row * 3 + col
  const dx = (x - 8 - col * 19) / 2, dy = y - (row ? 16 : 5)
  const r = hypot(dx, dy), s = 2 * PI / n
  const a = (atan2(dx, -dy) + 2 * PI) % s
  if (r * cos(a - PI / n) <= 4.4 * cos(PI / n)) return n
}`,
    },
    {
      title: 'Scene Painter',
      w: 56, h: 22,
      brief: 'Paint the given shapes in order, later ones on top. Each shape ends with its character. r x0 y0 x1 y1: rectangle, corners included. c cx cy rad: disc of cells with hypot((x - cx) / 2, y - cy) <= rad. t x0 y0 x1 y1 x2 y2: filled triangle (on an edge counts). l x0 y0 x1 y1: line in n = max(|dx|, |dy|) steps, rounding each point.',
      hint: 'One loop over the shapes; a small test per kind. Lines are easiest with put(), the rest by testing every cell.',
      budget: 950,
      given: `const S = [
  ['r', 0, 0, 55, 16, '.'], ['r', 0, 17, 55, 21, ','],
  ['l', 34, 4, 55, 4, '-'], ['l', 46, 0, 46, 8, '|'], ['l', 38, 0, 54, 8, '\\\\'], ['l', 54, 0, 38, 8, '/'],
  ['c', 46, 4, 2.5, 'O'], ['t', 4, 9, 17, 2, 30, 9, '^'], ['r', 7, 10, 27, 17, '#'],
  ['r', 10, 12, 13, 14, '+'], ['r', 21, 12, 24, 14, '+'], ['r', 16, 13, 18, 17, 'H'],
  ['r', 38, 13, 39, 18, '|'], ['c', 38.5, 9, 4, '@'], ['l', 17, 18, 11, 21, ':'],
];`,
      solution: `const S = [
  ['r', 0, 0, 55, 16, '.'], ['r', 0, 17, 55, 21, ','],
  ['l', 34, 4, 55, 4, '-'], ['l', 46, 0, 46, 8, '|'], ['l', 38, 0, 54, 8, '\\\\'], ['l', 54, 0, 38, 8, '/'],
  ['c', 46, 4, 2.5, 'O'], ['t', 4, 9, 17, 2, 30, 9, '^'], ['r', 7, 10, 27, 17, '#'],
  ['r', 10, 12, 13, 14, '+'], ['r', 21, 12, 24, 14, '+'], ['r', 16, 13, 18, 17, 'H'],
  ['r', 38, 13, 39, 18, '|'], ['c', 38.5, 9, 4, '@'], ['l', 17, 18, 11, 21, ':'],
];
const side = (a, b, c, d, x, y) => sign((c - a) * (y - b) - (d - b) * (x - a))
const test = {
  r: (x, y, a) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3],
  c: (x, y, a) => hypot((x - a[0]) / 2, y - a[1]) <= a[2],
  t: (x, y, a) => {
    const s = [0, 2, 4].map(i => side(a[i], a[i + 1], a[(i + 2) % 6], a[(i + 3) % 6], x, y))
    return !s.includes(1) || !s.includes(-1)
  },
}
for (const [k, ...a] of S) {
  const ch = a.pop()
  if (k == 'l') {
    const [x0, y0, x1, y1] = a, n = max(abs(x1 - x0), abs(y1 - y0))
    for (let i = 0; i <= n; i++) put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), ch)
  } else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test[k](x, y, a)) put(x, y, ch)
}`,
    },
  ],
};
