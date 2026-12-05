// Chapter 10: masters. Fractals, 3D, simulation, mazes and a raycaster: everything from the season, at full strength.
export default {
  n: 10,
  name: 'masters',
  about: 'fractals, 3D, simulation and the final raycaster',
  levels: [
    {
      title: 'Mandelbrot',
      w: 56, h: 22,
      brief: 'Each cell is a complex number c = (-2.2 + 3x / W) + (0.11 (y - 10.5)) i. Start with z = 0 and repeat z = z * z + c while |z| <= 2, at most 27 times. If it ran n times, draw the character at index floor(n / 3) of " .:-=+*%#@".',
      hint: 'Track the real and imaginary parts as a and b: the new a is a*a - b*b + cx, the new b is 2*a*b + cy. Update both at once.',
      budget: 230,
      solution: `function draw(x, y) {
  const cx = -2.2 + 3 * x / W, cy = (y - 10.5) * .11;
  let a = 0, b = 0, n = 0;
  for (; n < 27 && a * a + b * b <= 4; n++) [a, b] = [a * a - b * b + cx, 2 * a * b + cy];
  return ' .:-=+*%#@'[n / 3 | 0];
}`,
    },
    {
      title: 'Julia',
      w: 56, h: 22,
      brief: 'Now c is fixed at -0.8 + 0.156i and the cell is the start: z = 0.058 (x - 27.5) + 0.12 (y - 10.5) i. Repeat z = z * z + c while |z| <= 2, at most 36 times. If it ran n times, draw index floor(n / 4) of " .,:;ox%#@".',
      hint: 'Same loop as the Mandelbrot, with the roles of z and c swapped.',
      budget: 220,
      solution: `function draw(x, y) {
  let a = (x - 27.5) * .058, b = (y - 10.5) * .12, n = 0;
  for (; n < 36 && a * a + b * b <= 4; n++) [a, b] = [a * a - b * b - .8, 2 * a * b + .156];
  return ' .,:;ox%#@'[n / 4 | 0];
}`,
    },
    {
      title: 'Ulam Spiral',
      w: 53, h: 21,
      brief: 'Write 1, 2, 3, ... in a square spiral on a 27 x 21 grid drawn on every other column (grid square (c, r) is at x = 2c, y = r). 1 is at the centre (13, 10), 2 is to its right, 3 above 2, then the spiral keeps turning left (anticlockwise). Draw primes as # and every other number as a dot.',
      hint: 'Walk 1 right, 1 up, 2 left, 2 down, 3 right, 3 up, ... The run length grows after every two turns.',
      budget: 330,
      solution: `const prime = (n) => {
  if (n < 2) return 0;
  for (let i = 2; i * i <= n; i++) if (n % i == 0) return 0;
  return 1;
};
let x = 13, y = 10, d = 0, n = 1;
for (let L = 1; n <= 729; L++)
  for (let t = 0; t < 2; t++, d++)
    for (let i = 0; i < L; i++) {
      put(2 * x, y, prime(n++) ? '#' : '.');
      x += [1, 0, -1, 0][d % 4];
      y += [0, -1, 0, 1][d % 4];
    }`,
    },
    {
      title: 'Hanoi',
      w: 55, h: 21,
      brief: '9 disks start on peg A and move to peg C by the shortest solution. Top: the pegs after move K = 300, centred at x = 8, 27, 46, with rods | on rows 0 to 9, disk s (1 is the smallest) drawn as 2s - 1 = signs centred on its peg, the bottom disk on row 9, and a row of - on row 10. Bottom: a timeline of the states after moves K - 54 to K in columns 0 to 54; row 11 + s shows where disk s is: . for A, + for B, # for C.',
      hint: 'You do not need recursion. On move m, a disk goes from peg (m & (m - 1)) % 3 to peg ((m | (m - 1)) + 1) % 3, for an odd number of disks.',
      budget: 520,
      given: 'const K = 300;',
      solution: `const K = 300;
const p = [[9, 8, 7, 6, 5, 4, 3, 2, 1], [], []], at = Array(10).fill(0);
for (let m = 1; m <= K; m++) {
  const s = p[(m & (m - 1)) % 3].pop(), t = ((m | (m - 1)) + 1) % 3;
  p[t].push(s);
  at[s] = t;
  if (m > K - 55) for (let d = 1; d < 10; d++) put(m - K + 54, 11 + d, '.+#'[at[d]]);
}
p.forEach((t, i) => {
  for (let y = 0; y < 10; y++) put(8 + 19 * i, y, '|');
  t.forEach((s, j) => text(9 + 19 * i - s, 9 - j, '='.repeat(2 * s - 1)));
});
text(0, 10, '-'.repeat(W));`,
    },
    {
      title: 'Bubble Sort',
      w: 54, h: 16,
      brief: 'Bubble sort the given array: one pass walks left to right and swaps each neighbour pair that is out of order. Draw it as a bar chart (value v = a column of v cells standing on row 15) three times: before sorting at x = 0, after 3 passes at x = 19, after 6 passes at x = 38. After p passes the last p bars are in their final place: draw those with =, the rest with #.',
      hint: 'Draw a snapshot when the pass count is 0, 3 and 6, then do the next pass.',
      budget: 340,
      given: 'const A = [11, 3, 15, 8, 1, 13, 6, 16, 4, 10, 2, 14, 9, 5, 12, 7];',
      solution: `const A = [11, 3, 15, 8, 1, 13, 6, 16, 4, 10, 2, 14, 9, 5, 12, 7];
for (let p = 0; p <= 6; p++) {
  if (p % 3 == 0)
    A.forEach((v, i) => {
      for (let j = 0; j < v; j++) put(p / 3 * 19 + i, 15 - j, i >= 16 - p ? '=' : '#');
    });
  for (let i = 0; i < 15; i++) if (A[i] > A[i + 1]) [A[i], A[i + 1]] = [A[i + 1], A[i]];
}`,
    },
    {
      title: 'Solid Cube',
      w: 55, h: 22,
      brief: 'Take the cube with corners (±1, ±1, ±1). Turn it by A = 0.6 about the y axis (x\' = x cos A + z sin A, z\' = z cos A - x sin A), then by B = -0.45 about the x axis (y\' = y cos B - z sin B, z\' = y sin B + z cos B). Cell (x, y) looks along +z at the point ((x - 27) / 14, (10.5 - y) / 7). Draw the first face it hits: @ for faces that were x = ±1, = for y = ±1, : for z = ±1. Where the hit point (in the cube\'s own coordinates) also has another coordinate beyond ±0.9, it is an edge: draw #.',
      hint: 'Turn the view ray back into the cube\'s frame (undo B, then undo A) and intersect it with the box -1..1 on each axis: the slab method. The axis whose entry is latest is the face you hit.',
      budget: 620,
      solution: `const A = .6, B = -.45;
const back = (X, Y, Z) => {
  const y = Y * cos(B) + Z * sin(B), z = Z * cos(B) - Y * sin(B);
  return [X * cos(A) - z * sin(A), y, X * sin(A) + z * cos(A)];
};
const D = back(0, 0, 1);
function draw(x, y) {
  const O = back((x - 27) / 14, (10.5 - y) / 7, -5);
  let tn = -1e9, tf = 1e9, k = 0;
  for (let i = 0; i < 3; i++) {
    const a = (-1 - O[i]) / D[i], b = (1 - O[i]) / D[i];
    if (min(a, b) > tn) { tn = min(a, b); k = i; }
    tf = min(tf, max(a, b));
  }
  if (tn > tf) return;
  const P = O.map((o, i) => o + tn * D[i]);
  if (P.filter((v, i) => i != k && abs(v) > .9).length) return '#';
  return '@=:'[k];
}`,
    },
    {
      title: 'Golf: Pascal Mod 7',
      w: 55, h: 22,
      brief: 'Golf level. Rows 0 to 21 of Pascal\'s triangle, centred: entry k of row r is at x = 27 - r + 2k, y = r. Draw each entry mod 7 as a digit, but 0 as a dot. Watch the dots make triangles inside triangles.',
      hint: 'C(r, k) can be built as a running product: c = c * (r - i) / (i + 1). Or add rows like the real triangle.',
      budget: 125,
      solution: `function draw(x, y) {
  let k = (x + y - 27) / 2, c = 1, i = 0;
  if (k % 1 || k < 0 || k > y) return;
  for (; i < k; ) c = c * (y - i) / ++i;
  return c % 7 || '.';
}`,
    },
    {
      title: 'Torus',
      w: 56, h: 22,
      brief: 'A torus (ring radius 1, tube radius 0.45) lies around the y axis, then is tilted by T = 1.1 about the x axis (y\' = y cos T - z sin T, z\' = y sin T + z cos T). Cell (x, y) sends a ray along +z from ((x - 27.5) / 17, (10.5 - y) / 8.5, -3). March it 30 times: t += distance to the torus, d = hypot(hypot(px, pz) - 1, py) - 0.45 in the torus\'s own coordinates. If d < 0.01 at the end it is a hit: with the unit surface normal n and light L = (-1, 1, -1) / sqrt(3), draw index floor(11.99 * (n . L)) of ".,-~:;=!*#$@", or . when n . L <= 0.',
      hint: 'Undo the tilt on each sample point. In the torus frame the normal is the point minus its nearest point on the ring circle, divided by 0.45; the light can be turned into that frame too.',
      budget: 640,
      solution: `const T = 1.1, c = cos(T), s = sin(T), k = sqrt(3);
const un = (x, y, z) => [x, y * c + z * s, z * c - y * s];
const L = un(-1 / k, 1 / k, -1 / k);
function draw(x, y) {
  const X = (x - 27.5) / 17, Y = (10.5 - y) / 8.5;
  let t = 0, d, p;
  for (let i = 0; i < 30; i++) {
    p = un(X, Y, t - 3);
    d = hypot(hypot(p[0], p[2]) - 1, p[1]) - .45;
    t += d;
  }
  if (d >= .01) return;
  const q = hypot(p[0], p[2]);
  const n = [p[0] - p[0] / q, p[1], p[2] - p[2] / q].map((v) => v / .45);
  const b = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
  return b > 0 ? '.,-~:;=!*#$@'[floor(11.99 * b)] : '.';
}`,
    },
    {
      title: 'Labyrinth',
      w: 55, h: 21,
      brief: 'Carve a maze of 27 x 10 cells: cell (c, r) is at (2c + 1, 2r + 1) and everything starts as #. Start at cell (0, 0) on a stack. Look at the top cell\'s unvisited neighbours in the order up, right, down, left; if there are k, take number rnd(k) of that list (0 based), clear it and the wall between, and push it; if none, pop. Then open the border at (0, 1) and (54, 19) and mark the only path between them with o.',
      hint: 'Carve with get and put on the grid itself: a cell is unvisited while it is still #. The solve is a recursive walk that marks o and unmarks dead ends.',
      budget: 700,
      given: 'let s = 42; const rnd = (n) => (s = s * 16807 % 2147483647) % n;',
      solution: `let s = 42; const rnd = (n) => (s = s * 16807 % 2147483647) % n;
fill('#');
put(1, 1, ' ');
const st = [[0, 0]];
while (st.length) {
  const [c, r] = st[st.length - 1];
  const nb = [[c, r - 1], [c + 1, r], [c, r + 1], [c - 1, r]].filter(([a, b]) => a >= 0 && b >= 0 && a < 27 && b < 10 && get(2 * a + 1, 2 * b + 1) == '#');
  if (!nb.length) { st.pop(); continue; }
  const [a, b] = nb[rnd(nb.length)];
  put(c + a + 1, r + b + 1, ' ');
  put(2 * a + 1, 2 * b + 1, ' ');
  st.push([a, b]);
}
put(0, 1, ' ');
put(54, 19, ' ');
const go = (x, y) => {
  if (x < 0 || x > 54 || get(x, y) != ' ') return 0;
  put(x, y, 'o');
  if (x == 54 && y == 19) return 1;
  if (go(x + 1, y) || go(x, y + 1) || go(x - 1, y) || go(x, y - 1)) return 1;
  put(x, y, ' ');
  return 0;
};
go(0, 1);`,
    },
    {
      title: 'Raycaster',
      w: 56, h: 22,
      brief: 'Render the first-person view of map M (row y, char x; # is wall) from (X, Y) facing angle A, where direction (cos A, sin A) has y going down the rows. Column x casts the ray r = (cos A - 0.66 k sin A, sin A + 0.66 k cos A) with k = (2x + 1) / W - 1. Follow it cell by cell until it enters a # cell: d is the ray length t (point = (X, Y) + t r) where it crossed into that cell, and side is 0 if it crossed a vertical grid line, 1 if a horizontal one. Row y with v = y + 0.5 - 11 is wall when |v| < 11 / d, drawn as "@&%#*+=~:"[min(8, floor(1.5 d) + 2 side)], or as | when x > 0 and the hit differs from column x - 1 (other side, or for side 0 another cell x, for side 1 another cell y). Below the wall (v > 0) is floor: the point (X, Y) + (11 / v) r is - on tiles where floor(px) + floor(py) is even, . where it is odd. Above is empty.',
      hint: 'This is the classic DDA raycaster: keep the distance to the next vertical and the next horizontal grid line, and always step across whichever is nearer. The floor uses the same ray, scaled by 11 / v.',
      budget: 880,
      given: "const M = ['################', '#.......#......#', '#.##.##.#.####.#', '#.#...........##', '#...#.##.##.#..#', '#.#.#......#.#.#', '#.#...####.....#', '#.##.#....#.##.#', '#......##......#', '################'];\nconst X = 1.5, Y = 8.5, A = -0.35;",
      solution: `const M = ['################', '#.......#......#', '#.##.##.#.####.#', '#.#...........##', '#...#.##.##.#..#', '#.#.#......#.#.#', '#.#...####.....#', '#.##.#....#.##.#', '#......##......#', '################'];
const X = 1.5, Y = 8.5, A = -0.35;
let last;
for (let x = 0; x < W; x++) {
  const k = (2 * x + 1) / W - 1, rx = cos(A) - .66 * k * sin(A), ry = sin(A) + .66 * k * cos(A);
  const ax = abs(1 / rx), ay = abs(1 / ry);
  let mx = floor(X), my = floor(Y), side;
  let tx = (rx < 0 ? X - mx : mx + 1 - X) * ax, ty = (ry < 0 ? Y - my : my + 1 - Y) * ay;
  while (M[my][mx] != '#')
    if (tx < ty) { tx += ax; mx += sign(rx); side = 0; }
    else { ty += ay; my += sign(ry); side = 1; }
  const d = side ? ty - ay : tx - ax, id = side ? 'y' + my : mx;
  for (let y = 0; y < H; y++) {
    const v = y + .5 - 11, r = 11 / v;
    if (abs(v) < 11 / d) put(x, y, x && id !== last ? '|' : '@&%#*+=~:'[min(8, floor(1.5 * d) + 2 * side)]);
    else if (v > 0) put(x, y, (floor(X + r * rx) + floor(Y + r * ry)) % 2 ? '.' : '-');
  }
  last = id;
}`,
    },
  ],
};
