// Puzzle definitions. Every target is produced by a reference draw(x, y, W, H, P)
// function, so every puzzle is provably solvable with the same API players use.
// Shared by the browser and the API.

const { abs, sqrt, sin, cos, round, floor, min, max, hypot, atan2, PI } = Math;

/* ------------------------------------------------------------------ */
/*  ADVENT 2026 — 25 doors, door N unlocks on 1–25 December (local).   */
/*  Launch is 3 December, so doors 1–3 all open on launch day.          */
/* ------------------------------------------------------------------ */

export const ADVENT_YEAR = 2026;
export const LAUNCH = '2026-12-03';

export const ADVENT = [
  { n: 1, title: 'Frosted Window', icon: '[#]', w: 21, h: 9, hint: 'Ink only the edges: x==0, y==0, x==W-1, y==H-1.',
    draw: (x, y, W, H) => (x == 0 || y == 0 || x == W - 1 || y == H - 1 ? '#' : ' ') },

  { n: 2, title: 'Let It Snow', icon: '*.*', w: 21, h: 9, hint: 'Snow falls on a slanted repeating pattern. Try the % operator.',
    draw: (x, y) => ((x + y * 3) % 7 == 0 ? '*' : ' ') },

  { n: 3, title: 'O Tannenbaum', icon: '/\\', w: 21, h: 11, hint: 'Each row of the tree is one wider on each side. abs(x - centre) <= y.',
    draw: (x, y) => {
      if (y < 9 && abs(x - 10) <= y) return '*';
      if (y >= 9 && abs(x - 10) <= 1) return '#';
      return ' ';
    } },

  { n: 4, title: 'Wrapped Up', icon: '[+]', w: 19, h: 9, hint: 'A box with a ribbon crossing through the middle row and column.',
    draw: (x, y, W, H) => {
      if (x == 9 || y == 4) return '+';
      if (x == 0 || y == 0 || x == W - 1 || y == H - 1) return '#';
      return ' ';
    } },

  { n: 5, title: 'Candy Stripes', icon: '///', w: 24, h: 8, hint: 'Diagonal stripes two cells thick. Think (x + y) % 4.',
    draw: (x, y) => ((x + y) % 4 < 2 ? '/' : ' ') },

  { n: 6, title: 'Little Candle', icon: '_|_', w: 15, h: 11, hint: 'Flame, wick, a block of wax and a plate.',
    draw: (x, y, W, H) => {
      if (y == 0 && x == 7) return '*';
      if (y == 1 && x == 7) return '|';
      if (y >= 2 && y < H - 1 && abs(x - 7) <= 3) return '#';
      if (y == H - 1 && abs(x - 7) <= 6) return '=';
      return ' ';
    } },

  { n: 7, title: 'Snowflake', icon: '\\|/', w: 21, h: 11, hint: 'Four lines through the centre. Cells are tall, so diagonals move 2 across per 1 down.',
    draw: (x, y) => {
      const dx = x - 10, dy = y - 5;
      if (!dx && !dy) return '*';
      if (dy == 0) return '-';
      if (dx == 0) return '|';
      if (dx == 2 * dy) return '\\';
      if (dx == -2 * dy) return '/';
      return ' ';
    } },

  { n: 8, title: 'Bauble', icon: '(o)', w: 21, h: 11, hint: 'A circle (squash x by 2) with a stripe and a little hanger.',
    draw: (x, y) => {
      if (y == 0 && x == 10) return '|';
      if (y == 1 && abs(x - 10) <= 1) return '=';
      const d = hypot((x - 10) / 2, y - 6);
      if (d <= 4.6) return y == 6 ? '~' : 'o';
      return ' ';
    } },

  { n: 9, title: 'Snowman', icon: '8', w: 17, h: 13, hint: 'Two stacked circles: a small head and a big body.',
    draw: (x, y) => {
      const head = hypot((x - 8) / 2, y - 2), body = hypot((x - 8) / 2, y - 8.5);
      if (head <= 2.3) return (y == 1 && abs(x - 8) == 1) ? '.' : '@';
      if (body <= 3.8) return (x == 8 && y % 2 == 0) ? '.' : 'O';
      return ' ';
    } },

  { n: 10, title: 'Jingle Bell', icon: '/^\\', w: 17, h: 10, hint: 'Rows get wider as you go down, then a rim and a clapper.',
    draw: (x, y) => {
      const dx = abs(x - 8);
      if (y == 0) return dx == 0 ? '|' : ' ';
      if (y <= 7) return dx <= floor(y / 2) + 1 ? '#' : ' ';
      if (y == 8) return dx <= 7 ? '=' : ' ';
      if (y == 9) return dx == 0 ? 'o' : ' ';
      return ' ';
    } },

  { n: 11, title: 'Wreath', icon: '(@)', w: 21, h: 11, hint: 'A ring (two radii) with berries sprinkled in, and a bow at the bottom.',
    draw: (x, y) => {
      if (y == 10 && abs(x - 10) <= 1) return x == 10 ? 'x' : (x < 10 ? '>' : '<');
      const d = hypot((x - 10) / 2, y - 5);
      if (d >= 2.6 && d <= 4.8) return (x + y) % 5 == 0 ? '@' : '%';
      return ' ';
    } },

  { n: 12, title: 'Stocking', icon: '|_', w: 15, h: 11, hint: 'A fluffy cuff, a long leg, and a foot pointing right.',
    draw: (x, y) => {
      if (y <= 1) return x >= 2 && x <= 9 ? '=' : ' ';
      if (y <= 7) return x >= 3 && x <= 8 ? '#' : ' ';
      if (y <= 9) return x >= 3 && x <= 12 ? '#' : ' ';
      return ' ';
    } },

  { n: 13, title: 'Icicles', icon: '|v|', w: 25, h: 6, hint: 'A roof line, then each column drips a different length. (x * 7) % 6 is a good length.',
    draw: (x, y) => {
      if (y == 0) return '=';
      const len = (x * 7) % 6;
      if (y < len) return '|';
      if (y == len) return 'v';
      return ' ';
    } },

  { n: 14, title: 'Crescent Moon', icon: ' )', w: 21, h: 11, hint: 'One circle minus another, shifted. Plus a few stars.',
    draw: (x, y) => {
      const a = hypot((x - 10) / 2, y - 5), b = hypot((x - 13) / 2, y - 3.5);
      if (a <= 4.8 && b > 4) return '#';
      if (a > 5.5 && (x * 7 + y * 13) % 17 == 0) return '.';
      return ' ';
    } },

  { n: 15, title: 'Fairy Lights', icon: '~o~', w: 27, h: 6, hint: 'A sine-wave wire, with a bulb hanging under every 4th column.',
    draw: (x, y) => {
      const wire = round(2 + 2 * sin(x / 3));
      if (y == wire) return '~';
      if (x % 4 == 1 && y == wire + 1) return 'o';
      return ' ';
    } },

  { n: 16, title: 'Fireplace Bricks', icon: '_|_', w: 24, h: 8, hint: 'Brick rows: every other row shifts the joints by 3.',
    draw: (x, y) => {
      const off = y % 2 ? 0 : 3;
      return (x + off) % 6 == 0 ? '|' : '_';
    } },

  { n: 17, title: 'Gingerbread House', icon: '/\\#', w: 23, h: 12, hint: 'A sloped roof, walls, a window and a door.',
    draw: (x, y) => {
      const dx = x - 11;
      if (y <= 5) {
        if (dx == -2 * y) return '/';
        if (dx == 2 * y) return '\\';
        if (abs(dx) < 2 * y) return y == 5 ? '=' : ' ';
        return ' ';
      }
      if (x < 2 || x > 20) return ' ';
      if (x == 2 || x == 20) return '|';
      if (y == 11) return '_';
      if (y >= 8 && abs(dx) <= 1) return '#';
      if (y == 7 && (x == 6 || x == 16)) return '+';
      return ' ';
    } },

  { n: 18, title: 'Christmas Cracker', icon: '>=<', w: 25, h: 9, hint: 'A tube of = in the middle with flared ends.',
    draw: (x, y) => {
      const dy = abs(y - 4);
      if (x >= 7 && x <= 17) return dy <= 2 ? '=' : ' ';
      if (x < 7) return dy <= floor((7 - x) / 2) + 1 ? '>' : ' ';
      return dy <= floor((x - 17) / 2) + 1 ? '<' : ' ';
    } },

  { n: 19, title: 'Northern Lights', icon: '~~~', w: 30, h: 10, hint: 'Two sine bands, out of phase, over a mountain ridge.',
    draw: (x, y, W, H) => {
      if (y == round(3 + 2 * sin(x / 4))) return '~';
      if (y == round(4 + 2 * sin(x / 4 + 2))) return '-';
      if (y >= H - 1 - abs((x % 10) - 5) / 2.5) return '^';
      return ' ';
    } },

  { n: 20, title: 'Holly', icon: '%o%', w: 21, h: 9, hint: 'Two diamond leaves and three berries.',
    draw: (x, y) => {
      if ((y == 3 && x == 10) || (y == 4 && abs(x - 10) == 1)) return 'o';
      const l = abs(x - 5) / 2 + abs(y - 4), r = abs(x - 15) / 2 + abs(y - 4);
      if (l <= 3 || r <= 3) return '%';
      return ' ';
    } },

  { n: 21, title: 'North Star', icon: '-*-', w: 21, h: 11, hint: 'Long horizontal and vertical rays, short diagonal sparkles.',
    draw: (x, y) => {
      const dx = x - 10, dy = y - 5;
      if (!dx && !dy) return '*';
      if (dy == 0) return '-';
      if (dx == 0) return '|';
      if (abs(dy) <= 2 && abs(dx) == 2 * abs(dy)) return '+';
      return ' ';
    } },

  { n: 22, title: 'Christmas Pudding', icon: '~#~', w: 21, h: 11, hint: 'A round pudding, icing on top, holly on the very top.',
    draw: (x, y) => {
      if (y == 0 && abs(x - 10) <= 1) return x == 10 ? 'o' : '%';
      const d = hypot((x - 10) / 2, y - 5.5);
      if (d <= 4.7) return y <= 3 ? '~' : '#';
      return ' ';
    } },

  { n: 23, title: 'Chimney Smoke', icon: 'o#', w: 21, h: 12, hint: 'A brick chimney with smoke puffs drifting up and right.',
    draw: (x, y) => {
      if (y >= 6 && x >= 6 && x <= 14) {
        if (y == 6) return '=';
        return (x + (y % 2 ? 0 : 2)) % 4 == 0 ? '|' : '_';
      }
      for (let i = 0; i < 3; i++) {
        if (hypot((x - (10 + i * 3)) / 2, y - (4 - i * 1.6)) <= 1 + i * 0.2) return 'o';
      }
      return ' ';
    } },

  { n: 24, title: 'Christmas Eve', icon: '*\\', w: 27, h: 10, hint: 'A shooting-star trail across a night sky over snowy roofs.',
    draw: (x, y, W, H) => {
      if (x == 2 * y + 3 && y < 6) return y == 5 ? '*' : '.';
      if (y >= H - 3) {
        const roof = abs((x % 9) - 4);
        if (y == H - 3 + floor(roof / 2)) return '^';
        if (y > H - 3 + floor(roof / 2)) return '#';
      }
      if ((x * 7 + y * 11) % 19 == 0) return '+';
      return ' ';
    } },

  { n: 25, title: 'The Grand Tree', icon: '*^*', w: 25, h: 15, hint: 'Star, edges, ornaments, trunk, snow. Everything you learned.',
    draw: (x, y, W, H) => {
      const dx = x - 12;
      if (y == 0) return dx == 0 ? '*' : ' ';
      if (y <= 11) {
        if (dx == -y) return '/';
        if (dx == y) return '\\';
        if (abs(dx) < y) return (x + y) % 4 == 0 ? 'o' : '^';
        return ' ';
      }
      if (y <= 13) return abs(dx) <= 1 ? '#' : ' ';
      return '=';
    } },
];

