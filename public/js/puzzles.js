// Puzzle definitions. Every target is produced by a reference draw(x, y, W, H, P)
// function, so every puzzle is provably solvable with the same API players use.
// Shared by the browser and the API.

const { abs, sqrt, sin, cos, tan, round, floor, ceil, min, max, hypot, atan2, sign, pow, PI } = Math;

/* ------------------------------------------------------------------ */
/*  ADVENT 2026 — 25 doors, door N unlocks on 1–25 December (local).   */
/*  Launch is 3 December, so doors 1–3 all open on launch day.          */
/*  Pictures get bigger and need more techniques from door 1 to 25.    */
/* ------------------------------------------------------------------ */

export const ADVENT_YEAR = 2026;
export const LAUNCH = '2026-12-03';

export const ADVENT = [
  // week 1: one rule each, small grids
  { n: 1, title: 'Frosted Window', icon: '[+]', w: 25, h: 11, hint: 'A frame on the edges, a cross of glazing bars through the middle, and a sill.',
    draw: (x, y, W, H) => {
      if (y == H - 1) return '=';
      if (x < 2 || x > W - 3) return ' ';
      if (x == 2 || x == W - 3 || y == 0 || y == H - 2) return '#';
      if (x == 12 && y == 5) return '+';
      if (x == 12) return '|';
      if (y == 5) return '-';
      return (x * 3 + y * 5) % 11 == 0 ? '*' : ' ';
    } },

  { n: 2, title: 'Let It Snow', icon: '*.*', w: 27, h: 11, hint: 'Two snowfalls on slanted repeats (try %), over rolling drifts.',
    draw: (x, y, W, H) => {
      const g = H - 2 - (x % 9 < 5 ? 0 : 1) + (x % 9 == 4 || x % 9 == 8 ? 0 : 0);
      if (y > g) return '#';
      if (y == g) return '_';
      if ((x + y * 3) % 8 == 0) return '*';
      if ((x * 2 + y * 5) % 13 == 0) return '.';
      return ' ';
    } },

  { n: 3, title: 'O Tannenbaum', icon: '/*\\', w: 25, h: 13, hint: 'Each row of the tree is one wider on each side: abs(x - 12) <= y. Then a star, a trunk and the ground.',
    draw: (x, y, W, H) => {
      const dx = abs(x - 12);
      if (y == 0) return dx == 0 ? '*' : ' ';
      if (y <= 9) return dx < y ? '^' : dx == y ? (x < 12 ? '/' : '\\') : ' ';
      if (y <= 11) return dx <= 1 ? '#' : ' ';
      return '=';
    } },

  { n: 4, title: 'Wrapped Up', icon: '[+]', w: 27, h: 13, hint: 'A box, a ribbon down the middle column and across a row, and a bow of two loops on the lid.',
    draw: (x, y, W, H) => {
      const dx = x - 13, ax = abs(dx);
      if (y < 3) {
        if (ax <= 1) return y == 2 ? (dx ? (dx < 0 ? '(' : ')') : 'o') : ' ';
        if (ax > 8) return ' ';
        if (y == 0) return ax >= 3 && ax <= 7 ? '_' : ' ';
        if (y == 1) return ax == 2 ? (dx < 0 ? '\\' : '/') : ax == 8 ? (dx < 0 ? '(' : ')') : ' ';
        return ax >= 2 && ax <= 7 ? (ax == 2 ? (dx < 0 ? '/' : '\\') : '_') : ax == 8 ? (dx < 0 ? '(' : ')') : ' ';
      }
      if (x < 2 || x > W - 3) return ' ';
      if (y == 3) return x == 2 || x == W - 3 ? '+' : '=';
      if (ax <= 1) return '|';
      if (y == 8) return '=';
      if (x == 2 || x == W - 3) return '|';
      if (y == H - 1) return '_';
      return ' ';
    } },

  { n: 5, title: 'Candy Cane', icon: ' ?', w: 23, h: 16, hint: 'Half a ring for the hook, a straight stick down one side, a short drop on the other, and stripes from (x + y) % 4.',
    draw: (x, y) => {
      const d = hypot((x - 11) / 2, y - 5), st = (x + y) % 4 < 2 ? '#' : ':';
      if (y <= 5) return d >= 2.6 && d <= 4.6 ? st : ' ';
      if (x >= 17 && x <= 20) return st;
      if (y <= 7 && x >= 2 && x <= 5) return st;
      return ' ';
    } },

  { n: 6, title: 'Little Candle', icon: '_|_', w: 23, h: 16, hint: 'A teardrop flame, a wick, a block of wax with a drip down one side, and a plate.',
    draw: (x, y, W, H) => {
      const dx = x - 11, ax = abs(dx);
      if (y == 0) return dx == 0 ? '.' : ' ';
      if (y == 1) return ax == 1 ? (dx < 0 ? '/' : '\\') : ' ';
      if (y == 2) return ax == 2 ? (dx < 0 ? '(' : ')') : dx == 0 ? '*' : ' ';
      if (y == 3) return ax == 1 ? (dx < 0 ? '\\' : '/') : ' ';
      if (y == 4) return dx == 0 ? '|' : ' ';
      if (y < H - 2 && ax <= 4) return ax == 4 ? '|' : y == 5 ? '~' : dx == -2 && y < 9 ? (y == 8 ? 'o' : ':') : ' ';
      if (y == H - 2) return ax <= 8 ? (ax == 8 ? (dx < 0 ? '\\' : '/') : '_') : ' ';
      if (y == H - 1) return ax <= 7 ? '=' : ' ';
      return ' ';
    } },

  { n: 7, title: 'Snowflake', icon: '\\|/', w: 41, h: 19, hint: 'Six arms 60 degrees apart: two flat (-) and four diagonal (/ and \\, one row per column). Each arm grows two pairs of side branches that run parallel to its neighbours.',
    draw: (x, y) => {
      const D = [[1, 0, '-', 18], [1, -1, '/', 8], [-1, -1, '\\', 8], [-1, 0, '-', 18], [-1, 1, '/', 8], [1, 1, '\\', 8]];
      if (x == 20 && y == 9) return '*';
      let c = ' ';
      D.forEach(([ax, ay, g, n], i) => {
        for (let s = 1; s <= n; s++) if (x == 20 + ax * s && y == 9 + ay * s) c = s == n ? '*' : g;
        for (const [f, l] of [[.45, .34], [.75, .22]]) {
          const s0 = round(f * n), px = 20 + ax * s0, py = 9 + ay * s0;
          for (const j of [(i + 1) % 6, (i + 5) % 6]) {
            const [bx, by, bg, bn] = D[j];
            for (let s = 1; s <= round(l * bn); s++) if (x == px + bx * s && y == py + by * s && c == ' ') c = bg;
          }
        }
      });
      return c;
    } },

  // week 2: circles, curves, outlines and patterns
  { n: 8, title: 'Wreath', icon: '(@)', w: 35, h: 17, hint: 'A thick ring of leaves, berry clusters at a few angles (use cos and sin), and a bow with two tails at the bottom.',
    draw: (x, y) => {
      const dx = x - 17, dy = y - 7.5, d = hypot(dx / 2, dy), a = atan2(dy, dx / 2);
      if (y >= 13 && abs(dx) <= 4) {
        if (y == 13) return dx == 0 ? 'X' : dx < 0 ? '<' : '>';
        return abs(dx) == y - 12 ? (dx < 0 ? '/' : '\\') : ' ';
      }
      if (d < 3.6 || d > 7.2) return ' ';
      for (let k = 0; k < 5; k++) if (hypot(dx / 2 - 5.4 * cos(k * 1.26 - 1.9), dy - 5.4 * sin(k * 1.26 - 1.9)) < .8) return 'o';
      return (floor(a * 9) + floor(d * 2)) % 3 ? '%' : '*';
    } },

  { n: 9, title: 'Gingerbread', icon: '\\o/', w: 31, h: 19, hint: 'Build one shape (head, body, arms, legs), then ink only its outline: a cell inside with a neighbour outside.',
    draw: (x, y) => {
      const I = (x, y) => hypot((x - 15) / 2, y - 3) <= 2.8 || hypot((x - 15) / 2, y - 10) <= 4.3 || (y >= 7 && y <= 9 && abs(x - 15) <= 13 - (y - 7)) || (y >= 12 && y <= 17 && abs(abs(x - 15) - 3 - (y - 12)) <= 2);
      if (!I(x, y)) return ' ';
      if (!I(x - 1, y) || !I(x + 1, y) || !I(x, y - 1) || !I(x, y + 1)) return '#';
      const dx = x - 15;
      if (y == 2 && abs(dx) == 2) return 'o';
      if (y == 4 && abs(dx) <= 1) return dx ? (dx < 0 ? '\\' : '/') : '_';
      if (dx == 0 && (y == 8 || y == 10 || y == 12)) return '@';
      if (abs(dx) >= 10 && abs(dx) <= 11 && y == 8) return '~';
      return ' ';
    } },

  { n: 10, title: 'Fairy Lights', icon: '~o~', w: 45, h: 13, hint: 'Two strands drooping between pegs (sin of the position). Pick the wire glyph by its slope, hang a bulb every 4 columns, and a glint under every other one.',
    draw: (x, y) => {
      for (const [top, off] of [[1, 0], [6, 11]]) {
        const u = (x + off) % 22, t = u / 22, w = top + 2.6 * sin(PI * t), s = 2.6 * PI * cos(PI * t) / 22, r = round(w);
        if (u == 0 && y <= r) return y == r ? 'Y' : y == r - 1 ? '|' : ' ';
        if (y == r) return abs(s) > .35 ? (s > 0 ? '\\' : '/') : abs(s) > .15 ? '-' : '_';
        if (u % 4 == 2 && y == r + 1) return 'oO@*'[((x + off) >> 2) % 4];
        if (u % 8 == 2 && y == r + 2) return '.';
      }
      return ' ';
    } },

  { n: 11, title: 'Bauble', icon: '(o)', w: 29, h: 16, hint: 'A circle (squash x by 2), a zigzag band across it, a shine, a pattern of stars above the band and dots below, and a cap with a hook.',
    draw: (x, y) => {
      const dx = x - 14, ax = abs(dx);
      if (y == 0) return ax == 1 ? (dx < 0 ? '(' : ')') : ' ';
      if (y == 1) return ax <= 2 ? '#' : ' ';
      const d = hypot(dx / 2, y - 8.5);
      if (d > 6.6) return ' ';
      if (d > 5.9) return y < 4 || y > 13 ? (y < 8 ? '_' : '-') : y < 8.5 ? (dx < 0 ? '/' : '\\') : (dx < 0 ? '\\' : '/');
      if (hypot((x - 8) / 2, y - 5) < 1) return '.';
      if (y == 8) return x % 4 == 1 ? '/' : x % 4 == 2 ? '\\' : ' ';
      if (y == 9) return x % 4 == 0 ? '/' : x % 4 == 3 ? '\\' : ' ';
      if (y == 7 || y == 10) return '-';
      if (y > 10) return (x + y * 2) % 5 == 0 ? 'o' : ' ';
      return (x * 3 + y) % 7 == 0 ? '*' : ' ';
    } },

  { n: 12, title: 'Holly', icon: '%o%', w: 45, h: 18, hint: 'Two pointed leaves with spiky edges (the width wobbles with sin along the leaf), a vein down each, and three shaded berries.',
    draw: (x, y) => {
      for (const [bx, by] of [[22, 5], [19, 7.4], [25, 7.4]]) {
        const d = hypot((x - bx) / 2, y - by);
        if (d < 1.7) return d < .8 && x < bx ? '.' : 'O';
      }
      for (const [cx, cy, a] of [[13, 10, -.28], [31, 10, .28]]) {
        const u = (x - cx) / 2, v = y - cy, p = u * cos(a) + v * sin(a), q = -u * sin(a) + v * cos(a);
        const hw = 3.1 * sqrt(max(0, 1 - pow(p / 8.5, 2))) - .9 * abs(sin(p * 1.25));
        if (abs(q) <= hw) return abs(q) < .5 ? '-' : abs(q) > hw - .8 ? '#' : '%';
      }
      return ' ';
    } },

  { n: 13, title: 'Jingle Bell', icon: '/^\\', w: 31, h: 16, hint: 'The bell flares out as it goes down: half-width grows faster near the rim. Then a rim, a clapper, a loop with a holly sprig, and ringing lines that follow the flare.',
    draw: (x, y) => {
      const dx = x - 15, ax = abs(dx);
      if (y == 0) return ax == 1 ? (dx < 0 ? '(' : ')') : dx == 0 ? '_' : ax >= 3 && ax <= 6 ? '%' : ' ';
      if (y == 1 && ax >= 4 && ax <= 5) return 'o';
      if (y == 13) return ax <= 13 ? '=' : ' ';
      if (y == 14) return ax <= 1 ? (dx ? (dx < 0 ? '(' : ')') : '_') : ' ';
      if (y > 13) return ' ';
      const hw = (t) => 2.5 + (t - 1) * .5 + pow(max(0, t - 7), 2) * .2, w = hw(y), g = w - hw(y - 1);
      if (ax <= w && ax > w - 1) return g > 1 ? (dx < 0 ? '/' : '\\') : (dx < 0 ? '(' : ')');
      if (ax < w) return y == 1 ? '_' : y == 9 ? 'o' : y == 8 || y == 10 ? '~' : ' ';
      const ring = ax - w;
      if (y >= 9 && y <= 11 && (round(ring) == 2 || round(ring) == 4) && ax <= 15) return dx < 0 ? '(' : ')';
      return ' ';
    } },

  { n: 14, title: 'Crescent Moon', icon: ' )*', w: 41, h: 17, hint: 'One circle minus a shifted circle makes a crescent. Stars from a hash of x and y. Hills: pick _ / \\ by the slope, and stand two pine trees on them.',
    draw: (x, y, W, H) => {
      const hl = (x) => H - 3 + 1.5 * sin(x / 7), g = round(hl(x)), s = round(hl(x + 1)) - round(hl(x - 1));
      if (y > g) return ' ';
      if (y == g) return s > 0 ? '\\' : s < 0 ? '/' : '_';
      const t = [29, 35].find((tx) => abs(x - tx) <= y - round(hl(tx)) + 5);
      if (t && y < round(hl(t))) return y == round(hl(t)) - 1 ? (x == t ? '|' : ' ') : '^';
      const a = hypot((x - 14) / 2, y - 7), b = hypot((x - 19) / 2, y - 5.5);
      if (a <= 6 && b > 5.4) return '#';
      const h = (x * 73 + y * 151) % 97;
      return a > 7 ? (h == 0 ? '*' : h < 3 ? '.' : h == 5 ? '+' : ' ') : ' ';
    } },

  // week 3: scenes built from parts, slopes and shading
  { n: 15, title: 'Star of Wonder', icon: '-*-', w: 47, h: 21, hint: 'A five-pointed star: 10 corners alternating far and near. Test which side of its edge a cell is on, shade by distance from the centre, add rays.',
    draw: (x, y) => {
      const u = (x - 23) / 2, v = y - 11, d = hypot(u, v), a = (atan2(u, -v) + 2 * PI) % (2 * PI), j = floor(a / (PI / 5));
      const C = (k) => { const r = k % 2 ? 3.8 : 10, t = k * PI / 5; return [r * sin(t), -r * cos(t)]; };
      const [ax, ay] = C(j), [bx, by] = C(j + 1);
      const side = (bx - ax) * (v - ay) - (by - ay) * (u - ax);
      if (side * ((bx - ax) * (0 - ay) - (by - ay) * (0 - ax)) >= 0) return '@#*+:'[min(4, floor(d / 2.1))];
      const k = abs(((a / (PI / 5)) % 1) - .5);
      if (j % 2 == 0 && k > .5 - .02 - .4 / d && d < 14) return '.';
      return (x * 11 + y * 19) % 53 == 0 ? '+' : ' ';
    } },

  { n: 16, title: 'Snowman', icon: '_8_', w: 31, h: 18, hint: 'Three stacked circles, a hat, coal eyes, a carrot nose, buttons and stick arms.',
    draw: (x, y) => {
      const dx = x - 15, ring = (cy, r) => hypot(dx / 2, y - cy) <= r;
      if (y == 0) return abs(dx) <= 2 ? '#' : ' ';
      if (y == 1) return abs(dx) <= 2 ? '#' : ' ';
      if (y == 2) return abs(dx) <= 4 ? '=' : ' ';
      if (y == 4 && abs(dx) == 2) return 'o';
      if (y == 5 && (dx == 1 || dx == 2)) return '>';
      if (ring(5, 2.4)) return y == 6 && abs(dx) <= 1 ? '-' : ' ';
      if (ring(5, 2.9)) return '@';
      if (y >= 8 && y <= 10 && abs(dx) > 7 && abs(dx) < 15) return abs(dx) - 7 == 2 * (10 - y) - 0 || abs(dx) - 7 == 2 * (10 - y) + 1 ? (dx < 0 ? '\\' : '/') : ' ';
      if (ring(9.5, 3.3)) return dx == 0 && (y == 8 || y == 10) ? 'o' : ' ';
      if (ring(9.5, 3.8)) return '@';
      if (ring(14.6, 2.9)) return dx == 0 && y == 14 ? 'o' : ' ';
      if (ring(14.6, 3.4)) return '@';
      if (y == 17) return '_';
      return ' ';
    } },

  { n: 17, title: 'Christmas Pudding', icon: '~@~', w: 49, h: 22, hint: 'A sphere shaded by the angle to a light (the dot product of its normal), white icing that drips on a sine, holly on top, a plate.',
    draw: (x, y) => {
      const dx = x - 24, u = dx / 2 / 8.6, v = (y - 11) / 8.6, r = u * u + v * v;
      if (y <= 2) {
        if (abs(dx) <= 1 && y == 2) return 'o';
        if (y >= 1 && abs(abs(dx) - 5) <= 3 - abs(y - 1.5) * 2) return '%';
        return ' ';
      }
      if (r <= 1) {
        const z = sqrt(1 - r), l = max(0, -u * .5 - v * .6 + z * .62), drip = -.25 + .2 * sin(x * .75);
        if (v < drip) return v > drip - .1 ? '~' : l > .6 ? '.' : ':';
        return '+=*#%@'[5 - min(5, floor(l * 6))];
      }
      if (y == 20) return abs(dx) <= 22 ? '=' : ' ';
      if (y == 21) return abs(dx) <= 19 ? '"' : ' ';
      return ' ';
    } },

  { n: 18, title: 'Stocking', icon: '|_)', w: 29, h: 18, hint: 'One shape (a leg plus a rounded foot), then only its outline: pick | / \ _ by which neighbours are outside. A fluffy cuff with a name, stripes, and patches on the heel and toe.',
    draw: (x, y) => {
      if (y == 0) return x == 5 ? '_' : x == 4 ? '(' : x == 6 ? ')' : ' ';
      if (y <= 3) {
        if (x < 3 || x > 18) return ' ';
        if (y == 2) return x == 3 || x == 18 ? ':' : ' NOEL '[x - 8] || ' ';
        return (x + y) % 2 ? 'O' : 'o';
      }
      const S = (x, y) => (y >= 4 && y <= 12 && x >= 5 && x <= 16) || hypot((x < 9 ? x - 9 : x > 20 ? x - 20 : 0) / 2, y - 13.5) <= 2.6;
      if (!S(x, y)) return ' ';
      const ext = (y, d) => { let e = x; while (S(e + d, y)) e += d; return e; };
      const r = !S(x + 1, y), l = !S(x - 1, y), b = !S(x, y + 1), t = !S(x, y - 1);
      if (b) return r ? '/' : l ? '\\' : '_';
      if (r) { const n = ext(y + 1, 1); return n > x ? '\\' : n < x ? '/' : '|'; }
      if (l) { const n = ext(y + 1, -1); return n < x ? '/' : n > x ? '\\' : '|'; }
      if (t && y > 4) return '_';
      if (x >= 21 || (x <= 8 && y >= 12)) return '#';
      return y % 3 == 1 ? '=' : (x + y) % 5 == 0 ? '*' : ' ';
    } },

  { n: 19, title: 'Hot Cocoa', icon: 'c[_]', w: 37, h: 19, hint: 'Wavy steam (sin of y), a rim, straight sides, a handle, marshmallows floating on top and a saucer.',
    draw: (x, y) => {
      const dx = x - 16, ax = abs(dx);
      if (y <= 5) {
        for (const c of [11, 16, 21]) if (x == round(c + 1.5 * sin(y * 1.1 + c))) return y < 2 ? '.' : y < 4 ? ':' : ')';
        return ' ';
      }
      if (y == 6) return ax <= 9 ? '_' : ' ';
      if (y == 7) return ax == 10 ? (dx < 0 ? '(' : ')') : ax < 10 ? (x % 5 == 1 ? 'o' : '~') : ' ';
      if (y >= 8 && y <= 15) {
        if (ax == 10) return '|';
        if (ax < 10) return y == 8 ? '-' : y == 15 ? '_' : y == 11 || y == 12 ? ((x + y) % 4 < 2 ? '*' : ' ') : ' ';
        if (y == 9 || y == 13) return dx == 11 || dx == 12 ? (y == 9 ? '_' : '-') : ' ';
        if (y >= 10 && y <= 12) return dx == 13 ? ')' : ' ';
      }
      if (y == 16) return ax <= 15 ? (ax == 15 ? (dx < 0 ? '\\' : '/') : '=') : ' ';
      if (y == 17) return ax <= 13 ? '"' : ' ';
      return ' ';
    } },

  { n: 20, title: 'Gingerbread House', icon: '/#\\', w: 43, h: 20, hint: 'A pitched roof with snow on it, a chimney, scalloped icing, two cross windows, an arched door and candy on the corners.',
    draw: (x, y, W, H) => {
      const dx = x - 21, r = 2 * (y - 1);
      if (x >= 29 && x <= 32 && y >= 1 && y <= 5 && abs(dx) > r) return y == 1 ? '=' : '#';
      if (y <= 9) {
        if (abs(dx) > r) return ' ';
        if (!dx && y < 3) return '^';
        if (abs(dx) >= r - 1) return dx < 0 ? '/' : '\\';
        if (abs(dx) >= r - 4) return '~';
        return y == 9 ? '=' : (x + y * 2) % 6 == 0 ? 'o' : ' ';
      }
      if (abs(dx) > 17) return y == H - 1 ? '_' : ' ';
      if (y == 10) return abs(dx) % 3 == 0 ? 'V' : 'v';
      if (abs(dx) >= 16) return y % 2 ? '#' : ':';
      if (y == H - 1) return '_';
      if (abs(dx) <= 3 && y >= 13) return abs(dx) == 3 ? '|' : y == 13 ? '_' : abs(dx) == 1 && y == 16 ? 'o' : ' ';
      if (abs(abs(dx) - 10) <= 4 && y >= 12 && y <= 16) return y == 12 || y == 16 ? '=' : abs(abs(dx) - 10) == 4 ? '|' : abs(dx) == 10 ? '|' : y == 14 ? '-' : ' ';
      return ' ';
    } },

  { n: 21, title: 'Northern Lights', icon: '~|~', w: 57, h: 20, hint: 'Aurora curtains: a wavy band with vertical streaks that fade downwards. Stars above, a pine forest and snow below.',
    draw: (x, y, W, H) => {
      const ground = H - 3;
      if (y >= ground) return y == ground ? '_' : ' ';
      for (let i = 0; i < 9; i++) {
        const cx = 3 + i * 6.4 + (i * 37 % 5), top = ground - 5 - (i * 29 % 4), dx = abs(x - round(cx)), k = y - top, hw = k * .8;
        if (k == 0 && dx == 0) return '^';
        if (k > 0 && y < ground - 1 && dx <= hw + .5) return dx > hw - .5 ? (x < cx ? '/' : '\\') : '^';
        if (y == ground - 1 && dx == 0) return '|';
      }
      const band = 3.5 + 2 * sin(x / 8) + .8 * sin(x / 3.1), v = y - band;
      if (v > -1 && v < 5) {
        const s = (sin(x * 1.7) + sin(x * .9 + 1)) * .5 + .5, k = (1 - v / 5) * s;
        if (k > .2) return '.:|!'[min(3, floor(k * 4))];
      }
      return (x * 13 + y * 31) % 43 == 0 ? '*' : (x * 7 + y * 17) % 61 == 0 ? '.' : ' ';
    } },

  // last days: whole scenes, everything at once. Door 25 is the calendar itself
  { n: 22, title: 'Village at Night', icon: '^#^', w: 61, h: 22, hint: 'Houses of different heights from a hash, snowy roofs, a grid of lit windows, smoking chimneys, a church spire, a moon and snowfall.',
    draw: (x, y, W, H) => {
      if (y == H - 1) return '_';
      if (hypot((x - 52) / 2, y - 3.5) <= 2.6) return 'O';
      const i = floor(x / 10), lx = x % 10, c = i == 2, top = H - 7 - (i * 7 + 3) % 5 - (c ? 2 : 0), k = top - y, rr = abs(lx - 5);
      if (lx && k <= 0) {
        if (lx == 1 || lx == 9) return '|';
        if (k == 0) return '=';
        if (lx == 5 && y >= H - 3) return '#';
        if ((lx == 3 || lx == 7) && (y - top) % 3 == 1) return (i * 3 + y) % 4 ? '#' : '.';
        return ' ';
      }
      if (lx && k <= 4) {
        if (rr == 5 - k) return lx < 5 ? '/' : '\\';
        if (rr < 5 - k) return '~';
      }
      if (c && lx == 5 && k <= 8) return k == 7 ? '+' : '|';
      if (c && rr == 1 && k == 7) return '-';
      if (!c && lx == 8 && k <= 4) return k == 4 ? '=' : '#';
      if (!c && k >= 5 && k <= 8 && lx == 8 + k % 2) return k == 8 ? '.' : 'o';
      return (x * 7 + y * 13) % 23 == 0 ? '*' : (x * 3 + y * 11) % 29 == 0 ? '.' : ' ';
    } },

  { n: 23, title: 'Snow Globe', icon: '(*)', w: 45, h: 22, hint: 'A circle for the glass, a tiny tree and house inside, snow only inside the glass, and a wooden base with a label.',
    draw: (x, y) => {
      const dx = x - 22, d = hypot(dx / 2, y - 9);
      if (y >= 17) {
        const hw = 13 + (y - 17);
        if (abs(dx) > hw) return ' ';
        if (abs(dx) == hw) return dx < 0 ? '/' : '\\';
        if (y == 17 || y == 21) return '=';
        if (y == 19 && abs(dx) <= 2) return 'NOEL'[dx + 2] || ' ';
        return y == 19 ? '-' : ' ';
      }
      if (d > 9.3) return ' ';
      if (d > 8.5) return y < 9 ? (abs(dx) < 6 ? '_' : dx < 0 ? '/' : '\\') : abs(dx) < 6 ? '-' : dx < 0 ? '\\' : '/';
      if (y == 16) return '~';
      if (y >= 9 && y <= 15 && abs(x - 15) <= y - 9 && y < 14) return y == 13 ? '^' : '^';
      if (y >= 14 && y <= 15 && x == 15) return '|';
      if (y >= 10 && x >= 23 && x <= 33) {
        const r = abs(x - 28);
        if (y <= 12) return r == 2 * (y - 10) + 1 ? (x < 28 ? '/' : '\\') : r < 2 * (y - 10) + 1 ? ' ' : ' ';
        if (r <= 5) return r == 5 ? '|' : y == 15 ? '_' : r <= 1 && y >= 14 ? '#' : r == 3 && y == 13 ? '+' : ' ';
      }
      return (x * 5 + y * 11) % 13 == 0 ? '*' : (x * 3 + y * 7) % 17 == 0 ? '.' : ' ';
    } },

  { n: 24, title: 'Fireplace', icon: '#^#', w: 59, h: 24, hint: 'Offset bricks round an arched opening, a mantel with three stockings, flames from layered sine waves, logs and a hearth.',
    draw: (x, y, W, H) => {
      const dx = x - 29;
      if (y == 4) return abs(dx) <= 28 ? '=' : ' ';
      if (y < 4) return ' ';
      if (y >= 5 && y <= 11) for (const sx of [12, 29, 46]) {
        const lx = x - sx, ly = y - 5;
        if (ly <= 1 && abs(lx) <= 2) return 'O';
        if (ly > 1 && ly <= 5 && lx >= -2 && lx <= 1) return ly % 2 ? '#' : ':';
        if (ly == 6 && lx >= -2 && lx <= 4) return '#';
      }
      if (y == H - 1) return '=';
      if (y == H - 2) return abs(dx) <= 26 ? '_' : ' ';
      const ah = abs(dx) <= 15 ? 12 + 4 * (1 - sqrt(max(0, 1 - pow(dx / 15, 2)))) : 99;
      if (y > ah && abs(dx) < 15) {
        if (y >= H - 4 && abs(dx) <= 9) return y == H - 4 ? (abs(dx) == 9 ? '(' : abs(dx) == 0 ? '|' : '=') : abs(dx) % 4 ? '=' : 'o';
        const f = (H - 4 - y) - (5 + 2.2 * sin(x * .7) + 1.5 * sin(x * 1.9 + 1)) * (1 - pow(dx / 13, 2));
        return f < -3 ? '#' : f < -1.5 ? '*' : f < 0 ? '^' : f < .7 && (x + y) % 3 == 0 ? '.' : ' ';
      }
      if (y > ah - 1 && abs(dx) <= 15) return abs(dx) == 15 ? '|' : '_';
      return (x + (y % 2 ? 0 : 3)) % 6 == 0 ? '|' : y % 2 ? '_' : '_';
    } },

  { n: 25, title: 'The Advent Calendar', icon: '[*]', w: 57, h: 27, hint: 'The calendar itself: a star, rows of 1 to 6 numbered doors (25 on top), the tree sides, a trunk. Keep the rows in a list and find which door a cell is in.',
    draw: (x, y, W, H) => {
      const cx = 28, rows = [[25], [1, 2], [3, 4, 5], [6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20], [21, 22, 23, 24]];
      if (y < 3) { // the star: \ | /, - * -, / | \
        const dx = x - cx;
        if (abs(dx) == 2) return y == 1 ? '-' : (dx < 0) == (y == 0) ? '\\' : '/';
        if (dx == 0) return y == 1 ? '*' : '|';
        return (x * 7 + y * 11) % 19 == 0 ? '.' : ' ';
      }
      const r = floor((y - 3) / 3), ly = (y - 3) % 3, row = rows[r];
      if (row) {
        const k = row.length, x0 = cx - 4 * k + 1, j = floor((x - x0) / 8), lx = x - x0 - 8 * j;
        if (x >= x0 && j < k && lx < 6) { // a door: +----+, | 07 |, +----+
          if (ly != 1) return lx == 0 || lx == 5 ? '+' : '-';
          if (lx == 0 || lx == 5) return '|';
          const n = row[j];
          return lx == 1 || lx == 4 ? (n == 25 ? '*' : ' ') : String(n).padStart(2, '0')[lx - 2];
        }
        if (r > 0 && x == x0 - 2) return '/'; // the sides of the tree
        if (r > 0 && x == x0 + 8 * k - 1) return '\\';
        if (r > 0 && x > x0 - 2 && x < x0 + 8 * k - 1) return ly == 1 ? '^' : ' ';
      }
      if (y >= 24 && y <= 25 && abs(x - cx) <= 3) return abs(x - cx) == 3 ? '|' : '#'; // trunk
      if (y == H - 1) return x % 7 == 3 ? '^' : '~'; // ground
      return (x * 7 + y * 11) % 19 == 0 ? '.' : ' '; // snow
    } },
];

