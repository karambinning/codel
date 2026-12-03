// Puzzle definitions. Every target is produced by a reference draw(x, y, W, H, P)
// function, so every puzzle is provably solvable with the same API players use.
// Shared by the browser and the API.

const { abs, sqrt, sin, cos, round, floor, min, max, hypot } = Math;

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

const MEDIUM = [
  { title: 'Diamond', w: 21, h: 11, draw: (x, y, W, H, P) => (abs(x - 10) / 2 + abs(y - 5) <= 5 ? P[0] : ' ') },
  { title: 'Ring', w: 21, h: 11, draw: (x, y, W, H, P) => { const d = hypot((x - 10) / 2, y - 5); return d > 3 && d <= 5 ? P[0] : ' '; } },
  { title: 'Pyramid', w: 21, h: 10, draw: (x, y, W, H, P) => (abs(x - 10) <= y ? (y % 2 ? P[0] : P[1]) : ' ') },
  { title: 'Wave', w: 30, h: 9, draw: (x, y, W, H, P) => { const s = round(4 + 3 * sin(x / 3)); return y == s ? P[0] : y > s ? P[1] : ' '; } },
  { title: 'Target', w: 21, h: 11, draw: (x, y, W, H, P) => { const d = round(hypot((x - 10) / 2, y - 5)); return d <= 5 ? (d % 2 ? P[0] : P[1]) : ' '; } },
  { title: 'Arrow', w: 21, h: 9, draw: (x, y, W, H, P) => (x >= 12 ? (x - 12 <= 8 - 2 * abs(y - 4) ? P[0] : ' ') : abs(y - 4) <= 1 ? P[1] : ' ') },
  { title: 'Smiley', w: 21, h: 11, draw: (x, y, W, H, P) => {
      const d = hypot((x - 10) / 2, y - 5);
      if (abs(d - 4.5) < 0.6) return P[0];
      if (y == 3 && (x == 7 || x == 13)) return P[1];
      if (y == 7 && abs(x - 10) <= 3) return P[1];
      return ' ';
    } },
  { title: 'Hut', w: 21, h: 10, draw: (x, y, W, H, P) => {
      if (y < 5) return abs(x - 10) <= 2 * y ? P[0] : ' ';
      return x >= 3 && x <= 17 ? (abs(x - 10) <= 1 && y >= 7 ? ' ' : P[1]) : ' ';
    } },
  { title: 'Hourglass', w: 21, h: 11, draw: (x, y, W, H, P) => (abs(x - 10) <= 2 * abs(y - 5) ? (y == 0 || y == 10 ? P[1] : P[0]) : ' ') },
  { title: 'Zigzag', w: 28, h: 6, draw: (x, y, W, H, P) => (y == abs((x % 10) - 5) ? P[0] : ' ') },
  { title: 'Grid Lights', w: 25, h: 9, draw: (x, y, W, H, P) => (x % 4 == 0 && y % 2 == 0 ? P[0] : x % 4 == 0 || y % 2 == 0 ? P[1] : ' ') },
  { title: 'Keyhole', w: 21, h: 11, draw: (x, y, W, H, P) => (hypot((x - 10) / 2, y - 3) <= 2 || (y > 3 && abs(x - 10) <= floor((y - 3) / 2)) && y < 10 ? P[0] : ' ') },
];

