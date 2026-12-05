// Chapter 2: modulo. The % operator makes things repeat: stripes, tiles, bricks, rulers and times tables.
export default {
  n: 2,
  name: 'modulo',
  about: 'the % operator and patterns that repeat',
  levels: [
    {
      title: 'Stripes',
      w: 40, h: 10,
      brief: 'Draw a | in every column whose number is a multiple of 4 (columns 0, 4, 8, ...). Leave the rest empty. a % b is the remainder after dividing a by b, so x % 4 is 0 on those columns.',
      hint: 'x % 4 == 0',
      budget: 60,
      solution: `function draw(x, y) {
  return x % 4 == 0 ? '|' : ' '
}`,
    },
    {
      title: 'Checkers',
      w: 32, h: 12,
      brief: 'A checkerboard of single cells: # where x + y is even, a dot where it is odd. The top-left cell is #.',
      hint: 'Even numbers have remainder 0 when divided by 2.',
      budget: 70,
      solution: `function draw(x, y) {
  return (x + y) % 2 ? '.' : '#'
}`,
    },
    {
      title: 'Ribbon',
      w: 35, h: 10,
      brief: "Fill the grid with the word CODEL repeated. Row 0 reads CODELCODEL..., and each row below starts one letter further along, so row 1 reads ODELCODELC... The letters form diagonal bands.",
      hint: "You can index a string: 'CODEL'[2] is 'D'.",
      budget: 80,
      solution: `function draw(x, y) {
  return 'CODEL'[(x + y) % 5]
}`,
    },
    {
      title: 'Plaid',
      w: 37, h: 13,
      brief: 'Draw a grid of lines: | on every column that is a multiple of 6, - on every row that is a multiple of 3, and + where they cross. The cells between the lines stay empty.',
      hint: 'Check the crossings first.',
      budget: 130,
      solution: `function draw(x, y) {
  let a = x % 6 == 0, b = y % 3 == 0
  if (a && b) return '+'
  if (a) return '|'
  if (b) return '-'
  return ' '
}`,
    },
    {
      title: 'Brick Wall',
      w: 48, h: 12,
      brief: 'Even rows are mortar: all -. Odd rows hold bricks 8 cells long, with a | joint between them. On rows 1, 5, 9 the joints are on columns 0, 8, 16, ... On rows 3, 7, 11 the bricks are shifted half a brick, so the joints are on columns 4, 12, 20, ...',
      hint: 'y % 4 tells you which kind of brick row you are on. Shift x before taking % 8.',
      budget: 120,
      solution: `function draw(x, y) {
  if (y % 2 == 0) return '-'
  let s = y % 4 == 3 ? 4 : 0
  return (x + s) % 8 == 0 ? '|' : ' '
}`,
    },
    {
      title: 'Big Checkers',
      w: 40, h: 12,
      brief: 'A checkerboard of big squares. Each square is 4 cells wide and 2 cells tall (cells are about twice as tall as wide). Squares are # or empty, and the top-left square is #.',
      hint: 'floor(x / 4) tells you which column of squares a cell is in.',
      budget: 90,
      solution: `function draw(x, y) {
  return (floor(x / 4) + floor(y / 2)) % 2 ? ' ' : '#'
}`,
    },
    {
      title: 'Ruler',
      w: 56, h: 3,
      brief: 'A ruler from 0 to 55. Row 0 has the ticks: | on multiples of 10, : on other multiples of 5, and a dot everywhere else. Row 1 shows the tens digit of x, and row 2 shows the ones digit of x.',
      hint: 'The ones digit is x % 10. The tens digit is floor(x / 10).',
      budget: 140,
      solution: `function draw(x, y) {
  if (y == 0) return x % 10 == 0 ? '|' : x % 5 == 0 ? ':' : '.'
  if (y == 1) return floor(x / 10)
  return x % 10
}`,
    },
    {
      title: 'Waves',
      w: 49, h: 8,
      brief: 'A sea of ~ with a wavy surface. The surface is a * on row t, where t = abs(x % 8 - 4), so it zigzags between rows 0 and 4 every 8 columns. Every cell below the surface is ~ and the sky above it is empty.',
      hint: 'Work out t first, then compare y with t.',
      budget: 100,
      solution: `function draw(x, y) {
  let t = abs(x % 8 - 4)
  if (y == t) return '*'
  return y > t ? '~' : ' '
}`,
    },
    {
      title: 'Times Table Mod 7',
      w: 41, h: 14,
      brief: 'A times table where only the remainder matters. Numbers sit on even columns: column x shows number c = x / 2, so c runs 0 to 20, and odd columns are empty. Row r (0 to 13) and number c show (r * c) % 7 as a digit, but a 0 is shown as a dot.',
      hint: 'Return early on odd columns. Look for the symmetry: the pattern repeats every 7.',
      budget: 110,
      solution: `function draw(x, y) {
  if (x % 2) return ' '
  let v = (x / 2 * y) % 7
  return v ? v : '.'
}`,
    },
    {
      title: 'Mosaic',
      w: 49, h: 17,
      brief: "A tiled floor. Tiles are 8 wide and 4 tall, in rows of tiles r = floor(y / 4). Odd tile rows are shifted: there, use s = x + 4 instead of s = x (even rows use s = x). With u = s % 8 and v = y % 4, grout is drawn where v is 0 (+ if u is also 0, else -) and | where u is 0. Tiles alternate like a checkerboard by (r + floor(s / 8)) % 2. Even tiles hold a small star: o where abs(u - 4) + 2 * abs(v - 2) <= 2. Odd tiles hold diagonal hatching: / where (x + y) % 3 is 0.",
      hint: 'Compute r, v, s, u and the tile column first. Then the grout, then pick the motif.',
      budget: 320,
      solution: `function draw(x, y) {
  let r = floor(y / 4), v = y % 4
  let s = x + (r % 2) * 4, u = s % 8, c = floor(s / 8)
  if (v == 0) return u == 0 ? '+' : '-'
  if (u == 0) return '|'
  if ((r + c) % 2) return (x + y) % 3 ? ' ' : '/'
  return abs(u - 4) + 2 * abs(v - 2) <= 2 ? 'o' : ' '
}`,
    },
  ],
};