/* ------------------------------------------------------------------ */
/*  STANDARD DAILY — four puzzles a day (easy / medium / hard / mega).  */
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
// (The 48x22 ASCII-art set below, ART, also plays as medium with its own 1000-char budget.)
const MEDIUM_BASE = [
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

// ART (medium, 1000-char budget): ASCII art. Line art picks / \\ | _ - per cell from the edge angle; plus 3D, lighting, fractal shading.
// The budget is too small to paste the picture, so you have to find the structure.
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

const ART = [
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

const MEDIUM = [...MEDIUM_BASE, ...ART.map((p) => ({ ...p, budget: 1000 }))];

/* ------------------------------------------------------------------ */
/*  HARD: big scenes (64 x 26ish) that stack several techniques at     */
/*  once: line art, shading ramps, 3D projection, z-buffers, maths,    */
/*  reflections and shadows. 1000 chars for a ~1700-cell picture.      */
/* ------------------------------------------------------------------ */

// Icosahedron for turn angles a, b: 12 vertices (0, ±1, ±phi) cycled, faces = triples 2 apart, keep the ones facing us.
function ICO(a, b) {
  if (ICO.k == a + ',' + b) return ICO.f;
  const R = [], f = [], d = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.1;
  for (let i = 0; i < 12; i++) {
    const q = [0, i & 1 ? 1 : -1, i & 2 ? 1.618 : -1.618], s = i >> 2, x = q[s], y = q[(s + 1) % 3], z = q[(s + 2) % 3], Z = x * sin(a) + z * cos(a);
    R.push([x * cos(a) - z * sin(a), y * cos(b) - Z * sin(b), y * sin(b) + Z * cos(b)]);
  }
  for (const A of R) for (const B of R) for (const C of R) if (A < B && B < C && d(A, B) && d(B, C) && d(A, C)) {
    const n = [0, 1, 2].map((i) => (A[i] + B[i] + C[i]) / 3.97); // a face's normal points through its centre
    if (n[2] < 0) f.push([A, B, C, n]);
  }
  ICO.k = a + ',' + b;
  return (ICO.f = f);
}

// Torus knot (2,3) as a lit tube: walk the curve, sweep a ring around it, project, keep the nearest point (a z-buffer).
function KNOT(a, b) {
  if (KNOT.k == a + ',' + b) return KNOT.b;
  const B = Array(64 * 26).fill(' '), Z = Array(64 * 26).fill(0), C = (t) => [(2 + cos(3 * t)) * cos(2 * t), (2 + cos(3 * t)) * sin(2 * t), sin(3 * t)];
  for (let t = 0; t < 6.29; t += .004) {
    const p = C(t), q = C(t + .01), T = q.map((c, i) => c - p[i]), l = hypot(T[0], T[1]), N = [T[1] / l, -T[0] / l, 0];
    const M = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]], m = hypot(...M);
    for (let s = 0; s < 6.29; s += .15) {
      const n = N.map((c, i) => c * cos(s) + M[i] / m * sin(s)), r = (v) => {
        const y = v[1] * cos(a) - v[2] * sin(a), z = v[1] * sin(a) + v[2] * cos(a);
        return [v[0] * cos(b) - y * sin(b), v[0] * sin(b) + y * cos(b), z];
      };
      const P = r(p.map((c, i) => c + n[i] * .45)), k = 1 / (P[2] + 8), X = round(32 + P[0] * k * 72), Y = round(13 + P[1] * k * 34), o = X + 64 * Y;
      const L = r(n), lum = -L[0] * .4 - L[1] * .6 - L[2] * .7;
      if (Y >= 0 && Y < 26 && X >= 0 && X < 64 && k > Z[o]) { Z[o] = k; B[o] = '.,-~:;=!*#$@'[max(0, min(11, floor(lum * 7 + 3)))]; }
    }
  }
  KNOT.k = a + ',' + b;
  return (KNOT.b = B);
}