/* ------------------------------------------------------------------ */
/*  STANDARD DAILY — three puzzles a day (easy / medium / hard).        */
/*  P is a 2-char palette that rotates, so each shape returns in a      */
/*  fresh variant instead of repeating.                                 */
/* ------------------------------------------------------------------ */

const PALETTES = ['#.', '*+', '@o', 'X-', '%=', 'O:'];

const EASY = [
  { title: 'Frame', w: 21, h: 9, draw: (x, y, W, H, P) => (x == 0 || y == 0 || x == W - 1 || y == H - 1 ? P[0] : ' ') },
  { title: 'Slope', w: 21, h: 9, draw: (x, y, W, H, P) => (x == 2 * y ? P[0] : x < 2 * y ? P[1] : ' ') },
  { title: 'Checkers', w: 20, h: 8, draw: (x, y, W, H, P) => ((floor(x / 2) + y) % 2 ? P[0] : ' ') },
  { title: 'Pillars', w: 21, h: 8, draw: (x, y, W, H, P) => (x % 4 == 0 ? P[0] : y == H - 1 ? P[1] : ' ') },
  { title: 'Plus', w: 21, h: 9, draw: (x, y, W, H, P) => (x == 10 || y == 4 ? P[0] : ' ') },
  { title: 'Cross', w: 21, h: 11, draw: (x, y, W, H, P) => (x == 2 * y || x == 20 - 2 * y ? P[0] : ' ') },
  { title: 'Stairs', w: 24, h: 8, draw: (x, y, W, H, P) => (floor(x / 3) <= y ? P[0] : ' ') },
  { title: 'Rain', w: 21, h: 9, draw: (x, y, W, H, P) => ((x * 3 + y) % 5 == 0 ? P[1] : ' ') },
  { title: 'Ruler', w: 25, h: 4, draw: (x, y, W, H, P) => (y == 3 ? P[0] : x % 5 == 0 && y >= 1 ? P[1] : x % 10 == 0 ? P[1] : ' ') },
  { title: 'Ladder', w: 11, h: 11, draw: (x, y, W, H, P) => (x == 2 || x == 8 ? P[0] : y % 2 == 0 && x > 2 && x < 8 ? P[1] : ' ') },
  { title: 'Half & Half', w: 20, h: 8, draw: (x, y, W, H, P) => (x < W / 2 ? P[0] : P[1]) },
  { title: 'Dotted Box', w: 19, h: 9, draw: (x, y, W, H, P) => (x == 0 || y == 0 || x == W - 1 || y == H - 1 ? P[0] : (x + y) % 2 == 0 ? P[1] : ' ') },
];

