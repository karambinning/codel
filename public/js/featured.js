// Featured gallery pieces, shipped with the site so the gallery is never empty (and works without the API).
// Each one runs live in the sandbox. `output` (the thumbnail) comes from featured-snaps.js, made by running each piece in the sandbox.
// All of them are launch examples written by the Codel team; "tester" is the test account name, not a real player.
import SNAPS from './featured-snaps.js';

const P = [
  { id: 'f-matrix', title: 'matrix rain', nick: 'tester', code: `// MATRIX RAIN · columns of falling glyphs
size(64, 32)
const drops = Array.from({ length: W }, () => rand(-H, 0)), speed = Array.from({ length: W }, () => rand(6, 18))
function frame(t, dt) {
  clear()
  for (let x = 0; x < W; x++) {
    drops[x] += speed[x] * dt
    if (drops[x] - 14 > H) { drops[x] = rand(-12, 0); speed[x] = rand(6, 18) }
    const head = floor(drops[x])
    for (let k = 0; k < 14; k++) {
      const y = head - k
      if (y >= 0 && y < H) put(x, y, String.fromCharCode(33 + (x * 7 + y * 13 + floor(t * 9) * (k < 3)) % 90), k ? hsl(140, 100, 60 - k * 3.5) : '#e6fff0')
    }
  }
}
` },
  { id: 'f-paddle', title: 'paddle ball', nick: 'tester', code: `// PADDLE BALL · up/down or W/S (or drag) · first to 7
size(64, 32)
let bx, by, vx, vy, py = 16, cy = 16, ps = 0, cs = 0
function serve(d) { bx = W / 2; by = H / 2; vx = 22 * d; vy = rand(-9, 9) }
function setup() { serve(1) }
function frame(t, dt) {
  if (key('up') || key('w')) py -= 26 * dt
  if (key('down') || key('s')) py += 26 * dt
  if (mouse.down) py = mouse.y
  cy += sign(by - cy) * min(abs(by - cy), 14 * dt)
  py = max(3, min(H - 4, py)); cy = max(3, min(H - 4, cy))
  bx += vx * dt; by += vy * dt
  if (by < 1 || by > H - 2) { vy = -vy; by = max(1, min(H - 2, by)); beep(300, 30) }
  if (bx < 3 && vx < 0 && abs(by - py) < 3.5) { vx = -vx * 1.05; vy += (by - py) * 3; beep(600, 40) }
  if (bx > W - 4 && vx > 0 && abs(by - cy) < 3.5) { vx = -vx * 1.05; beep(600, 40) }
  if (bx < 0) { cs++; beep(120, 200); serve(1) }
  if (bx > W) { ps++; beep(900, 120); serve(-1) }
  if (ps > 6 || cs > 6) { ps = cs = 0 }
  clear()
  for (let y = 0; y < H; y += 2) put(W / 2, y, ':', '#1f3654')
  text(W / 2 - 4, 0, String(ps).padStart(2) + '    ' + cs, '#f5c518')
  for (let k = -2; k <= 2; k++) { put(1, py + k, '#', '#00d4ff'); put(W - 2, cy + k, '#', '#ff3355') }
  put(bx, by, 'O', '#e6f6ff')
}
` },
  { id: 'f-fire', title: 'campfire', nick: 'tester', code: `// FIRE · heat rises, drifts and cools
size(80, 40)
const f = new Array(W * H).fill(0)
function frame() {
  for (let x = 0; x < W; x++) f[(H - 1) * W + x] = abs(x - W / 2) < 26 ? (random() < .6 ? 38 : 22) : 0
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
    const s = f[(y + 1) * W + (x + rnd(3) - 1 + W) % W]
    f[y * W + x] = max(0, s - rnd(4))
  }
}
function draw(x, y, t) {
  const v = f[y * W + x]
  if (v < 3) return ' '
  return [' .:-=+*#%@'[min(9, floor(v / 4))], hsl(min(55, v * 1.5), 100, min(72, 18 + v * 1.4))]
}
` },
  { id: 'f-clock', title: 'big clock', nick: 'tester', code: `// CLOCK · the real time, in a 3x5 block font
size(64, 20)
const F = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']
function digit(n, x0, y0, col) {
  for (let i = 0; i < 15; i++) if (F[n][i] == '1') for (let a = 0; a < 2; a++) put(x0 + (i % 3) * 2 + a, y0 + floor(i / 3) * 2, '#', col), put(x0 + (i % 3) * 2 + a, y0 + floor(i / 3) * 2 + 1, '#', col)
}
function frame(t) {
  clear()
  const d = new Date(), s = [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0')).join('')
  for (let i = 0; i < 6; i++) digit(+s[i], 3 + i * 9 + floor(i / 2) * 2, 4, i < 4 ? '#00d4ff' : '#f5c518')
  if (d.getMilliseconds() < 500) for (const x of [20, 40]) { put(x, 8, '#', '#e6f6ff'); put(x, 12, '#', '#e6f6ff') }
  text(3, 17, d.toDateString().toLowerCase(), '#8aa8c4')
}
` },
  { id: 'f-life', title: 'conway life', nick: 'codel', code: `// CONWAY LIFE · click cells to flip them · space pauses · r reseeds
size(80, 40)
let g, run = true, acc = 0
function seed() { g = Array.from({ length: H }, () => Array.from({ length: W }, () => random() < .28)) }
function setup() { seed() }
function keydown(k) { if (k == ' ') run = !run; if (k == 'r') seed() }
function click(x, y) { if (g[y]) g[y][x] = !g[y][x] }
function step() {
  g = g.map((row, y) => row.map((c, x) => {
    let n = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) n += g[(y + j + H) % H][(x + i + W) % W]
    return n == 3 || (c && n == 2)
  }))
}
function frame(t, dt) { acc += dt; if (run && acc > .08) { acc = 0; step() } }
function draw(x, y, t) { return g[y][x] ? ['@', hsl((x + y) * 4 + t * 40, 90, 60)] : ' ' }
` },
  { id: 'f-tunnel', title: 'tunnel', nick: 'codel', code: `// TUNNEL · angle and 1/distance, scrolled over time
size(80, 40)
function draw(x, y, t) {
  const dx = (x - W / 2) / 2, dy = y - H / 2, d = hypot(dx, dy) + .5
  const u = atan2(dy, dx) / PI * 4 + t * .3, v = 24 / d + t * 2
  const c = (floor(u * 2) + floor(v)) % 2 ? 1 : 0, s = min(1, d / 18)
  return [' .:-=+*#%@'[floor(s * 9 * (c ? 1 : .55))], hsl(190 + v * 8, 100, 30 + s * 40)]
}
` },
  { id: 'f-globe', title: 'snow globe', nick: 'codel', code: `// SNOW GLOBE · snow falls and settles
size(64, 32)
const flakes = Array.from({ length: 160 }, () => [rand(0, 64), rand(0, 32), rand(2, 5)])
const ground = new Array(64).fill(0)
function frame(t, dt) {
  clear()
  for (let y = 0; y < 18; y++) for (let x = -y; x <= y; x++) if (y > 1 && abs(x) <= (y % 6) + y / 2) put(32 + x, 5 + y, '^', (x * 3 + y * 5) % 11 == 0 ? pick(['#ff3355', '#f5c518', '#00d4ff']) : '#3ef08a')
  put(32, 5, '*', '#f5c518'); text(31, 23, '|||', '#a0522d')
  for (const f of flakes) {
    f[1] += f[2] * dt; f[0] += sin(t + f[2] * 3) * dt * 2
    const x = floor((f[0] + 64) % 64)
    if (f[1] >= H - 1 - ground[x]) { if (ground[x] < 5) ground[x] += .15; f[1] = 0; f[0] = rand(0, 64) }
    put(x, f[1], f[2] > 3.5 ? '*' : '.', '#e6f6ff')
  }
  for (let x = 0; x < W; x++) for (let k = 0; k < floor(ground[x]); k++) put(x, H - 1 - k, '#', '#e6f6ff')
  if (ground.every((v) => v >= 5)) ground.fill(0)
}
` },
  { id: 'f-lights', title: 'tree lights', nick: 'codel', code: `// TREE LIGHTS · garlands twinkle in turn
size(40, 24)
function draw(x, y, t) {
  const dx = abs(x - 20), row = y - 2
  if (y < 3 && dx <= 1) return [y == 1 ? (dx ? '-' : '*') : dx ? ((x < 20) == (y == 0) ? '\\\\' : '/') : '|', '#f5c518']
  if (row > 0 && row < 18 && dx <= row * .9 + 1) {
    const garland = (x + y * 2) % 7 == 0
    if (garland) return ['o', ['#ff3355', '#f5c518', '#00d4ff', '#e6f6ff'][floor(t * 3 + x / 7 + y) % 4]]
    return ['^', hsl(130, 70, 28 + (dx % 3) * 6)]
  }
  if (y >= 20 && y <= 21 && dx <= 1) return ['#', '#a0522d']
  if (y == 22) return ['~', '#e6f6ff']
  return (x * 7 + y * 3 + floor(t)) % 41 == 0 ? ['.', '#8aa8c4'] : ' '
}
` },
  { id: 'f-fireplace', title: 'fireplace', nick: 'tester', code: `// FIREPLACE · stockings hung by the fire
size(64, 32)
const f = new Array(30 * 10).fill(0)
function frame(t) {
  clear()
  for (let y = 4; y < 31; y++) for (let x = 6; x < 58; x++) if (y < 8 || x < 16 || x > 47 || y > 28) put(x, y, (x + (y % 2) * 3) % 6 == 0 ? '|' : '_', '#a0522d')
  rect(4, 3, 56, 2, '=', '#e6f6ff', true)
  for (let i = 0; i < 4; i++) { const x = 12 + i * 12; text(x, 5, ' # ', '#e6f6ff'); text(x, 6, '#R#', i % 2 ? '#3ef08a' : '#ff3355'); text(x, 7, '##"', i % 2 ? '#3ef08a' : '#ff3355') }
  for (let x = 0; x < 30; x++) f[9 * 30 + x] = random() < .6 ? 30 : 12
  for (let y = 0; y < 9; y++) for (let x = 0; x < 30; x++) f[y * 30 + x] = max(0, f[(y + 1) * 30 + (x + rnd(3) - 1 + 30) % 30] - rnd(4))
  for (let y = 0; y < 10; y++) for (let x = 0; x < 30; x++) { const v = f[y * 30 + x]; if (v > 4) put(17 + x, 17 + y, ' .:-=+*#%@'[min(9, floor(v / 3))], hsl(v * 1.6, 100, 30 + v)) }
  text(18, 27, '=============================', '#6b3a1f')
}
` },
  { id: 'f-sleigh', title: 'sleigh ride', nick: 'codel', code: `// SLEIGH RIDE · across the moon, every few seconds
size(80, 24)
const art = ['  __        _ ', ' /  \\\\_     /|  _  _', '/_____\\\\===/ |-(_)(_)', '  o  o    ']
function frame(t) {
  clear()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hypot((x - 56) / 2, y - 8) < 6) put(x, y, '@', '#f0e8c8')
  for (let i = 0; i < 40; i++) put((i * 37) % W, (i * 11) % 14, (floor(t * 2) + i) % 5 ? '.' : '+', '#8aa8c4')
  const x0 = floor((t * 14) % (W + 30)) - 24, y0 = 6 + floor(sin(t * 2) * 2)
  art.forEach((r, j) => text(x0, y0 + j, r, j == 3 ? '#8aa8c4' : '#ff3355'))
  for (let x = 0; x < W; x++) put(x, 21 + floor(sin(x / 6) * .8), '~', '#e6f6ff'), put(x, 23, '#', '#e6f6ff')
}
` },
  { id: 'f-snowman', title: 'snowman', nick: 'tester', code: `// SNOWMAN · with a scarf and a gentle snowfall
size(48, 24)
function draw(x, y, t) {
  const dx = (x - 24) / 2
  const ball = (cy, r) => hypot(dx, y - cy) < r
  if (y == 2 && abs(x - 24) <= 3 || y < 2 && abs(x - 24) <= 2) return ['#', '#2a2a3a']
  if (y == 4 && (x == 22 || x == 26)) return ['o', '#04080f']
  if (y == 5 && x == 24) return ['>', '#ff8c1a']
  if (y == 7 && abs(x - 24) <= 4) return ['=', '#ff3355']
  if (y == 8 && x == 27) return ['|', '#ff3355']
  if ((y == 10 || y == 13 || y == 16) && x == 24) return ['o', '#04080f']
  if (ball(4.5, 2.6) || ball(12, 4.6) || ball(19, 3.4)) return ['@', '#e6f6ff']
  if (y == 11 && (x > 30 && x < 38) || y == 11 && (x > 10 && x < 18)) return ['-', '#a0522d']
  if (y >= 22) return ['~', '#e6f6ff']
  return (x * 13 + floor(y - t * 4) * 7) % 23 == 0 ? ['*', '#8aa8c4'] : ' '
}
` },
  { id: 'f-wrap', title: 'wrapping paper', nick: 'codel', code: `// WRAPPING PAPER · ribbons slide over a starry print
size(64, 32)
function draw(x, y, t) {
  const rx = (x - floor(t * 4)) % 32, ry = (y + floor(t * 2)) % 16
  if (abs(rx - 16) <= 1 || abs(ry - 8) <= 0) return [abs(rx - 16) == 0 || ry == 8 ? '#' : '|', '#f5c518']
  const star = (x + y * 3) % 8 == 0 && y % 4 == 1
  if (star) return ['*', '#e6f6ff']
  return [(x + y) % 2 ? '.' : ' ', (floor(x / 8) + floor(y / 4)) % 2 ? '#ff3355' : '#3ef08a']
}
` },
];

export const FEATURED = P.map((p) => {
  const s = SNAPS[p.id] || { w: 64, h: 32, rows: [] };
  return { ...p, w: s.w, h: s.h, output: s.rows, likes: 0, created: Date.UTC(2026, 11, 3), featured: true };
});
export const featuredById = (id) => FEATURED.find((p) => p.id === id) || null;