const HARD = [
  { title: 'Moonlit Castle', w: 64, h: 26, lib: [], desc: 'towers, battlements and a lit moon, all mirrored in rippling water', draw: (x, y, W, H, P, V) => {
      const c = 21 + floor(V[0] * 22), mx = c < 32 ? 50 : 13, S = (x, y) => {
        const d = abs(x - c), e = abs(d - 12), nx = (x - mx) / 8, ny = (y - 5) / 4, q = nx * nx + ny * ny;
        if (q < 1) return ' .:-=+*#%@'[max(1, min(9, floor(10 * ((.5 - V[1]) * nx - .4 * ny + .8 * sqrt(1 - q)))))];
        if (y < 5 && e < y) return e < y - 1 || y < 2 ? '^' : d < 12 == x < c ? '\\' : '/';
        if (d == 0 && y < 5 && y > 1) return '|';
        if (d > 0 && d < 3 && y == 2) return x > c ? '>' : ' ';
        const t = e < 3 ? 5 : d < 6 ? 6 : d < 18 ? 11 : 99;
        if (y >= t - (x % 2) && y < 18) return (e == 0 && y > 6 && y < 9) || (d == 3 && y > 7 && y < 10) ? '+' : d < 2 && y > 13 ? ':' : '#';
        return y == 17 ? '_' : (x * 7 + y * 13 + floor(V[2] * 9)) % 37 ? ' ' : y % 3 ? '.' : '*';
      };
      if (y < 18) return S(x, y);
      const k = S(x + round(sin(y * 1.9 + V[2] * 6) * (y - 16) / 3), floor(41.3 - y * 1.4));
      return k == '#' || k == '^' || k == '/' || k == '\\' ? '=-'[(x + y) % 2] : abs(x - mx) < y / 2 - 6 && (x * x + y) % 5 == 0 ? '-' : (x * 7 + y * y * 3) % 17 ? ' ' : '~';
    } },
  { title: 'Iso City', w: 64, h: 26, lib: [], desc: 'isometric towers in painter\'s order, a lit side, a dark side and lit windows', draw: (x, y, W, H, P, V) => {
      let c = ' ';
      const u = (x - 32) / 7, e = .12, f = .88, A = V[1] < .5 ? '#' : ':', B = A == '#' ? ':' : '#';
      for (let k = 0; k < 7; k++) for (let i = max(0, k - 3); i <= min(3, k); i++) {
        const j = k - i, h = 4 + floor(abs(sin(i * 3.7 + j * 5.3 + V[0] * 9)) * 6 + 6 * Math.exp(-((i - 1.5) ** 2 + (j - 1.5) ** 2) / 2)), t = (y - 12 + h) / 1.75, a = (t + u) / 2, b = (t - u) / 2;
        if (a > i + e && a < i + f && b > j + e && b < j + f) c = a - i < .25 || b - j < .25 || a - i > .75 || b - j > .75 ? '=' : '.';
        let q = u + j + f, z = 12 + (q + j + f) * 1.75 - y;
        if (q > i + e && q < i + f && z > 0 && z < h) c = z > 1 && z % 2 < 1 && (q * 7 | 0) % 2 ? (A == '#' ? '.' : '+') : A;
        q = i + f - u; z = 12 + (i + f + q) * 1.75 - y;
        if (q > j + e && q < j + f && z > 0 && z < h) c = z > 1 && z % 2 < 1 && (q * 7 | 0) % 2 ? (B == '#' ? '.' : '+') : B;
      }
      return c;
    } },
  { title: 'Mandelbrot', w: 64, h: 26, lib: [], desc: 'z = z * z + c with smooth escape-time shading', draw: (x, y, W, H, P, V) => {
      const w = 3.3 / (1 + V[0] * .3), a = -.65 - V[1] * .1 + (x - 31.5) / 64 * w, b = (V[2] - .5) * .2 + (y - 12.5) / 64 * w * 2;
      let r = 0, i = 0, n = 0;
      for (; n < 80 && r * r + i * i < 64; n++) [r, i] = [r * r - i * i + a, 2 * r * i + b];
      if (n == 80) return '@';
      const m = n + 1 - Math.log2(Math.log2(r * r + i * i) / 2);
      return ' .,:;-=+*#%'[max(0, min(10, floor((Math.log(m) - 1) * 3.2)))];
    } },
  { title: 'Sphere & Shadow', w: 64, h: 26, lib: [], desc: 'ray-trace a lit sphere on a checker floor, with the shadow it casts', draw: (x, y, W, H, P, V) => {
      const u = (x - 31.5) / 26, v = (12.5 - y) / 13 - .35, n = hypot(u, v, 2), d = [u / n, v / n, 2 / n], o = [0, 2, -5];
      const C = [(V[0] - .5) * 3, 1.5, 0], A = V[1] * 2.6 + .3, Lt = [cos(A) * .6, .7, -sin(A) * .6 - .2], ll = hypot(...Lt), l = Lt.map((c) => c / ll);
      const hit = (o, d) => { const p = o.map((c, i) => c - C[i]), b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], q = b * b - (p[0] ** 2 + p[1] ** 2 + p[2] ** 2) + 2.25; return q > 0 && -b - sqrt(q) > 0 ? -b - sqrt(q) : 0; };
      const t = hit(o, d);
      if (t) {
        const N = [0, 1, 2].map((i) => o[i] + d[i] * t - C[i]), f = (N[0] * l[0] + N[1] * l[1] + N[2] * l[2]) / 1.5;
        return ' .:-=+*#%@'[max(1, min(9, floor(1.5 + 7.5 * max(0, f))))];
      }
      if (d[1] >= 0) return ' ';
      const s = -o[1] / d[1], p = [o[0] + d[0] * s, 0, o[2] + d[2] * s], k = (floor(p[0] * (1.6 + V[2])) + floor(p[2] * (1.6 + V[2]))) & 1, sh = hit(p, l);
      return s > 30 ? ' ' : sh ? (k ? ':' : '.') : k ? '#' : '-';
    } },
  { title: 'Icosahedron', w: 64, h: 26, lib: [ICO], desc: '20 faces, flat shaded; back faces hidden, front edges drawn by angle', draw: (x, y, W, H, P, V) => {
      const F = ICO(V[0] * 2, .3 + V[1]), X = (x - 32) / 11, Y = (y - 13) * 2 / 11;
      let e = 9, g = ' ', s = ' ';
      for (const [A, B, C, n] of F) {
        let k = 0;
        for (const [p, q] of [[A, B], [B, C], [C, A]]) {
          const ux = q[0] - p[0], uy = q[1] - p[1], sx = X - p[0], sy = Y - p[1], t = max(0, min(1, (sx * ux + sy * uy) / (ux * ux + uy * uy))), m = hypot(sx - t * ux, (sy - t * uy) / 2) * 11;
          if (sx * uy > sy * ux) k++;
          if (m < e) { e = m; g = '-\\|/'[round(atan2(uy, ux) / PI * 4 + 8) % 4]; }
        }
        if (k == 3 || k == 0) s = ' .:-=+*#%@'[max(1, min(9, floor(5 - 4.4 * (n[0] * .5 + n[1] * .6 - n[2] * .5) / .9)))];
      }
      return e < .8 ? g : s;
    } },
  { title: 'Mountain Range', w: 64, h: 26, lib: [], desc: 'four ridgelines of summed sines; nearer is denser, slopes lit from one side', draw: (x, y, W, H, P, V) => {
      const r = (k, x) => 5 + k * 4.5 - (3 + k) * (sin(x * (.21 - k * .03) + V[k % 3] * 6 + k) * .6 + sin(x * (.5 - k * .05) + k * 2) * .3 + sin(x * 1.3 + k) * .1);
      for (let k = 3; k >= 0; k--) {
        const t = r(k, x), s = r(k, x + 1) - r(k, x - 1);
        if (y >= floor(t)) return y == floor(t) ? (k == 0 && t < 5 ? '^' : s > .9 ? '\\' : s < -.9 ? '/' : '_') : ['.:', ':=', '=%', '%#'][k][s * (V[1] - .5) > 0 ? 1 : 0];
      }
      const d = hypot((x - 10 - V[0] * 44) / 2, y - 3.5);
      return d < 2.6 ? '@' : d < 3.6 ? 'o' : (x * 11 + y * 23) % 47 ? ' ' : '.';
    } },
  { title: 'Ferris Wheel', w: 64, h: 26, lib: [], desc: 'a turning wheel: rim, spokes picked by angle, cars that always hang down, an A-frame and its reflection', draw: (x, y, W, H, P, V) => {
      const g = (a) => '-\\|/'[(round(a / PI * 4) % 4 + 4) % 4], f = V[0] * PI / 4, S = (x, y) => {
        const dx = (x - 32) / 2, dy = y - 9.5, d = hypot(dx, dy), a = atan2(dy, dx);
        for (let k = 0; k < 8; k++) {
          const b = f + k * PI / 4, X = 32 + 18 * cos(b), Y = round(9.5 + 9 * sin(b));
          if (y == Y + 1 && abs(x - X) < 2.5) return abs(x - X) > 1.5 ? (x < X ? '[' : ']') : 'o';
          if (y == Y + 2 && abs(x - X) < 1.5) return '=';
        }
        if (d < 1.2) return '@';
        if (abs(d - 9) < .5) return (round(a * 16 / PI) & 1) && V[1] > .3 ? '*' : g(a + PI / 2);
        if (abs(d - 7.5) < .4) return '.';
        for (let k = 0; k < 8; k++) if (d < 9 && abs(dx * sin(f + k * PI / 4 + PI / 8) - dy * cos(f + k * PI / 4 + PI / 8)) < .5) return g(f + k * PI / 4 + PI / 8);
        for (const s of [-1, 1]) if (y > 9 && y < 22 && abs(x - 32 - s * (y - 9.5) * .9) < .6) return s > 0 ? '\\' : '/';
        return y == 21 ? (x % 9 == 4 ? '|' : '_') : y < 21 && (x * 7 + y * 13) % 41 == 0 ? '.' : ' ';
      };
      if (y < 22) return S(x, y);
      const c = S(x + round(sin(y * 2.3 + V[2] * 6)), 42 - y * 1.6 | 0);
      return c != ' ' && c != '.' && (x + y) % 2 ? '~' : (x * 5 + y) % 13 ? ' ' : '-';
    } },
  { title: 'Steam Train', w: 64, h: 24, lib: [], desc: 'boiler, cab, tender, spoked wheels on the rails and a trail of smoke', draw: (x, y, W, H, P, V) => {
      const R = (a, b, c, d) => x >= a && x <= b && y >= c && y <= d, f = V[0] * 6.3;
      for (let i = 0; i < 5; i++) { const r = hypot((x - 18 - i * (6 + V[1] * 3)) / 2, y - 3 + i * .5) / (1 + i * .35); if (r < 1) return r < .5 ? '@' : r < .8 ? 'O' : 'o'; }
      for (const [c, w, r] of [[11, 20, 2], [23, 19, 3], [36, 19, 3], [55, 20, 2], [61, 20, 2]]) {
        const d = hypot((x - c) / 2, y - w), a = atan2(y - w, (x - c) / 2) - f;
        if (d < r + .5 && !(r > 2 && R(9, 52, 16, 16))) return d > r - .5 ? '#' : d < .8 ? 'o' : abs(sin(a * 3)) * d < .5 ? '*' : ' ';
      }
      if (y == 18 && x > 23 + 3 * cos(f) && x < 36 + 3 * cos(f)) return '=';
      if (R(40, 52, 4, 4)) return '_';
      if (R(41, 51, 5, 15)) return R(44, 48, 7, 9) ? ' ' : x == 41 || x == 51 ? '|' : '%';
      if (R(14, 19, 4, 4)) return '_';
      if (R(15, 18, 5, 9)) return x == 15 || x == 18 ? '|' : '#';
      if (hypot((x - 28) / 2, y - 9.5) < 2) return '@';
      if (R(11, 40, 10, 15)) return x == 11 + round(abs(y - 12.5) / 2) ? '(' : x < 11 + abs(y - 12.5) / 2 ? ' ' : x % 6 == 0 ? '|' : '-=#%%#'[y - 10];
      if (R(9, 52, 16, 16)) return '=';
      if (R(5, 10, 17, 21) && x >= 10 - (y - 16) * 1.2) return '/';
      if (R(54, 63, 8, 15)) return y == 8 ? (x % 2 ? '^' : 'n') : x == 54 || x == 63 || y == 15 ? '#' : '=';
      return R(52, 54, 15, 15) ? '-' : y == 22 ? '=' : y == 23 ? (x % 4 ? '_' : 'H') : ' ';
    } },
  { title: 'Chess Pieces', w: 64, h: 26, lib: [], desc: 'rook, bishop, king and pawn turned on a lathe, lit, on a perspective board', draw: (x, y, W, H, P, V) => {
      const S = ['665555555556677', '1345554353345677', '1415665644456777', '355536334677'], o = floor(V[0] * 4), lx = V[1] * 2 - 1;
      for (let i = 0; i < 4; i++) {
        const s = S[(i + o) % 4], c = 9 + i * 15, r = y - 22 + s.length, w = +s[r], d = x - c;
        if (r >= 0 && abs(d) < w && !(s[0] == 6 && r == 0 && (d + 9) % 4 == 1) && !(s[1] == 3 && r > 1 && r < 4 && d == r - 1)) {
          const n = d / w;
          return ' .:-=+*#%@'[max(1, min(9, floor(10 * (.75 * sqrt(1 - n * n) + .45 * n * lx))))];
        }
        if (y > 21 && y < 24 && abs(x - c + lx * 7) < 7 - (y - 22) * 2) return ' ';
      }
      if (y < 17) return ' ';
      const z = 30 / (y - 13), k = (floor((x - 32) * z / 30 + V[2] * 8) + floor(z / 1.5)) & 1;
      return k ? '%' : '.';
    } },
  { title: 'Torus Knot', w: 64, h: 26, lib: [KNOT], desc: 'a (2,3) knot as a lit tube: sweep, project, z-buffer, shade by the normal', draw: (x, y, W, H, P, V) => KNOT(.2 + V[0] * .6, V[1] * 6)[x + 64 * y] },
  { title: 'Ocean Sunset', w: 64, h: 26, lib: [], desc: 'a glowing sun, streaky clouds, waves in perspective and a broken reflection', draw: (x, y, W, H, P, V) => {
      const sx = 14 + V[0] * 36, sy = 11 - V[1] * 5, d = hypot((x - sx) / 2, y - sy), bx = sx < 32 ? 48 : 14;
      if (y < 13) {
        const cl = sin(x * .13 + y * 1.7 + V[2] * 6) + sin(x * .29 - y * .9) * .6 > 1.15 && y > 1 && y < 10;
        if (y > 8 && x <= bx && x >= bx - (y - 8)) return x == bx ? '|' : '/';
        if (y == 12 && abs(x - bx + 1) < 4) return '=';
        if (d < 5) return cl ? '=' : d < 2.5 ? '@' : d < 4 ? '#' : '*';
        return cl ? (d < 9 ? '~' : '-') : d < 7 ? '.' : (x * 13 + y * 7) % 43 ? ' ' : '.';
      }
      if (y == 13) return '_';
      const k = y - 12.5, f = sin((x + sin(y * 1.3) * 4) * 1.6 / k + y * 2.1 + V[2] * 9);
      return abs(x - sx) < (2 + k * .9) * (sy < 12 ? 1 : 0) && f > -.4 ? (y % 2 ? '=' : '-') : f > .8 ? '~' : ' ';
    } },
  { title: 'Clockwork', w: 64, h: 28, lib: [], desc: 'three meshing gears: teeth from cos(n * angle), spokes, hubs, all in step', draw: (x, y, W, H, P, V) => {
      const a = V[1] * .5 - .25, b = a + (a > 0 ? -1.9 : 1.9), p = V[0] * 2, X = 20 + 28.8 * cos(a), Y = 14 + 14.4 * sin(a);
      const q = a + PI - (PI - 10 * (a - p)) / 6, G = [[20, 14, 9, 10, p, 5], [X, Y, 5.4, 6, q, 4], [X + 18 * cos(b), Y + 9 * sin(b), 3.6, 4, b + PI - (PI - 6 * (b - q)) / 4, 3]];
      for (const [cx, cy, R, n, f, m] of G) {
        const dx = (x - cx) / 2, dy = y - cy, r = hypot(dx, dy), t = atan2(dy, dx), g = ((t - f) * m / 2 / PI % 1 + 1) % 1;
        if (r < R + 1 && (r < R - 1 || cos(n * (t - f)) > 0)) {
          if (r > R - 2.4) return '@%#*+:'[floor(2.9 + 1.7 * (dx + dy) / r)];
          const e = (g - round(g)) * 2 * PI / m;
          return r < .8 ? 'O' : r < 1.8 ? '@' : abs(r * sin(e)) < .7 ? '-\\|/'[(round((t - e) / PI * 4) % 4 + 4) % 4] : ' ';
        }
      }
      return ' ';
    } },
];