// Medium: real pictures from slope characters. Code budget 400 chars, so the answer cannot be pasted in.
const MEDIUM = [
  { title: 'Brick Pyramid', w: 33, h: 14, desc: 'slopes, a base and offset bricks', draw: (x, y, W, H, P, V) => {
      const d = x - 13 - floor(V[0] * 7);
      if (y == 13) return '_';
      if (d == -y - 1) return '/';
      if (d == y + 1) return '\\';
      if (abs(d) > y) return ' ';
      return y % 2 ? '_' : (x + floor(V[1] * 4) + (y / 2) % 2 * 2) % 4 == 0 ? '|' : ' ';
    } },
  { title: 'Brick Wall', w: 34, h: 13, desc: 'running bond with a round window', draw: (x, y, W, H, P, V) => {
      const d = hypot((x - 8 - floor(V[0] * 18)) / 2, y - 4 - floor(V[1] * 5));
      if (d < 3.4) return d > 2.6 ? 'o' : ' ';
      if (y % 2 == 0) return '_';
      return (x + floor(V[2] * 6) + (y % 4 == 1 ? 0 : 3)) % 6 == 0 ? '|' : ' ';
    } },
  { title: 'Argyle', w: 32, h: 12, desc: 'a lattice of diamonds with dotted centres', draw: (x, y, W, H, P, V) => {
      const X = x + floor(V[0] * 8), a = (X + 2 * y) % 8, b = (X - 2 * y + 64) % 8;
      if (a == 0) return '/';
      if (b == 0) return '\\';
      return (X % 8 == 4 && y % 4 == 0) || (X % 8 == 0 && y % 4 == 2) ? 'o.*'[floor(V[1] * 3)] : (X + y) % 2 ? ' ' : '.';
    } },
  { title: 'Chevrons', w: 32, h: 12, desc: 'zigzag rows framed by bands', draw: (x, y, W, H, P, V) => {
      const r = (y + floor(V[2] * 4)) % 4, p = (x + floor(V[0] * 4)) % 4;
      if (r == 3) return '=~#-'[floor(V[1] * 4)];
      if (r == 0) return p == 1 ? '/' : p == 2 ? '\\' : ' ';
      if (r == 1) return p == 0 ? '/' : p == 3 ? '\\' : ' ';
      return p == 3 ? '/' : p == 0 ? '\\' : ' ';
    } },
  { title: 'House', w: 31, h: 15, desc: 'roof slopes, walls, door, windows, chimney', draw: (x, y, W, H, P, V) => {
      const d = x - 15, a = abs(d), e = d - floor(V[0] * 5) + 2, r = 8 + floor(V[1] * 2);
      if (y < 7) return d == -2 * y ? '/' : d == 2 * y ? '\\' : (x == 20 || x == 22) && y && y < 3 + (x > 21) ? '|' : (y == 0 && x == 21) || (y == 6 && a < 12) ? '_' : ' ';
      if (a == 11) return '|';
      if (y == 14) return a < 11 ? '_' : ' ';
      if (y > 9 && abs(e) == 2) return '|';
      if (y == 9 && abs(e) < 2) return '_';
      if (y == 12 && e == 1) return 'o';
      return abs(a - 7.5) < 3 && y >= r && y <= r + 2 ? (y - r - 1 || x % 2 ? '_ -'[y - r] : '|') : ' ';
    } },
  { title: 'Envelope', w: 31, h: 13, desc: 'a framed letter with a folded flap and a seal', draw: (x, y, W, H, P, V) => {
      if (y == 0 || y == 12) return x > 0 && x < 30 ? '_' : ' ';
      if (x == 0 || x == 30) return '|';
      const d = abs(x - 15);
      if (y < 8 && d == 15 - 2 * y) return x < 15 ? '\\' : '/';
      if (y == 8 && d <= 1) return x == 15 ? '@*$&'[floor(V[0] * 4)] : x < 15 ? '(' : ')';
      if (y > 8 && d == 2 * (y - 8) + 4 + floor(V[1] * 4)) return x < 15 ? '/' : '\\';
      return ' ';
    } },
  { title: 'Sunburst', w: 35, h: 15, desc: 'a ringed sun with rays chosen by angle', draw: (x, y, W, H, P, V) => {
      const dx = (x - 17) / 2, dy = y - 7, d = hypot(dx, dy), r = 2.4 + V[0];
      if (d < r + .9) return d > r ? 'O' : d < 1 ? '@*o'[floor(V[2] * 3)] : ' ';
      if (d < r + 1.8 || d > 6.4 + V[1]) return ' ';
      const a = (atan2(dy, dx) + 2 * PI) % PI, k = round(a / (PI / 4));
      return abs(d * sin(a - k * PI / 4)) < .4 ? '-\\|/'[k % 4] : ' ';
    } },
  { title: 'Shaded Ball', w: 32, h: 14, desc: 'a five-step light ramp and a cast shadow', draw: (x, y, W, H, P, V) => {
      const lx = V[0] * 1.6 - .8, nx = (x - 15) / 12, ny = (y - 6) / 6, r = nx * nx + ny * ny;
      if (r < .97) return ' .:oO@'[min(5, max(1, floor((lx * nx - .6 * ny + .55 * sqrt(1 - r)) * 5 + 1.5)))];
      return hypot((x - 15 + lx * 8) / 13, (y - 12.3) / 1.1) < 1 ? '~' : ' ';
    } },
  { title: 'Staircase', w: 30, h: 14, desc: 'treads, risers and a shaded underside', draw: (x, y, W, H, P, V) => {
      const w = 3 + floor(V[0] * 2), h = 1 + floor(V[2] * 2), o = floor(V[1] * 10), s = floor((x + o) / w), top = max(1, 12 - h * s);
      if (y == 13) return '_';
      if ((x + o) % w == 0 && s && y >= top && y < top + h) return '|';
      if (y == top) return '_';
      return y > top && (x + y) % (2 + o % 2) ? ".:'"[floor(V[0] * 10) % 3] : ' ';
    } },
  { title: 'Sea & Boat', w: 34, h: 14, desc: 'rolling waves, a small boat and a moon', draw: (x, y, W, H, P, V) => {
      const w = 9 + round(sin(x / 3 + V[2] * 6) * 1.2), b = 6 + floor(V[0] * 12), m = b < 13 ? 27 : 4, d = x - b;
      if (y >= w) return y == w || (x + y * 2) % 5 == 0 ? '~' : ' ';
      if (y == 7 && abs(d) < 5) return d == -4 ? '\\' : d == 4 ? '/' : '_';
      if (y > 1 && y < 7 && !d) return '|';
      if (y > 1 && y < 7 && d == y - 1) return '\\';
      if (hypot((x - m) / 2, y - 3) < 2.2 && hypot((x - m - 1.4) / 2, y - 2.6) > 1.8) return '(';
      return (x * 5 + y * 3) % 17 ? ' ' : '.';
    } },
  { title: 'Honeycomb', w: 32, h: 12, desc: 'hexagons from / \\ and _', draw: (x, y, W, H, P, V) => {
      const c = (x + floor(V[0] * 6)) % 6;
      if (y == 0) return c == 1 || c == 2 ? '_' : ' ';
      if (y % 4 == 2 && c == 5 || y % 4 == 0 && c == 2 && 0) return ' ';
      if (y % 2 && (c == 1 || c == 2) && (floor((x + floor(V[0] * 6)) / 6) + floor(y / 2)) % 2) return ' .o*'[floor(V[1] * 4)];
      if (y % 2) return c == 0 ? '/' : c == 3 ? '\\' : c > 3 ? '_' : ' ';
      return c == 0 ? '\\' : c == 3 ? '/' : c && c < 3 ? '_' : ' ';
    } },
  { title: 'Crosshair', w: 33, h: 15, desc: 'three rings, a cross and tick marks', draw: (x, y, W, H, P, V) => {
      const dx = (x - 16) / 2, dy = y - 7, d = hypot(dx, dy), q = floor(V[0] * 3), g = 1.5 + floor(V[1] * 3) * .5, tk = 3 + floor(V[2] * 2);
      if (!dx && !dy) return '+';
      if (d < 1.5) return ' ';
      if (x == 16) return dy % 2 ? '|' : '+';
      if (y == 7) return (x - 16) % tk ? '-' : '+';
      for (let i = 0; i < 3; i++) if (abs(d - 3 - i * g) < .4) return '.oO'[(i + q) % 3];
      return ' ';
    } },
];

