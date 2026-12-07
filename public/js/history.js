// HISTORY: a short, original walk through the story of coding, and the "hits":
// classic programs rewritten from scratch in Codel's own draw(x, y) style.
// Every hit runs in both runtimes: the puzzle worker (for the still preview) and the studio
// (where it animates). So hits only use W, H, put-free buffers and the shared maths
// functions: abs min max floor ceil round sqrt sin cos tan atan2 hypot sign pow random PI.

export const ERAS = [
  { year: '1804', title: 'the loom that read cards', why: 'Jacquard\'s loom wove patterns from punched cards: a row of holes, a row of cloth. Pictures made from a grid of yes/no, exactly like a Codel grid.',
    art: '┌─────┐\n│● ○ ●│\n│○ ● ○│\n│● ○ ●│\n└─────┘' },
  { year: '1843', title: 'the first program', why: 'Ada Lovelace wrote out steps for Babbage\'s Analytical Engine to work out Bernoulli numbers, and guessed machines could one day make music and art.',
    art: ' ╔═╗╔═╗\n ║1║║2║\n ╚╦╝╚╦╝\n  ╚══╝ \n  ⚙ ⚙  ' },
  { year: '1936', title: 'what can be computed', why: 'Alan Turing imagined a machine with a tape, a head and a few rules, and showed it could compute anything that can be computed at all.',
    art: '[0|1|1|0|1]\n     ▲     \n   ┌─┴─┐   \n   │ q │   \n   └───┘   ' },
  { year: '1945', title: 'ENIAC', why: 'A room-sized electronic computer with 17,000 valves. Programming it meant rewiring cables, mostly done by six women mathematicians.',
    art: '▐█▌▐█▌▐█▌\n▐▓▌▐▓▌▐▓▌\n ╰─┬─┴─╯ \n   ⌁⌁⌁   ' },
  { year: '1952', title: 'the first compiler', why: 'Grace Hopper built a program that turned human-ish instructions into machine code. Code became something people could read.',
    art: ' words  \n   │    \n  ┌▼┐   \n  │C│   \n  └┬┘   \n 0101   ' },
  { year: '1957', title: 'FORTRAN', why: 'The first widely used high-level language, for scientists. Loops and formulas you could write almost like maths.',
    art: 'DO 10 I=1,N\n  X=X+I    \n10 CONTINUE' },
  { year: '1958', title: 'LISP', why: 'Code made of lists that can build more code. Still behind ideas in nearly every language, including functions you pass around.',
    art: '(((( ))))\n( λ x . x)\n(((( ))))' },
  { year: '1962', title: 'Spacewar!', why: 'Students at MIT wrote one of the first video games: two ships, a star pulling them in. Games have pushed computers forward ever since.',
    art: '  ▷    \n    ✶  \n      ◁' },
  { year: '1963', title: 'ASCII', why: '128 characters every computer agreed on: letters, digits, punctuation. The 95 you can print are every brush Codel gives you.',
    art: '! " # $ %\n& \' ( ) *\n+ , - . /' },
  { year: '1964', title: 'BASIC', why: 'A language made for beginners, so any student could program. On home computers it became the first thing millions typed.',
    art: '10 PRINT "HI"\n20 GOTO 10   ' },
  { year: '1970', title: 'the Game of Life', why: 'John Conway\'s grid of cells with four rules. Simple rules, endless surprises: gliders, guns, even working computers.',
    art: ' ·█· \n ··█ \n ███ ' },
  { year: '1972', title: 'C, Unix and Pong', why: 'C and Unix shaped how software is still built. The same year Pong put a bouncing ball in arcades everywhere.',
    art: '│   ●   │\n│       │\n│▌     ▐│' },
  { year: '1982', title: 'home computers and 10 PRINT', why: 'One line of BASIC printed / or \\ at random, forever, and a maze appeared. Proof that tiny code can make big pictures.',
    art: '╱╲╲╱╱╲\n╲╱╲╲╱╱\n╱╱╲╱╲╲' },
  { year: '1985', title: 'the demoscene', why: 'Coders competed to make the wildest music and graphics in a few kilobytes: plasma, scrollers, spinning 3D. Code as art, with a char budget.',
    art: '░▒▓█▓▒░\n▒▓█▓▒░▒\n▓█▓▒░▒▓' },
  { year: '1980s', title: 'ASCII and ANSI art', why: 'From typewriter art to bulletin boards: people drew with characters because characters were all there was. Codel lives here.',
    art: ' /\\_/\\ \n( o.o )\n > ^ < ' },
  { year: '1991', title: 'the web', why: 'Tim Berners-Lee linked documents across the internet. In 1995 JavaScript arrived, the language you write in Codel today.',
    art: ' ┌─www─┐\n─┤ ◉ ◉ ├─\n └──┬──┘\n    ⋮    ' },
  { year: '2008', title: 'open source everywhere', why: 'Sharing code in public became normal. Anyone can read, learn from and build on millions of projects.',
    art: ' fork  \n ┌─┴─┐ \n ●   ● ' },
  { year: 'today', title: 'coding with AI', why: 'You can now describe what you want and get code back. Knowing how code works is what lets you check it, fix it and make it yours.',
    art: '> make it\n  snow ▌ \n*  * *  ' },
];