const HARD = [
  { title: 'Spiral Box', w: 21, h: 11, draw: (x, y, W, H, P) => {
      const r = min(floor(x / 2), floor((W - 1 - x) / 2), y, H - 1 - y);
      return r % 2 == 0 ? P[0] : ' ';
    } },
  { title: 'Heart', w: 23, h: 11, draw: (x, y, W, H, P) => {
      const X = (x - 11) / 9, Y = 1.25 - y * 0.225;
      const v = (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3;
      return v <= 0 ? P[0] : ' ';
    } },
  { title: 'Interference', w: 30, h: 11, draw: (x, y, W, H, P) => {
      const v = sin(hypot((x - 7) / 2, y - 5)) + sin(hypot((x - 22) / 2, y - 5));
      return v > 0.8 ? P[0] : v > 0 ? P[1] : ' ';
    } },
  { title: 'Hex Tiles', w: 24, h: 8, draw: (x, y, W, H, P) => {
      const r = y % 4, c = (x + (floor(y / 4) % 2) * 3) % 6;
      if (r == 0) return c >= 1 && c <= 2 ? P[1] : ' ';
      if (r == 1) return c == 0 || c == 3 ? P[0] : ' ';
      if (r == 2) return c == 0 || c == 3 ? P[0] : ' ';
      return c >= 4 ? P[1] : ' ';
    } },
  { title: 'Rocket', w: 15, h: 13, draw: (x, y, W, H, P) => {
      const dx = abs(x - 7);
      if (y <= 3) return dx <= floor(y / 1.5) ? P[0] : ' ';
      if (y <= 9) return dx <= 2 ? (y == 6 && dx == 0 ? 'o' : P[0]) : (y >= 8 && dx <= 4 ? P[1] : ' ');
      return (y + x) % 2 == 0 && dx <= 2 ? '^' : ' ';
    } },
  { title: 'Mandala', w: 25, h: 13, draw: (x, y, W, H, P) => {
      const dx = (x - 12) / 2, dy = y - 6, a = Math.atan2(dy, dx), d = hypot(dx, dy);
      if (d > 6.3) return ' ';
      return round(d + 2 * cos(a * 6)) % 3 == 0 ? P[0] : d < 1.5 ? P[1] : ' ';
    } },
  { title: 'Weave', w: 24, h: 12, draw: (x, y, W, H, P) => {
      const bx = floor(x / 4), by = floor(y / 2);
      return (bx + by) % 2 ? (y % 2 ? P[0] : ' ') : (x % 4 == 1 ? P[1] : ' ');
    } },
  { title: 'Sunrise', w: 29, h: 10, draw: (x, y, W, H, P) => {
      const d = hypot((x - 14) / 2, y - 9);
      if (y == 9) return '=';
      if (d <= 3.5) return P[0];
      const a = Math.atan2(9 - y, (x - 14) / 2);
      return d < 8 && round(a * 8 / Math.PI) == a * 8 / Math.PI || (d < 8.5 && abs(((a * 16 / Math.PI) % 2) - 1) < 0.18) ? P[1] : ' ';
    } },
  { title: 'Staircase Maze', w: 25, h: 11, draw: (x, y, W, H, P) => ((x * x + y * 3) % 7 < 2 || y == 0 || y == H - 1 ? P[0] : ' ') },
  { title: 'Ripples', w: 29, h: 11, draw: (x, y, W, H, P) => { const d = hypot((x - 14) / 2, y - 5); return round(d) % 2 == 0 && d <= 7 ? (round(d) % 4 ? P[0] : P[1]) : ' '; } },
  { title: 'Pinwheel', w: 21, h: 11, draw: (x, y, W, H, P) => {
      const dx = x - 10, dy = (y - 5) * 2;
      if (!dx && !dy) return 'o';
      const a = Math.atan2(dy, dx) + Math.PI;
      return hypot(dx, dy) <= 10 && floor(a / (Math.PI / 4)) % 2 == 0 ? P[0] : ' ';
    } },
  { title: 'Pixel Invader', w: 22, h: 8, draw: (x, y, W, H, P) => {
      const art = ['  1     1  ', '   1   1   ', '  1111111  ', ' 11 111 11 ', '11111111111', '1 1111111 1', '1 1     1 1', '   11 11   '];
      return art[y][floor(x / 2)] == '1' ? P[0] : ' ';
    } },
];

export const STANDARD = { easy: EASY, medium: MEDIUM, hard: HARD };
export const TIERS = ['easy', 'medium', 'hard'];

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

export function standardFor(dateStr, tierIdx) {
  const tier = TIERS[tierIdx];
  const pool = STANDARD[tier];
  const day = dayNumber(dateStr);
  const i = ((day * 5 + tierIdx * 7) % pool.length + pool.length) % pool.length;
  const pal = PALETTES[(floor(day / pool.length) + tierIdx) % PALETTES.length];
  return { ...pool[i], tier, palette: pal };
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
      draw: (x, y, W, H) => p.draw(x, y, W, H, ''), src: p.draw.toString(),
    };
  }
  m = /^daily-(\d{4}-\d{2}-\d{2})-([123])$/.exec(id || '');
  if (m && m[1] >= LAUNCH) {
    const s = standardFor(m[1], +m[2] - 1);
    return {
      id, kind: 'daily', tier: s.tier, title: s.title, hint: '', w: s.w, h: s.h, date: m[1], festive: false,
      label: `${m[1]} · ${s.tier}`, palette: s.palette,
      draw: (x, y, W, H) => s.draw(x, y, W, H, s.palette), src: s.draw.toString(), srcNote: `P = '${s.palette}'`,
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