// Hard: ASCII art. Line art picks / \\ | _ - per cell from the edge angle; plus 3D, lighting, fractal shading.
// Code budget 1000 chars, so you have to find the structure.
// Line art: segments [x1, y1, x2, y2] (integer = cell centre). Each cell is sampled 3x3 and gets the glyph that fits best.
function L(x, y, S) {
  let m = 0, o = ' ', b = 9;
  for (let j = 0; j < 9; j++) {
    const p = x + (j % 3 - 1) / 3, q = y + ((j / 3 | 0) - 1) / 3;
    for (const [a, c, d, e] of S) {
      const u = d - a, v = (e - c) * 2, s = p - a, w = (q - c) * 2, t = max(0, min(1, (s * u + w * v) / (u * u + v * v || 1)));
      if (hypot(s - t * u, w - t * v) < .3) { m |= 1 << j; break; }
    }
  }
  [0, 448, 56, 146, 292, 84, 273, 222, 435, 219, 438, 128, 2, 186].forEach((g, i) => {
    let n = 0;
    for (let v = m ^ g; v; v >>= 1) n += v & 1;
    if (n < b) { b = n; o = " _-||/\\/\\||.'+"[i]; }
  });
  return o;
}

// G: closed polygon through points -> segments. Ring of n points around (cx, cy), x radius rx, y radius ry.
function G(pts) { return pts.map((p, i) => [...p, ...pts[(i + 1) % pts.length]]); }
function O(cx, cy, rx, ry, n = 16) { return G(Array.from({ length: n }, (_, i) => [cx + rx * cos(i * 2 * PI / n), cy + ry * sin(i * 2 * PI / n)])); }

