// Chapter 1: boot. First steps: return a character, use x and y, conditions, borders, diagonals and text().
export default {
  n: 1,
  name: 'boot',
  about: 'return a char, x and y, conditions and text',
  levels: [
    {
      title: 'Solid Block',
      w: 16, h: 5,
      brief: 'Fill every cell with #. Your draw(x, y) function is called once for every cell, and the character it returns goes in that cell. Change the space to a #.',
      hint: "Edit the text between the quotes: return '#'.",
      budget: null,
      solution: `function draw(x, y) {
  return '#'
}`,
    },
    {
      title: 'Horizon',
      w: 24, h: 7,
      brief: 'Draw a line of = across row 3 and leave the rest empty. y is the row number, counting from 0 at the top, so the line is the fourth row.',
      hint: "Use a condition: if (y == 3) return '='. Otherwise return ' '.",
      budget: null,
      solution: `function draw(x, y) {
  if (y == 3) return '='
  return ' '
}`,
    },
    {
      title: 'Half and Half',
      w: 24, h: 6,
      brief: 'Paint the left half with # and the right half with dots. x is the column, counting from 0 on the left. Columns 0 to 11 get #, columns 12 to 23 get a dot.',
      hint: 'Compare x with 12 using <.',
      budget: null,
      solution: `function draw(x, y) {
  if (x < 12) return '#'
  return '.'
}`,
    },
    {
      title: 'Crosshair',
      w: 25, h: 9,
      brief: 'Draw a + in every cell of column 12 and every cell of row 4. Everything else stays empty.',
      hint: 'The || operator means "or": a cell is inked if x is 12 or y is 4.',
      budget: 80,
      solution: `function draw(x, y) {
  if (x == 12 || y == 4) return '+'
  return ' '
}`,
    },
    {
      title: 'Solid Rectangle',
      w: 30, h: 10,
      brief: 'Draw a filled rectangle of @. It covers columns 5 to 24 and rows 2 to 7. Everything else stays empty.',
      hint: 'The && operator means "and". A cell is inside when x is in range and y is in range.',
      budget: 100,
      solution: `function draw(x, y) {
  if (x >= 5 && x <= 24 && y >= 2 && y <= 7) return '@'
  return ' '
}`,
    },
    {
      title: 'Picture Frame',
      w: 30, h: 9,
      brief: 'Draw a # border around the whole grid: the first and last row, and the first and last column. W and H hold the grid width and height, so the last column is W - 1.',
      hint: 'Four checks joined with ||.',
      budget: 110,
      solution: `function draw(x, y) {
  if (x == 0 || y == 0 || x == W - 1 || y == H - 1) return '#'
  return ' '
}`,
    },
    {
      title: 'Big X',
      w: 15, h: 15,
      brief: "Draw both diagonals of the 15 x 15 grid. Put a backslash where x equals y and a / where x + y is 14. Where they cross, in the very middle, put an X.",
      hint: "Check the middle cell first. In a string, a backslash is written '\\\\'.",
      budget: 140,
      solution: `function draw(x, y) {
  if (x == 7 && y == 7) return 'X'
  if (x == y) return '\\\\'
  if (x + y == 14) return '/'
  return ' '
}`,
    },
    {
      title: 'Pyramid',
      w: 21, h: 10,
      brief: 'Draw a filled pyramid of # with its tip at column 10 on row 0. Each row is one cell wider on both sides than the row above, so a cell is filled when its distance from column 10 is at most y.',
      hint: 'abs(x - 10) is the distance from column 10.',
      budget: 90,
      solution: `function draw(x, y) {
  if (abs(x - 10) <= y) return '#'
  return ' '
}`,
    },
    {
      title: 'Hello',
      w: 24, h: 5,
      brief: "Write HELLO, WORLD on row 1 starting at column 6, and I CAN CODE on row 3 starting at column 7. text(x, y, 'str') writes a string from (x, y). Top-level code runs first and draw runs after it, so delete draw or it will paint over your text.",
      hint: 'Two calls to text() and no draw function.',
      budget: 80,
      solution: `text(6, 1, 'HELLO, WORLD')
text(7, 3, 'I CAN CODE')`,
    },
    {
      title: 'Boot Screen',
      w: 31, h: 11,
      brief: "Frame the grid: + in the four corners, - along the top and bottom rows, | down the left and right columns. Inside, draw a diamond outline of * where abs(x - 15) + 2 * abs(y - 5) is exactly 8. Centre the word CODEL in the middle row (columns 13 to 17).",
      hint: 'If draw returns nothing (undefined) the cell keeps what text() wrote there. Check corners before edges.',
      budget: 300,
      solution: `text(13, 5, 'CODEL')
function draw(x, y) {
  let side = x == 0 || x == W - 1, edge = y == 0 || y == H - 1
  if (side && edge) return '+'
  if (edge) return '-'
  if (side) return '|'
  if (abs(x - 15) + 2 * abs(y - 5) == 8) return '*'
}`,
    },
  ],
};