const RAMP = "' .:-=+*#%@'";
export const HITS = [
  {
    id: 'maze', name: '10 PRINT maze', year: '1982', w: 64, h: 32,
    blurb: 'pick / or \\ for every cell and a maze grows out of nothing.',
    code: `// 10 PRINT: one of two slashes per cell, chosen "at random".
// The random comes from a hash of x and y, so the maze stays still.
function draw(x, y) {
  const n = sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - floor(n) < 0.5 ? '/' : '\\\\'
}
`,
    steps: ['draw is asked about every cell.', 'sin(...) * a big number, minus its floor, gives a jumbled number from 0 to 1.', 'below 0.5 → /, otherwise \\. that is the whole maze.', 'try: change 0.5 to 0.3 and see the maze lean.'],
  },
  {
    id: 'sierpinski', name: 'Sierpinski triangle', year: '1915', w: 64, h: 32,
    blurb: 'one bitwise AND draws a fractal of triangles inside triangles.',
    code: `// Sierpinski: cells where x and y share no 1-bits.
// It is also Pascal's triangle, odd numbers only.
function draw(x, y) {
  const up = H - 1 - y          // count rows from the bottom
  return (x & up) == 0 ? '#' : ' '
}
`,
    steps: ['up counts rows from the bottom, so the triangle stands upright.', 'x & up compares the two numbers in binary, bit by bit.', 'when no bit is 1 in both, the result is 0 and we ink the cell.', 'the pattern repeats at every power of two, so triangles hold triangles.', 'try: (x | y) % 3 == 0, or x ^ y.'],
  },
  {
    id: 'mandelbrot', name: 'Mandelbrot set', year: '1980', w: 80, h: 40,
    blurb: 'the famous fractal: does this point fly away, or stay forever?',
    code: `// Mandelbrot: for each cell, start at 0 and keep doing z = z*z + c.
// Count how long before z escapes. Fast escape = dim, never = solid.
const shades = ${RAMP}
function draw(x, y) {
  const cr = (x / W) * 3.2 - 2.3, ci = (y / H) * 2.4 - 1.2
  let zr = 0, zi = 0, i = 0
  while (i < 40 && zr * zr + zi * zi < 4) {
    const t = zr * zr - zi * zi + cr
    zi = 2 * zr * zi + ci
    zr = t
    i++
  }
  return i == 40 ? '@' : shades[floor(i / 40 * (shades.length - 1))]
}
`,
    steps: ['each cell is a complex number c (cr is across, ci is up and down).', 'z starts at 0 and we repeat z = z² + c.', 'if z grows past 2 it will fly off forever: stop counting.', 'the count picks a shade. points that never escape are the set itself.'],
  },
  {
    id: 'plasma', name: 'demoscene plasma', year: '1990', w: 80, h: 40,
    blurb: 'add a few waves together and let them flow.',
    code: `// Plasma: three sine waves added up, mapped to shades. t makes it move.
const shades = ' .:-=+*#%@'
function draw(x, y, t = 0) {
  const v = sin(x / 6 + t) + sin(y / 4 - t * 0.7) + sin((x + y) / 9 + t * 0.5)
  return shades[floor((v + 3) / 6 * (shades.length - 1))]
}
`,
    steps: ['sin gives a wave from -1 to 1.', 'three waves at different angles add to a number from -3 to 3.', '(v + 3) / 6 squeezes it to 0..1, which picks a shade.', 'adding t inside sin slides the waves: that is the animation.'],
  },
  {
    id: 'rule30', name: 'Rule 30', year: '1983', w: 80, h: 40,
    blurb: 'a row of cells, a rule for the next row, and chaos appears.',
    code: `// Rule 30: each new cell looks at the three cells above it.
// The rule number's bits say which patterns become ink.
const RULE = 30
const rows = [Array(W).fill(0)]
rows[0][floor(W / 2)] = 1
for (let y = 1; y < H; y++) {
  const up = rows[y - 1], row = []
  for (let x = 0; x < W; x++) {
    const n = (up[x - 1] || 0) * 4 + up[x] * 2 + (up[x + 1] || 0)
    row.push((RULE >> n) & 1)
  }
  rows.push(row)
}
function draw(x, y) {
  return rows[y][x] ? '#' : ' '
}
`,
    steps: ['the top row has one cell inked in the middle.', 'for each new cell, the three cells above make a number from 0 to 7.', 'bit n of the rule says ink or empty.', 'try RULE = 90 (Sierpinski again) or 110 (which can compute anything).'],
  },
  {
    id: 'life', name: 'Game of Life', year: '1970', w: 64, h: 32,
    blurb: 'cells live, die and are born by four rules. watch it run in the studio.',
    code: `// Conway's Game of Life. Fewer than 2 or more than 3 neighbours: die.
// Exactly 3: born. The grid wraps at the edges.
let cells = []
for (let y = 0; y < H; y++) {
  cells.push([])
  for (let x = 0; x < W; x++) {
    const n = sin(x * 91.7 + y * 47.3) * 9301.17
    cells[y].push(n - floor(n) < 0.3 ? 1 : 0)
  }
}
let wait = 0
function frame(t, dt) {
  wait += dt
  if (wait < 0.12) return
  wait = 0
  cells = cells.map((row, y) => row.map((c, x) => {
    let n = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++)
      if (i || j) n += cells[(y + j + H) % H][(x + i + W) % W]
    return n == 3 || (c && n == 2) ? 1 : 0
  }))
}
function draw(x, y) {
  return cells[y][x] ? '#' : ' '
}
`,
    steps: ['cells is a grid of 1 (alive) and 0 (empty), seeded by a hash.', 'every 0.12 seconds, frame counts each cell\'s 8 neighbours.', '3 neighbours: a cell is born. 2 or 3: it survives. anything else: it dies.', 'draw just shows the grid. try seeding with only a glider.'],
  },
  {
    id: 'torus', name: 'spinning ASCII donut', year: '2006', w: 80, h: 40,
    blurb: 'real 3D with no 3D library: points on a ring, rotated, lit and depth-sorted.',
    code: `// A torus (donut) in 3D: walk around the ring, rotate, project, light.
// buf holds the picture, zb remembers the nearest point per cell.
const shades = '.,-~:;=!*#$@'
let buf = [], zb = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  zb = Array.from({ length: H }, () => Array(W).fill(0))
  const A = t * 0.8, B = t * 0.4
  for (let j = 0; j < 6.28; j += 0.07) for (let i = 0; i < 6.28; i += 0.02) {
    const ring = 2 + cos(j), d = 1 / (sin(i) * ring * sin(A) + sin(j) * cos(A) + 5)
    const tt = sin(i) * ring * cos(A) - sin(j) * sin(A)
    const x = floor(W / 2 + W * 0.38 * d * (cos(i) * ring * cos(B) - tt * sin(B)))
    const y = floor(H / 2 + H * 0.75 * d * (cos(i) * ring * sin(B) + tt * cos(B)))
    const L = floor(8 * ((sin(j) * sin(A) - sin(i) * cos(j) * cos(A)) * cos(B) - sin(i) * cos(j) * sin(A) - sin(j) * cos(A) - cos(i) * cos(j) * sin(B)))
    if (y >= 0 && y < H && x >= 0 && x < W && d > zb[y][x]) { zb[y][x] = d; buf[y][x] = shades[max(0, L)] }
  }
}
render(1)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['the donut is a small circle (j) swept around a big circle (i).', 'each point is spun by angles A and B, which grow with time.', 'd = 1 / distance: nearer points are bigger and win the depth test (zb).', 'L is how much the surface faces the light: it picks the shade.'],
  },
  {
    id: 'starfield', name: 'starfield', year: '1980', w: 80, h: 40,
    blurb: 'fly through space: stars rush out from the middle.',
    code: `// Starfield: each star has a direction and a depth that shrinks.
// Dividing by depth makes near stars fly outwards fast.
const stars = []
for (let i = 0; i < 160; i++) {
  const n = sin(i * 127.1) * 43758.5453, m = sin(i * 311.7) * 43758.5453
  stars.push({ x: (n - floor(n)) * 2 - 1, y: (m - floor(m)) * 2 - 1, z: (i % 40) / 40 + 0.02 })
}
let buf = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  for (const s of stars) {
    const z = ((s.z - t * 0.25) % 1 + 1) % 1 + 0.02
    const x = floor(W / 2 + (s.x / z) * W * 0.1), y = floor(H / 2 + (s.y / z) * H * 0.1)
    if (x >= 0 && x < W && y >= 0 && y < H) buf[y][x] = z < 0.3 ? '*' : z < 0.6 ? '+' : '.'
  }
}
render(0)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['each star gets a fixed direction (x, y) and a depth z.', 'every frame z shrinks; when it passes 0 it wraps back to far away.', 'screen position = direction / depth, so close stars spread out fast.', 'close stars draw as *, far ones as a dot.'],
  },
  {
    id: 'pong', name: 'Pong ball bounce', year: '1972', w: 64, h: 32,
    blurb: 'a ball that bounces forever, with no if statements for the walls.',
    code: `// Pong: a "triangle wave" bounces the ball between two walls.
// bounce(v, size) goes 0 → size → 0 → size ... as v grows.
const bounce = (v, size) => size - abs((v % (size * 2)) - size)
function draw(x, y, t = 0) {
  const bx = round(bounce(t * 30 + 7, W - 5) + 2), by = round(bounce(t * 17 + 3, H - 1))
  if (x == bx && y == by) return 'O'
  if (x == 0 && abs(y - by) < 3) return '|'
  if (x == W - 1 && abs(y - by) < 3) return '|'
  if (x == floor(W / 2) && y % 2 == 0) return ':'
  return ' '
}
`,
    steps: ['bounce turns a number that keeps growing into one that goes back and forth.', 'x and y bounce at different speeds, so the ball travels at an angle.', 'the paddles just follow the ball\'s height (a perfect player!).', 'try making one paddle slower so it can miss.'],
  },
  {
    id: 'lissajous', name: 'Lissajous curve', year: '1857', w: 80, h: 40,
    blurb: 'two waves at right angles trace a looping knot, like an old oscilloscope.',
    code: `// Lissajous: x follows one sine wave, y another. Ratio 3:2 makes a knot.
let buf = []
function render(t) {
  buf = Array.from({ length: H }, () => Array(W).fill(' '))
  for (let s = 0; s < 6.283; s += 0.004) {
    const x = floor(W / 2 + sin(3 * s + t) * (W / 2 - 2))
    const y = floor(H / 2 + sin(2 * s) * (H / 2 - 1))
    buf[y][x] = '#'
  }
}
render(0.5)
function frame(t) { render(t) }
function draw(x, y) { return buf[y][x] }
`,
    steps: ['s walks once around a full turn (0 to 2π).', 'x = sin(3s), y = sin(2s): three wiggles across for every two down.', 'adding t to x shifts the phase, which makes the knot turn.', 'try ratios 5:4 or 1:1 (a circle when the phase is right).'],
  },
  {
    id: 'scroller', name: 'sine scroller', year: '1987', w: 80, h: 20,
    blurb: 'the demo classic: a message that waves across the screen.',
    code: `// Sine scroller: the message slides left, each letter riding a wave.
const msg = 'HELLO FROM CODEL * GREETINGS TO EVERY CODER *   '
function draw(x, y, t = 0) {
  const s = x + floor(t * 12)
  const row = round(H / 2 + sin(s / 5) * (H / 2 - 2))
  if (y == row) return msg[s % msg.length]
  if (y == row + 1 && msg[s % msg.length] != ' ') return '.'
  return ' '
}
`,
    steps: ['s is which letter of the message sits in column x: it grows with time, so text moves left.', 'each column\'s row comes from a sine wave, so the text waves.', 'a dot under each letter is a cheap shadow.', 'put your own message in msg.'],
  },
];