// Rotate + perspective-project 3D points, then join edges.
function W3(V, E, cx, cy, s, a, b) {
  const p = V.map(([x, y, z]) => {
    const X = x * cos(a) - z * sin(a), Z = x * sin(a) + z * cos(a), Y = y * cos(b) - Z * sin(b), Q = y * sin(b) + Z * cos(b), k = 5 / (Q + 5);
    return [cx + X * k * s, cy + Y * k * s / 2];
  });
  return E.map(([i, j]) => [...p[i], ...p[j]]);
}

// Donut buffer for angles A, B (after Andy Sloane's famous donut.c): walk the torus surface, project each point, keep the nearest, shade by its normal.
function T(A, B) {
  if (T.k == A + ',' + B) return T.b;
  const b = Array(48 * 22).fill(' '), z = Array(48 * 22).fill(0), e = sin(A), g = cos(A), m = cos(B), n = sin(B);
  for (let j = 0; j < 6.28; j += .05) for (let i = 0; i < 6.28; i += .015) {
    const c = sin(i), d = cos(j), f = sin(j), h = d + 2, D = 1 / (c * h * e + f * g + 5), l = cos(i), t = c * h * g - f * e;
    const X = floor(24 + 22 * D * (l * h * m - t * n)), Y = floor(12 + 12 * D * (l * h * n + t * m)), o = X + 48 * Y;
    const N = floor(8 * ((f * e - c * d * g) * m - c * d * e - f * g - l * d * n));
    if (Y >= 0 && Y < 22 && X >= 0 && X < 48 && D > z[o]) { z[o] = D; b[o] = '.,-~:;=!*#$@'[max(0, N)]; }
  }
  T.k = A + ',' + B;
  return (T.b = b);
}