/* ------------------------------------------------------------------ */
/*  MEGA: the boss of the day. 100 x 40, 12-frame renders: ray marching, soft     */
/*  shadows, reflections and fractals. No budget beyond the global     */
/*  code limit; getting close is the game.                             */
/* ------------------------------------------------------------------ */

// 16-step brightness ramp, v in 0..1.
// 69 tones from dark to bright, so light falls off smoothly instead of in a few bands.
function RAMP(v) {
  const R = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  return R[max(0, min(R.length - 1, floor(v * R.length)))];
}

// Ray-march one ray per cell. sdf(x, y, z) is the distance to the scene; shade(p, n, d, t) turns a hit into 0..1
// (or a glyph); sky(d, x, y) does the same for misses. Each finished picture is cached under key.
function RAY(key, W, H, E, A, zoom, sdf, shade, sky) {
  const C = (RAY.c = RAY.c || {});
  if (C[key]) return C[key];
  const nm = (v) => { const l = hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const f = nm([A[0] - E[0], A[1] - E[1], A[2] - E[2]]), r = nm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const B = [];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const px = (x + .5 - W / 2) / H, py = (H / 2 - y - .5) * 2 / H, d = nm([0, 1, 2].map((i) => f[i] * zoom + r[i] * px + u[i] * py));
      let t = 0, h = 1, i = 0;
      for (; i < 160 && t < 60; i++) { h = sdf(E[0] + d[0] * t, E[1] + d[1] * t, E[2] + d[2] * t); if (h < .0015 * t) break; t += h; }
      let v;
      if (h < .0015 * t) {
        const p = [E[0] + d[0] * t, E[1] + d[1] * t, E[2] + d[2] * t], e = .002, s = (a, b, c) => sdf(p[0] + a, p[1] + b, p[2] + c);
        v = shade(p, nm([s(e, 0, 0) - s(-e, 0, 0), s(0, e, 0) - s(0, -e, 0), s(0, 0, e) - s(0, 0, -e)]), d, t);
      } else v = sky(d, x, y);
      row += typeof v == 'string' ? v : RAMP(v);
    }
    B.push(row);
  }
  return (C[key] = B);
}