const HARD = [
  { title: 'Sailboat', w: 48, h: 22, lib: [L, G, O], desc: 'line art: every edge picks / \\ | _ - by its angle', draw: (x, y, W, H, P, V) => {
      const k = floor(V[0] * 14) - 7, sx = k < 0 ? 40 : 7;
      const c = L(x - k, y, [[24, 1, 24, 15.3], [25, 2, 38, 14.3], [38, 14.3, 25, 14.3], [23, 4, 12, 14.3], [12, 14.3, 23, 14.3],
        [7, 15.3, 41, 15.3], [7, 15.3, 11, 18.3], [41, 15.3, 37, 18.3], [11, 18.3, 37, 18.3]]);
      const s = c != ' ' ? c : L(x, y, O(sx, 4, 3 + V[1] * 2, 1.6 + V[1], 12));
      return s != ' ' ? s : y > 18 && (x + y * 3 + floor(V[2] * 7)) % 7 == 0 ? '~' : ' ';
    } },
  { title: 'Wire Cube', w: 48, h: 22, lib: [L, W3], desc: 'rotate 3D corners, project with perspective, draw 12 edges', draw: (x, y, W, H, P, V) =>
      L(x, y, W3([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]], 24, 11, 12, .3 + V[0], .25 + V[1] * .5)) },
  { title: 'Lighthouse', w: 48, h: 22, lib: [L], desc: 'a tapered tower, light beams and a rocky shore', draw: (x, y, W, H, P, V) => {
      const u = 1 + floor(V[0] * 3), v = 6 + floor(V[1] * 3);
      const c = L(x, y, [[20, 20, 21.5, 6], [28, 20, 26.5, 6], [20.6, 14, 27.4, 14], [21.1, 10, 26.9, 10], [20, 6, 28, 6], [20, 3, 20, 6], [28, 3, 28, 6],
        [19, 3, 24, 0], [24, 0, 29, 3], [19, 3, 29, 3], [18, 4, 5, u], [18, 5, 5, v], [30, 4, 43, u], [30, 5, 43, v], [13, 21, 17, 19.3], [17, 19.3, 31, 19.3], [31, 19.3, 35, 21]]);
      return c != ' ' ? c : y > 19 && (x + y + floor(V[2] * 4)) % 4 == 0 ? '~' : y == 5 && x > 20 && x < 28 ? '*' : ' ';
    } },
  { title: 'Skyline', w: 48, h: 22, lib: [L, G, O], desc: 'outlined towers with lit windows under a full moon', draw: (x, y, W, H, P, V) => {
      const B = [[1, 8, 12], [9, 16, 6], [17, 21, 14], [22, 31, 4], [32, 37, 10], [38, 46, 13]].map(([a, b, t], i) => [a, b, max(6, t + round(sin(i * 2 + V[0] * 6) * 3))]);
      const S = [...O(6 + floor(V[1] * 36), 2.5, 3, 1.5, 10)];
      for (const [a, b, t] of B) S.push(...G([[a, 21], [a, t], [b, t], [b, 21]]));
      const c = L(x, y, S);
      if (c != ' ') return c;
      for (const [a, b, t] of B) if (x > a && x < b && y > t + 1 && y < 20) return (x - a) % 3 == 2 && y % 2 == 0 ? '#' : ' ';
      return y < 12 && (x * 11 + y * 17) % 41 == 0 ? '.' : ' ';
    } },
  { title: 'Mirror Lake', w: 48, h: 22, lib: [L], desc: 'a ridgeline and its reflection in rippled water', draw: (x, y, W, H, P, V) => {
      const a = 4 + floor(V[0] * 4), b = 1 + floor(V[1] * 3), c = 5 + floor(V[2] * 4);
      const S = [[0, 13, 8, a], [8, a, 13, 9], [13, 9, 21, b], [21, b, 29, 10], [29, 10, 34, c], [34, c, 47, 15], [6, a + 2, 10, a + 2], [19, b + 2, 23, b + 2]];
      if (y == 15) return '_';
      if (y < 15) return L(x, y, S);
      return L(x, 15 - (y - 15) * 2.4, S) != ' ' && (x + y) % 2 ? '~' : ' ';
    } },
  { title: 'Donut', w: 48, h: 22, lib: [T], desc: 'a lit torus, after donut.c: sweep two angles, keep the nearest point', draw: (x, y, W, H, P, V) => T(.5 + V[0], .2 + V[1])[x + 48 * y] },
  { title: 'Saturn', w: 48, h: 22, lib: [], desc: 'shaded sphere, a tilted ring that passes behind it, stars', draw: (x, y, W, H, P, V) => {
      const dx = (x - 24) / 2, dy = y - 11, r = hypot(dx, dy) / 7, e = hypot(dx, dy * (2.6 + V[0] * 1.6));
      const ring = e > 11 && e < 15 && !(e < 12.2 && e > 11.8);
      if (r < 1 && !(ring && dy > 0)) {
        const l = (V[1] - .5) * 1.4 * dx / 7 - .5 * dy / 7 + .7 * sqrt(1 - r * r);
        return ' .:-=+*#%@'[max(1, min(9, floor(l * 9 + 1)))];
      }
      if (ring) return e < 13 ? '=' : '-';
      return (x * 13 + y * 7) % 29 == 0 ? '.' : (x * 5 + y * 11) % 47 == 0 ? '+' : ' ';
    } },
  { title: 'Synthwave', w: 48, h: 22, lib: [L], desc: 'striped sun on a perspective grid that runs to the horizon', draw: (x, y, W, H, P, V) => {
      const sx = 14 + floor(V[0] * 20);
      if (y < 9) {
        const d = hypot((x - sx) / 2, y - 9);
        return d < 8 ? (y > 3 + floor(V[1] * 2) && y % 2 ? ' ' : d > 7.2 ? '+' : '#') : (x * 7 + y * 3) % 31 == 0 ? '.' : ' ';
      }
      const S = [10, 12, 15, 20].map((r) => [0, r, 47, r]);
      for (let k = -4; k <= 4; k++) S.push([24 + k * 2, 9, 24 + k * 14, 21]);
      return y == 9 ? '=' : L(x, y, S);
    } },
  { title: 'Pyramid', w: 48, h: 22, lib: [L, G, O], desc: 'two faces, one in shadow, on rolling dunes under the sun', draw: (x, y, W, H, P, V) => {
      const a = 16 + floor(V[0] * 8), sx = a < 20 ? 40 : 7, q = 7 + floor(V[1] * 3);
      const c = L(x, y, [[a, 2, 4, 19.3], [a, 2, a + q, 20.3], [a, 2, 39, 18.3], [4, 19.3, a + q, 20.3], [a + q, 20.3, 39, 18.3], ...O(sx, 4, 4, 2, 12)]);
      if (c != ' ') return c;
      const f = (u, v, d, e) => (d - u) * (y - v) - (e - v) * (x - u);
      if (f(a, 2, a + q, 20.3) < 0 && f(a + q, 20.3, 39, 18.3) < 0 && f(39, 18.3, a, 2) < 0) return (x + y) % 2 ? ':.'[floor(V[2] * 2)] : ' ';
      return y == 21 ? '.' : y == 20 && (x < 4 || x > 39) ? '~' : ' ';
    } },
  { title: 'Octahedron', w: 48, h: 22, lib: [L, W3], desc: 'six vertices on the axes, twelve edges, turned in 3D', draw: (x, y, W, H, P, V) =>
      L(x, y, W3([[1.6, 0, 0], [-1.6, 0, 0], [0, 1.6, 0], [0, -1.6, 0], [0, 0, 1.6], [0, 0, -1.6]],
        [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]], 24, 11, 12, .4 + V[0], .2 + V[1] * .4)) },
  { title: 'Galaxy', w: 48, h: 22, lib: [], desc: 'two log-spiral arms around a bright core, shaded', draw: (x, y, W, H, P, V) => {
      const dx = (x - 24) / 2, dy = y - 11, r = hypot(dx, dy) + .01, a = atan2(dy, dx) + V[1] * PI;
      const arm = (cos(2 * (a - (1.6 + V[0] * 1.4) * Math.log(r))) + 1) / 2, v = 1.8 * Math.exp(-r / 2) + arm * arm * Math.exp(-r / 7);
      const c = ' .:-=+*#%@'[min(9, floor(v * 9))];
      return c == ' ' && (x * 17 + y * 31) % 37 == 0 ? '.' : c;
    } },
  { title: 'Balloon', w: 48, h: 22, lib: [L], desc: 'teardrop envelope, gores, ropes and a basket', draw: (x, y, W, H, P, V) => {
      const cx = 14 + floor(V[0] * 20), w = 8 + V[1] * 3;
      const env = (k) => Array.from({ length: 13 }, (_, i) => { const t = PI * i / 12; return [cx + k * w * sin(t) * (t < 2.2 ? 1 : 1 - (t - 2.2) * .8), 8 - 7 * cos(t) - (t > 2.2 ? (t - 2.2) * 3 : 0)]; });
      const R = env(1), Lf = env(-1), M = env(.45), N = env(-.45);
      const S = [];
      for (const C of [R, Lf, M, N]) for (let i = 0; i < 12; i++) S.push([...C[i], ...C[i + 1]]);
      S.push([R[12][0], R[12][1], cx + 2, 18], [Lf[12][0], Lf[12][1], cx - 2, 18], [cx - 2, 18, cx + 2, 18], [cx - 2, 18, cx - 2, 20.3], [cx + 2, 18, cx + 2, 20.3], [cx - 2, 20.3, cx + 2, 20.3]);
      return L(x, y, S);
    } },
];

export const STANDARD = { easy: EASY, medium: MEDIUM, hard: HARD };
export const TIERS = ['easy', 'medium', 'hard'];
/** Code budget per tier in golf chars (whitespace and comments are free). null = only the global MAX_CODE. */
export const BUDGET = { easy: null, medium: 400, hard: 1000 };

/** A runnable reference solution: helper functions, the palette if used, then draw. */
function refSrc(draw, lib = [], pal, v) {
  const src = draw.toString(), usesP = /^\(x, y, W, H, P\)/.test(src), usesV = /^\(x, y, W, H, P, V\)/.test(src), d = src.replace(/^\(x, y[^)]*\) =>/, '(x, y) =>');
  return [...lib.map(String), (pal && usesP ? `const P = '${pal}';\n` : '') + (usesV ? `const V = [${v.join(', ')}]; // today's numbers\n` : '') + `const draw = ${d};`].join('\n\n');
}

/* ------------------------------------------------------------------ */
/*  LEARN: short lessons for people who have never coded. 5 in beta.   */
/*  CAMPAIGN: season 1, 100 levels in 10 chapters (campaign/chNN.js),  */
/*  targets pre-rendered by scripts/build-campaign.mjs into levels.js. */
/* ------------------------------------------------------------------ */
import { CHAPTERS, LEVELS } from './campaign/levels.js';
export { CHAPTERS };
export const CAMPAIGN = LEVELS;
export const SEASON = { n: 1, levels: 100 };
export const campaignId = (n) => `s1-${String(n).padStart(3, '0')}`;
export const lessonId = (n) => `learn-${n}`;
export const LESSONS = [
  { n: 1, title: 'Hello, #', w: 12, h: 5,
    lesson: 'draw(x, y) is asked for every cell. Whatever it returns is drawn there. Fill the whole box: return \'#\'.',
    hint: "Change the ' ' to '#' and press RUN.",
    draw: () => '#' },
  { n: 2, title: 'One Line', w: 16, h: 5,
    lesson: 'y is the row, counting from 0 at the top. Ink only row 2. "if (y == 2) return \'-\'" then return \' \' for the rest.',
    hint: "if (y == 2) return '-'\nreturn ' '",
    draw: (x, y) => (y == 2 ? '-' : ' ') },
  { n: 3, title: 'Two Walls', w: 16, h: 6,
    lesson: 'x is the column. W is the width, so the last column is W - 1. || means "or": ink the first OR the last column.',
    hint: "if (x == 0 || x == W - 1) return '|'",
    draw: (x, y, W) => (x == 0 || x == W - 1 ? '|' : ' ') },
  { n: 4, title: 'The Box', w: 16, h: 7,
    lesson: 'Combine rows and columns: \'-\' on the top and bottom rows, \'|\' on the sides, \'+\' where they meet in the corners. Check corners first.',
    hint: "corners: (x == 0 || x == W - 1) && (y == 0 || y == H - 1)",
    draw: (x, y, W, H) => {
      const side = x == 0 || x == W - 1, lid = y == 0 || y == H - 1;
      return side && lid ? '+' : lid ? '-' : side ? '|' : ' ';
    } },
  { n: 5, title: 'Checkmate', w: 16, h: 8,
    lesson: '% gives the remainder: (x + y) % 2 is 0 on every other cell. Use it for a checkerboard of \'#\' and \'.\'.',
    hint: "return (x + y) % 2 == 0 ? '#' : '.'",
    draw: (x, y) => ((x + y) % 2 == 0 ? '#' : '.') },
];
/* ------------------------------------------------------------------ */
/*  Dates and lookup                                                    */
/* ------------------------------------------------------------------ */