// Soft shadow toward light l from p: 0 = fully shadowed, 1 = lit; k sets how soft the penumbra is.
function SOFT(sdf, p, l, k) {
  let s = 1, t = .03;
  for (let i = 0; i < 64 && t < 12; i++) {
    const h = sdf(p[0] + l[0] * t, p[1] + l[1] * t, p[2] + l[2] * t);
    if (h < .0005) return 0;
    s = min(s, k * h / t);
    t += min(max(h, .02), .4);
  }
  return s;
}

// Three objects on a tiled floor under one light: soft shadows and ambient occlusion.
function STILL(V) {
  const a = V[1] * 6.28, l = [cos(V[0] * 2.4 + .4) * .7, .7, -.5], ll = hypot(...l), L = l.map((c) => c / ll);
  const obj = (x, y, z) => {
    const sp = hypot(x + 1.7, y - 1, z) - 1;
    const tx = x - 1.5, tz = z - .2, u = tx * cos(a) - tz * sin(a), w = tx * sin(a) + tz * cos(a), to = hypot(hypot(u, y - 1.1) - .75, w) - .3;
    const qx = abs(x + .1) - .5, qy = abs(y - .5) - .5, qz = abs(z - 1.9) - .5, bx = hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - .06;
    return min(sp, to, bx);
  };
  const sdf = (x, y, z) => min(y, obj(x, y, z));
  return RAY('still' + V, 100, 40, [4.5 * sin(V[2] - .5), 2.4, -5], [0, .9, .7], 1.9, sdf, (p, n, d) => {
    const sh = SOFT(sdf, p, L, 10), dif = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * sh;
    let ao = 0; for (let i = 1; i < 5; i++) ao += (i * .1 - sdf(p[0] + n[0] * i * .1, p[1] + n[1] * i * .1, p[2] + n[2] * i * .1)) / i;
    const fl = p[1] < obj(...p), k = fl ? ((floor(p[0]) + floor(p[2])) & 1 ? .5 : .38) * max(0, 1 - hypot(p[0], p[2] - 1) / 12) : 1;
    const hx = L[0] - d[0], hy = L[1] - d[1], hz = L[2] - d[2], hl = hypot(hx, hy, hz), sp = fl ? 0 : pow(max(0, (n[0] * hx + n[1] * hy + n[2] * hz) / hl), 30) * sh;
    return (.1 + .9 * dif * k + .5 * sp) * max(0, 1 - ao * 1.5);
  }, () => 0);
}