export function ymd(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayNumber(dateStr) {
  const [Y, M, D] = dateStr.split('-').map(Number);
  return floor(Date.UTC(Y, M - 1, D) / 86400000);
}

/** Is this calendar date the advent period (1–25 Dec of ADVENT_YEAR)? */
export function isAdvent(dateStr) {
  return dateStr >= `${ADVENT_YEAR}-12-01` && dateStr <= `${ADVENT_YEAR}-12-25`;
}

/** Door N opens on 1..25 Dec, but nothing opens before launch day. */
export function doorOpenDate(n) {
  const d = `${ADVENT_YEAR}-12-${String(n).padStart(2, '0')}`;
  return d < LAUNCH ? LAUNCH : d;
}

/** Three numbers 0..1 (two decimals) for a day and tier: they move, turn, light or re-letter each picture. */
// Each time a puzzle comes back (every pool-length days) its numbers step by an irrational amount, so a return
// never looks like the last one; the start point is seeded per puzzle and tier.
export function dailyV(day, tierIdx, i, n) {
  const c = floor(day / n), seed = (k) => ((i * 7919 + tierIdx * 104729 + k * 1299709) % 1000) / 1000;
  return [0.6180339887, 0.4142135623, 0.7320508075].map((g, k) => floor(((seed(k) + c * g) % 1) * 100) / 100);
}

export function standardFor(dateStr, tierIdx) {
  const tier = TIERS[tierIdx];
  const pool = STANDARD[tier];
  const day = dayNumber(dateStr);
  const i = ((day * 5 + tierIdx * 7) % pool.length + pool.length) % pool.length;
  const pal = PALETTES[(floor(day / pool.length) + tierIdx) % PALETTES.length];
  return { ...pool[i], tier, palette: pal, v: dailyV(day, tierIdx, i, pool.length) };
}

/**
 * Get a playable puzzle by id.
 *   advent-2026-07
 *   daily-2027-01-04-2   (tier 1..3)
 */
export function getPuzzle(id) {
  let m = /^advent-(\d{4})-(\d{2})$/.exec(id || '');
  if (m && +m[1] === ADVENT_YEAR) {
    const p = ADVENT[+m[2] - 1];
    if (!p) return null;
    return {
      id, kind: 'advent', n: p.n, title: p.title, icon: p.icon, hint: p.hint, w: p.w, h: p.h,
      date: doorOpenDate(p.n), festive: true, label: `Door ${p.n}`,
      draw: (x, y, W, H) => p.draw(x, y, W, H, ''), src: refSrc(p.draw), budget: null,
    };
  }
  m = /^learn-(\d+)$/.exec(id || '');
  if (m) {
    const c = LESSONS[+m[1] - 1];
    if (!c) return null;
    return {
      id, kind: 'lesson', n: c.n, title: c.title, hint: c.hint, lesson: c.lesson, w: c.w, h: c.h, date: LAUNCH, festive: false,
      desc: `learn · lesson ${c.n}`, label: `Lesson ${c.n}`,
      draw: (x, y, W, H) => c.draw(x, y, W, H), src: refSrc(c.draw), budget: null,
    };
  }
  m = /^s1-(\d{3})$/.exec(id || '');
  if (m) {
    const L = CAMPAIGN[+m[1] - 1];
    if (!L) return null;
    return {
      id, kind: 'campaign', n: L.n, chapter: L.chapter, boss: L.n % 10 === 0, title: L.title, hint: L.hint, lesson: L.brief, given: L.given || '',
      w: L.w, h: L.h, date: LAUNCH, festive: false, desc: `season 1 · level ${L.n}`, label: `Level ${L.n}`,
      draw: (x, y) => L.rows[y][x], src: L.solution, budget: L.budget,
    };
  }
  m = /^daily-(\d{4}-\d{2}-\d{2})-([123])$/.exec(id || '');
  if (m && m[1] >= LAUNCH) {
    const s = standardFor(m[1], +m[2] - 1);
    return {
      id, kind: 'daily', tier: s.tier, title: s.title, hint: '', w: s.w, h: s.h, date: m[1], festive: false,
      desc: s.desc || { easy: 'one rule · one character', medium: 'a picture in slope characters', hard: 'ascii art' }[s.tier],
      label: `${m[1]} · ${s.tier}`, palette: s.palette,
      draw: (x, y, W, H) => s.draw(x, y, W, H, s.palette, s.v), src: refSrc(s.draw, s.lib, s.palette, s.v), v: s.v, budget: BUDGET[s.tier],
    };
  }
  return null;
}

/** Puzzle ids playable "today" on the home screen. */
export function todaysIds(dateStr) {
  if (isAdvent(dateStr)) {
    const n = +dateStr.slice(8);
    return [`advent-${ADVENT_YEAR}-${String(n).padStart(2, '0')}`];
  }
  return [1, 2, 3].map((t) => `daily-${dateStr}-${t}`);
}