// A rotating torus floating over a polished checker floor: shading, specular, a soft shadow and its mirror image.
function MIRROR(V) {
  const A = .7 + V[0] * 1.2, B = V[1] * 6.28, ca = cos(A), sa = sin(A), cb = cos(B), sb = sin(B), L = [-.48, .78, -.4];
  const tor = (x, y, z) => {
    y -= 2.3;
    const y1 = y * ca - z * sa, z1 = y * sa + z * ca, x2 = x * cb - y1 * sb, y2 = x * sb + y1 * cb;
    return hypot(hypot(x2, z1) - 1.5, y2) - .6;
  };
  const sdf = (x, y, z) => min(y, tor(x, y, z));
  const lit = (p, n, d) => {
    const dif = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]), hx = L[0] - d[0], hy = L[1] - d[1], hz = L[2] - d[2], hl = hypot(hx, hy, hz);
    return .18 + .7 * dif + .25 * max(0, -n[1]) + .6 * pow(max(0, (n[0] * hx + n[1] * hy + n[2] * hz) / hl), 24);
  };
  return RAY('mirror' + V, 100, 40, [0, 3.2, -7], [0, 1.5, 0], 1.6, sdf, (p, n, d, t) => {
    if (p[1] > tor(...p)) return lit(p, n, d);
    const k = (floor(p[0] * .9 + V[2] * 2) + floor(p[2] * .9)) & 1, r = [d[0], -d[1], d[2]], fog = max(0, 1 - t / 22);
    let s = .02, h = 1;
    for (let i = 0; i < 90 && s < 20; i++) { h = tor(p[0] + r[0] * s, .001 + r[1] * s, p[2] + r[2] * s); if (h < .002) break; s += h; }
    let v = (k ? .2 : .07) * (.3 + .7 * SOFT(tor, p, L, 8));
    if (h < .002) {
      const q = [p[0] + r[0] * s, r[1] * s, p[2] + r[2] * s], e = .002, f = (a, b, c) => tor(q[0] + a, q[1] + b, q[2] + c);
      const m = [f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)], ml = hypot(...m);
      v = v * .3 + .55 * lit(q, m.map((c) => c / ml), r);
    }
    return v * fog;
  }, () => 0);
}

// Ray-marched Menger sponge (three levels of cut-out crosses), turned in 3D, with a soft shadow and occlusion.
function SPONGE(V) {
  const a = .45 + V[0] * .4, b = .3 + V[1] * .3, L = [.45, .65, -.62];
  const sdf = (x, y, z) => {
    const X = x * cos(a) - z * sin(a), Z0 = x * sin(a) + z * cos(a), Y = y * cos(b) - Z0 * sin(b), Z = y * sin(b) + Z0 * cos(b);
    const qx = abs(X) - 1, qy = abs(Y) - 1, qz = abs(Z) - 1;
    let d = hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0), s = 1;
    for (let m = 0; m < 2; m++) {
      const md = (v) => (((v * s) % 2) + 2) % 2 - 1, rx = abs(1 - 3 * abs(md(X))), ry = abs(1 - 3 * abs(md(Y))), rz = abs(1 - 3 * abs(md(Z)));
      s *= 3;
      d = max(d, (min(max(rx, ry), max(ry, rz), max(rz, rx)) - 1) / s);
    }
    return d;
  };
  return RAY('sponge' + V, 100, 40, [0, 0, -3.7], [0, 0, 0], 1.6, sdf, (p, n) => {
    const dif = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * (.3 + .7 * SOFT(sdf, p, L, 16));
    let ao = 0; for (let i = 1; i < 5; i++) ao += (i * .04 - sdf(p[0] + n[0] * i * .04, p[1] + n[1] * i * .04, p[2] + n[2] * i * .04)) / i;
    return (.1 + .9 * dif) * max(.3, 1 - ao * 4);
  }, (d, x, y) => ((x * 7 + y * 13) % 31 ? ' ' : '.'));
}

// A ringed planet, traced exactly: banded globe, rings with gaps, the rings' shadow on the globe and the globe's on the rings.
function RINGS(V) {
  const C = (RINGS.c = RINGS.c || {}), key = '' + V;
  if (C[key]) return C[key];
  const e = .28 + V[0] * .2, ro = V[1] * .6 - .3, N = [-sin(ro) * cos(e), cos(ro) * cos(e), sin(e)], la = V[1] * 2 - 1 + .6 * sin((V[3] || 0) * 2 * PI), L0 = [la, .35, -.6], ll = hypot(...L0), L = L0.map((c) => c / ll);
  const dens = (r) => r < 1.45 || r > 2.2 ? 0 : (abs(r - 1.85) < .06 ? .1 : 1) * (.55 + .45 * sin(r * 37) * sin(r * 11));
  const ring = (o, d) => { const dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2], t = -(o[0] * N[0] + o[1] * N[1] + o[2] * N[2]) / dn; return t > 0 ? [t, hypot(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t)] : [-1, 0]; };
  const ball = (o, d, c, r) => { const p = [o[0] - c[0], o[1] - c[1], o[2] - c[2]], b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], q = b * b - p[0] * p[0] - p[1] * p[1] - p[2] * p[2] + r * r; return q > 0 && -b - sqrt(q) > 0 ? -b - sqrt(q) : -1; };
  const ph = (V[3] || 0) * 2 * PI + V[2] * 6, M = [2.3 * cos(ph), 1.45 - V[2] * .5, 1.2 * sin(ph)], E = [0, 0, -4.5], B = [];
  for (let y = 0; y < 40; y++) {
    let row = '';
    for (let x = 0; x < 100; x++) {
      const dx = (x + .5 - 50) / 40 * .45, dy = (20 - y - .5) / 20 * .45, dl = hypot(dx, dy, 1), d = [dx / dl, dy / dl, 1 / dl];
      const ts = ball(E, d, [0, 0, 0], 1), [tr, rr] = ring(E, d), tm = ball(E, d, M, .28);
      let v = (x * 17 + y * 31) % 53 ? 0 : (x * 7 + y) % 3 ? .1 : .6;
      if (tm > 0) { const n = [E[0] + d[0] * tm - M[0], E[1] + d[1] * tm - M[1], E[2] + d[2] * tm - M[2]].map((c) => c / .28); v = .05 + .8 * max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]); }
      if (ts > 0 && (tm < 0 || ts < tm)) {
        const p = [d[0] * ts, d[1] * ts, E[2] + d[2] * ts], lat = p[0] * N[0] + p[1] * N[1] + p[2] * N[2], [tq, rq] = ring(p, L);
        const sp = hypot(p[0] - .62 * cos((V[3] || 0) * 2 * PI), (lat + .38) * 2.4), band = (.75 + .25 * sin(lat * 14 + sin(lat * 31) * .6 + p[0] * .8)) * (sp < .2 ? .5 + 2.2 * sp : 1), shd = tq > 0 ? 1 - .8 * dens(rq) : 1;
        v = (.06 + 1.05 * max(0, p[0] * L[0] + p[1] * L[1] + p[2] * L[2]) * shd) * band;
      }
      if (tr > 0 && dens(rr) > 0 && (ts < 0 || tr < ts) && (tm < 0 || tr < tm)) {
        const q = [d[0] * tr, d[1] * tr, E[2] + d[2] * tr], lit = ball(q, L, [0, 0, 0], 1) > 0 ? .08 : 1;
        v = dens(rr) * (.15 + .45 * lit) * (.6 + .4 * abs(L[0] * N[0] + L[1] * N[1] + L[2] * N[2]));
      }
      row += RAMP(v);
    }
    B.push(row);
  }
  return (C[key] = B);
}

// Whitted-style ray tracer: three spheres (one a mirror) on a checker floor, shadows and two bounces of reflection.
function SPHERES(V) {
  const C = (SPHERES.c = SPHERES.c || {}), key = '' + V;
  if (C[key]) return C[key];
  const S = [[-2 + V[0] * .8, 1.3, 1, 1.3, .75], [.9, .8 + V[1] * .4, -.6, .8 + V[1] * .4, .05], [2.5, .7, 1.6 - V[2] * 1.6, .7, .3]];
  const Lp = [-4 + V[2] * 8, 7, -4];
  const hit = (o, d) => {
    let best = 1e9, id = -1;
    S.forEach(([cx, cy, cz, r], i) => { const px = o[0] - cx, py = o[1] - cy, pz = o[2] - cz, b = px * d[0] + py * d[1] + pz * d[2], q = b * b - px * px - py * py - pz * pz + r * r; if (q > 0) { const t = -b - sqrt(q); if (t > .001 && t < best) { best = t; id = i; } } });
    if (d[1] < 0) { const t = -o[1] / d[1]; if (t > .001 && t < best) { best = t; id = 3; } }
    return [best, id];
  };
  const trace = (o, d, depth) => {
    const [t, id] = hit(o, d);
    if (id < 0) return max(0, d[1]) * .7;
    const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
    let n, refl, base;
    if (id == 3) { n = [0, 1, 0]; refl = .25; base = (floor(p[0]) + floor(p[2])) & 1 ? .6 : .25; base *= max(0, 1 - t / 25); }
    else { const s = S[id]; n = [(p[0] - s[0]) / s[3], (p[1] - s[1]) / s[3], (p[2] - s[2]) / s[3]]; refl = s[4]; base = 1; }
    const l0 = [Lp[0] - p[0], Lp[1] - p[1], Lp[2] - p[2]], ld = hypot(...l0), l = l0.map((c) => c / ld);
    const lit = hit(p, l)[0] < ld ? 0 : 1, dif = max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) * lit;
    const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], r = [d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1], d[2] - 2 * dn * n[2]];
    const spec = id < 3 ? pow(max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2]), 40) * lit : 0;
    let v = base * (.08 + .8 * dif) + .7 * spec;
    if (depth < 2 && refl > 0) v = v * (1 - refl) + refl * trace(p, r, depth + 1);
    return v;
  };
  const B = [], E = [0, 2.4, -6.5];
  for (let y = 0; y < 40; y++) {
    let row = '';
    for (let x = 0; x < 100; x++) {
      const dx = (x + .5 - 50) / 40 * .48, dy = (20 - y - .5) / 20 * .48 - .2, dl = hypot(dx, dy, 1);
      row += RAMP(trace(E, [dx / dl, dy / dl, 1 / dl], 0));
    }
    B.push(row);
  }
  return (C[key] = B);
}

// An open colonnade: fluted columns repeat down the hall, the sun throws their soft shadows across the tiles, fog far off.
function HALL(V) {
  const L0 = [(V[0] * .6 + .3) * (V[2] < .5 ? 1 : -1), .6, -.5], ll = hypot(...L0), L = L0.map((c) => c / ll);
  const sdf = (x, y, z) => {
    const ax = abs(x) - 2.4, mz = ((z % 3) + 4.5) % 3 - 1.5, a = atan2(mz, ax), r = hypot(ax, mz);
    const col = max(r - .36 - .012 * cos(a * 8), y - 3.6, -y), cap = max(abs(ax) - .5, abs(mz) - .5, abs(y - 3.75) - .15), base = max(abs(ax) - .45, abs(mz) - .45, y - .22);
    const beam = max(abs(ax) - .45, abs(y - 4.15) - .25, -z - 3 + 3 * (V[3] || 0));
    return min(y, col, cap, base, beam);
  };
  return RAY('hall' + V, 100, 40, [(V[1] - .5) * .8, 1.8, -4 + 3 * (V[3] || 0)], [(V[1] - .5) * .8, 2.1, 10 + 3 * (V[3] || 0)], 1.2, sdf, (p, n, d, t) => {
    const sh = SOFT(sdf, p, L, 12), dif = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * sh;
    const k = p[1] < .01 && n[1] > .9 ? ((p[0] + 9) % 1.5 < .1 || (p[2] + 9) % 1.5 < .15 ? .3 : .6) : 1;
    return (.1 + .85 * dif) * k * Math.exp(-t * .04);
  }, () => 0);
}

// The Julia set for c on a circle of radius 0.7885: smooth escape-time shading, turned and zoomed by the day.
function JULIA(V) {
  const C = (JULIA.c = JULIA.c || {}), key = '' + V;
  if (C[key]) return C[key];
  const an = 2 + V[0] * .9, cr = .7885 * cos(an), ci = .7885 * sin(an), ro = V[1] * PI, z = 1.25 + V[2] * .5, B = [];
  for (let y = 0; y < 40; y++) {
    let row = '';
    for (let x = 0; x < 100; x++) {
      const u = (x - 49.5) / 40 / z * 1.6, w = (y - 19.5) / 20 / z * 1.6;
      let a = u * cos(ro) - w * sin(ro), b = u * sin(ro) + w * cos(ro), n = 0;
      for (; n < 200 && a * a + b * b < 256; n++) [a, b] = [a * a - b * b + cr, 2 * a * b + ci];
      row += n == 200 ? '$' : RAMP(sqrt(max(0, n + 1 - Math.log2(Math.log2(a * a + b * b) / 2)) / 60));
    }
    B.push(row);
  }
  return (C[key] = B);
}

// A snowman, ray-marched from spheres, a cone, capsules and cylinders: soft shadows on bumpy snow, per-part materials.
function SNOWMAN(V) {
  const yaw = V[0] * 1.6 - .8, cy = cos(yaw), sy = sin(yaw), la = V[1] * 2.4 - 1.2, L0 = [sin(la) * .7, .6, -cos(la) * .5 - .2], ll = hypot(...L0), L = L0.map((c) => c / ll);
  const cap = (x, y, z, a, b, r) => { const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return hypot(px - bx * h, py - by * h, pz - bz * h) - r; };
  const parts = (X, y, Z) => {
    const x = X * cy - Z * sy, z = X * sy + Z * cy;
    const snow = min(hypot(x, y - 1, z) - 1.05, hypot(x, y - 2.35, z) - .75, hypot(x, y - 3.35, z) - .52);
    const hat = min(max(hypot(x, z) - .36, abs(y - 4.05) - .32), max(hypot(x, z) - .6, abs(y - 3.75) - .04));
    const coal = min(hypot(x - .18, y - 3.48, z + .45) - .07, hypot(x + .18, y - 3.48, z + .45) - .07, hypot(x, y - 2.55, z + .74) - .08, hypot(x, y - 2.2, z + .75) - .08, hypot(x, y - 1.85, z + .66) - .08);
    const nose = cap(x, y, z, [0, 3.33, -.5], [0, 3.28, -1.05], .02) - .06 * max(0, min(1, (z + 1.05) / .55));
    const arms = min(cap(x, y, z, [.65, 2.5, 0], [1.6, 3.1, 0], .04), cap(x, y, z, [-.65, 2.5, 0], [-1.5, 2.9, .2], .04), cap(x, y, z, [1.35, 2.95, 0], [1.5, 3.35, 0], .03));
    return [snow, hat, coal, nose, arms];
  };
  const ground = (x, y, z) => y - .04 * sin(x * 1.3) * sin(z * 1.1 + 1);
  const sdf = (x, y, z) => min(ground(x, y, z), ...parts(x, y, z));
  return RAY('snow' + V, 100, 40, [0, 2.7, -5.6], [0, 2.1, 0], 1.75, sdf, (p, n, d) => {
    const q = parts(...p), g = ground(...p), m = min(...q), id = g < m ? 5 : q.indexOf(m), alb = [1, .12, .05, .6, .3, .5][id];
    const dif = max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * SOFT(sdf, p, L, 12);
    return (.12 + .85 * dif) * alb + (id == 0 ? .08 : 0);
  }, (d, x, y) => { // snow falling past: the pattern drops a full screen per loop, so it repeats seamlessly
    const q = y - floor((V[3] || 0) * 40), k = (a, m) => ((a % m) + m) % m;
    return k(x * 7 + q * 17, 29) == 0 ? '*' : k(x * 13 + q * 5, 37) == 0 ? '.' : k(x * 3 + q * 11, 53) == 0 ? .25 : 0;
  });
}

// Bonus (id mega) is animated: draw(x, y, t) is asked for 12 frames, t = 0, 1/12 ... 11/12, and the loop is seamless.
const MEGA_FRAMES = 12;
const MEGA = [
  { title: 'Still Life', w: 100, h: 40, lib: [RAMP, RAY, SOFT, STILL], desc: 'ray-marched sphere, spinning torus and box with soft shadows and ambient occlusion', draw: (x, y, W, H, P, V, t) => STILL([V[0], V[1] + t, V[2]])[y][x] },
  { title: 'Donut Mirror', w: 100, h: 40, lib: [RAMP, RAY, SOFT, MIRROR], desc: 'the donut, grown up: a torus turning over a polished floor that reflects it', draw: (x, y, W, H, P, V, t) => MIRROR([V[0], V[1] + t, V[2]])[y][x] },
  { title: 'Menger Sponge', w: 100, h: 40, lib: [RAMP, RAY, SOFT, SPONGE], desc: 'a fractal cube with crosses cut through it twice over, turning once round, ray-marched and lit', draw: (x, y, W, H, P, V, t) => SPONGE([V[0] + t * 2 * PI / .4, V[1], V[2]])[y][x] },
  { title: 'Ringed Giant', w: 100, h: 40, lib: [RAMP, RINGS], desc: 'a gas giant with banded clouds, rings and their shadows, and a moon on its orbit', draw: (x, y, W, H, P, V, t) => RINGS([V[0], V[1], V[2], t])[y][x] },
  { title: 'Three Spheres', w: 100, h: 40, lib: [RAMP, SPHERES], desc: 'a classic ray tracer: a drifting mirror ball, a swinging light, reflections of reflections', draw: (x, y, W, H, P, V, t) => SPHERES([V[0] + .3 * sin(t * 2 * PI), V[1], V[2] + .1 * cos(t * 2 * PI)])[y][x] },
  { title: 'Colonnade', w: 100, h: 40, lib: [RAMP, RAY, SOFT, HALL], desc: 'walking between fluted columns into fog, their soft shadows raking the tiles', draw: (x, y, W, H, P, V, t) => HALL([V[0], V[1], V[2], t])[y][x] },
  { title: 'Julia Bloom', w: 100, h: 40, lib: [RAMP, JULIA], desc: 'a Julia set turning and breathing, 200 iterations of smooth escape-time shading', draw: (x, y, W, H, P, V, t) => JULIA([V[0] + .05 * sin(t * 2 * PI), V[1] + t, V[2]])[y][x] },
  { title: 'Snowman', w: 100, h: 40, lib: [RAMP, RAY, SOFT, SNOWMAN], desc: 'a ray-marched snowman in falling snow and a swinging light: coal eyes, carrot nose, top hat, soft shadows', draw: (x, y, W, H, P, V, t) => SNOWMAN([V[0] + .12 * sin(t * 2 * PI), V[1] + .25 * cos(t * 2 * PI), V[2], t])[y][x] },
].map((m) => ({ ...m, frames: MEGA_FRAMES }));


export const STANDARD = { easy: EASY, medium: MEDIUM, hard: HARD, mega: MEGA };
export const TIERS = ['easy', 'medium', 'hard', 'mega'];
/** What players see: the 4th daily is called BONUS (its internal id stays 'mega' so saves and links keep working). */
export const TIER_NAME = { easy: 'easy', medium: 'medium', hard: 'hard', mega: 'bonus' };
/** Code budget per tier in golf chars (whitespace and comments are free). null = only the global MAX_CODE.
 *  A pool item may override its tier's budget with its own `budget` field (the ART set in medium uses 1000). */
export const BUDGET = { easy: null, medium: 400, hard: 1000, mega: null };
export const budgetFor = (item, tier) => (item.budget !== undefined ? item.budget : BUDGET[tier]);

/** A runnable reference solution: helper functions, the palette if used, then draw. */
function refSrc(draw, lib = [], pal, v) {
  const src = draw.toString(), usesP = /^\(x, y, W, H, P\)/.test(src), usesV = /^\(x, y, W, H, P, V[,)]/.test(src), usesT = /^\(x, y, W, H, P, V, t\)/.test(src);
  const d = src.replace(/^\(x, y[^)]*\) =>/, usesT ? '(x, y, t) =>' : '(x, y) =>');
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
    lesson: 'y is the row, counting from 0 at the top. Ink only row 2. a ? b : c means "if a, then b, else c": a dash on row 2, a space everywhere else.',
    hint: "return y == 2 ? '-' : ' '",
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
 *   daily-2027-01-04-2   (tier 1..4: easy, medium, hard, mega)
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
  m = /^daily-(\d{4}-\d{2}-\d{2})-([1234])$/.exec(id || '');
  if (m && m[1] >= LAUNCH) {
    const s = standardFor(m[1], +m[2] - 1);
    return {
      id, kind: 'daily', tier: s.tier, tierName: TIER_NAME[s.tier], title: s.title, hint: '', w: s.w, h: s.h, date: m[1], festive: false,
      desc: s.desc || { easy: 'one rule · one character', medium: 'a picture in slope characters', hard: 'ascii art', mega: 'the bonus picture: animated, no budget, no mercy' }[s.tier],
      label: `${m[1]} · ${TIER_NAME[s.tier]}`, palette: s.palette,
      draw: (x, y, W, H, t) => s.draw(x, y, W, H, s.palette, s.v, t || 0), src: refSrc(s.draw, s.lib, s.palette, s.v), v: s.v, budget: budgetFor(s, s.tier),
      frames: s.frames || 0,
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
  return TIERS.map((_, t) => `daily-${dateStr}-${t + 1}`);
}
