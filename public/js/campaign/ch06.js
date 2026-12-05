// Chapter 6: text. Strings in, layout out: centring, reversing, ciphers, wrapping, justifying and word puzzles.
export default {
  n: 6,
  name: 'text',
  about: 'centre, wrap, justify, cipher and search text',
  levels: [
    {
      title: 'Banner Words',
      w: 32, h: 9,
      brief: 'L holds one word per row. Centre each word on its row: it starts at x = floor((W - length) / 2). Leave one empty cell on each side of the word and fill the rest of the row with =.',
      hint: 'Work out where the word starts. Cells before start - 1 or after the end + 1 are =.',
      budget: 230,
      given: `const L = ['small', 'words', 'in', 'the', 'middle', 'of', 'a', 'wide', 'world'];`,
      solution: `const L = ['small', 'words', 'in', 'the', 'middle', 'of', 'a', 'wide', 'world'];
function draw(x, y) {
  const s = L[y], a = floor((W - s.length) / 2);
  if (x < a - 1 || x > a + s.length) return '=';
  return s[x - a];
}`,
    },
    {
      title: 'Backwards',
      w: 40, h: 19,
      brief: 'S holds 4 sentences. For each one print 4 rows from the left edge, then skip a row: the sentence, the sentence with its word order reversed, the sentence with the letters of each word reversed, and the whole sentence reversed.',
      hint: 'A reverse(string) helper does most of the work: split into words, reverse arrays, join again.',
      budget: 400,
      given: `const S = ['every word in this line has a mirror', 'time flies like an arrow said the clock', 'step on no pets is the same both ways', 'never odd or even reads back the same'];`,
      solution: `const S = ['every word in this line has a mirror', 'time flies like an arrow said the clock', 'step on no pets is the same both ways', 'never odd or even reads back the same'];
const r = (t) => [...t].reverse().join('');
for (const s of S) {
  const w = s.split(' ');
  print(s);
  print([...w].reverse().join(' '));
  print(w.map(r).join(' '));
  print(r(s));
  print('');
}`,
    },
    {
      title: 'Caesar Table',
      w: 52, h: 13,
      brief: 'C is a message where every letter was shifted forward by the same secret amount. Row k (k = 0 to 25) shows C with every letter shifted back by k (A back 1 is Z), spaces kept. Rows 0-12 go down the left side at x = 0, rows 13-25 down the right side at x = 28, at y = k % 13. Each row is k right-aligned in 2 chars, a space, then the text. Put " <" after the one row with the most letter E.',
      hint: 'Shifting back by k: code = (c - 65 - k + 26) % 26 + 65. Count E with split.',
      budget: 380,
      given: `const C = 'XPPE XP SPCP LE DPGPY';`,
      solution: `const C = 'XPPE XP SPCP LE DPGPY';
let best = 0, row;
for (let k = 0; k < 26; k++) {
  const p = C.replace(/[A-Z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 39 - k) % 26 + 65));
  const x = k < 13 ? 0 : 28, y = k % 13, e = p.split('E').length;
  text(x, y, String(k).padStart(2) + ' ' + p);
  if (e > best) { best = e; row = [x + 3 + p.length, y]; }
}
text(row[0], row[1], ' <');`,
    },
    {
      title: 'Wrap Ladder',
      w: 52, h: 21,
      brief: 'Word wrap T at three widths, side by side from the top: width 12 at x = 0, width 16 at x = 14, width 20 at x = 32. Wrap greedily: a word goes on the current line if the line (with one space between words) stays within the width, otherwise it starts a new line. Words are never split.',
      hint: 'Write wrap(width) that returns an array of lines, then call it three times.',
      budget: 520,
      given: `const T = 'Word wrap is greedy: each word goes on the current line if it still fits, and a new line starts when it does not. A wide box needs fewer breaks than a narrow one, so the same text gets shorter as the box grows. No word is ever cut in half.';`,
      solution: `const T = 'Word wrap is greedy: each word goes on the current line if it still fits, and a new line starts when it does not. A wide box needs fewer breaks than a narrow one, so the same text gets shorter as the box grows. No word is ever cut in half.';
function wrap(n) {
  const L = [''];
  for (const w of T.split(' ')) {
    const l = L[L.length - 1];
    if (l && l.length + 1 + w.length > n) L.push(w);
    else L[L.length - 1] = l ? l + ' ' + w : w;
  }
  return L;
}
[[12, 0], [16, 14], [20, 32]].forEach(([n, x]) => wrap(n).forEach((l, y) => text(x, y, l)));`,
    },
    {
      title: 'Justify',
      w: 56, h: 20,
      brief: 'Wrap T greedily (as in Wrap Ladder) and fully justify it at three widths, side by side from the top: 13 at x = 0, 17 at x = 15, 22 at x = 34. On every line but the last, the spare cells (width minus letters) are shared between the gaps: each gap gets the same number, and if they do not split evenly the leftmost gaps get one more each. The last line has gaps of 1. Draw every gap cell as a dot.',
      hint: 'For a line of n words with s spare cells, gap i is floor(s / (n - 1)) plus 1 if i < s % (n - 1).',
      budget: 720,
      given: `const T = 'To justify a column, first wrap the words. Then share the spare cells on each line out between its gaps, so both edges are straight. If they do not split evenly, the gaps on the left get one extra. The last line keeps single gaps.';`,
      solution: `const T = 'To justify a column, first wrap the words. Then share the spare cells on each line out between its gaps, so both edges are straight. If they do not split evenly, the gaps on the left get one extra. The last line keeps single gaps.';
function wrap(n) {
  const L = [[]];
  for (const w of T.split(' ')) {
    const l = L[L.length - 1];
    if (l.length && l.join(' ').length + 1 + w.length > n) L.push([w]);
    else l.push(w);
  }
  return L;
}
[[13, 0], [17, 15], [22, 34]].forEach(([n, X]) => {
  const L = wrap(n);
  L.forEach((l, y) => {
    const g = l.length - 1, s = n - l.join('').length;
    let x = X;
    l.forEach((w, i) => {
      text(x, y, w);
      x += w.length;
      if (i < g) { const k = y == L.length - 1 ? 1 : floor(s / g) + (i < s % g); text(x, y, '.'.repeat(k)); x += k; }
    });
  });
});`,
    },
    {
      title: 'Letter Count',
      w: 52, h: 22,
      brief: 'Count each letter a-z in T (ignore spaces) and draw a histogram on graph paper. Letter i owns columns 2i and 2i+1. The bottom row has the letter at x = 2i. The row above it is all -. Above that, letter i has a bar of # 2 wide, as tall as its count, and its count is written on the row just above the bar, starting at x = 2i. Every other cell is a dot.',
      hint: 'charCodeAt(0) - 97 turns a letter into its index. Count first, then let draw() decide each cell, with the dot as the last case.',
      budget: 560,
      given: `const T = 'a histogram shows how often each value turns up in a set of data so here we count every letter in these two lines and draw a bar of hashes for each one';`,
      solution: `const T = 'a histogram shows how often each value turns up in a set of data so here we count every letter in these two lines and draw a bar of hashes for each one';
const C = Array(26).fill(0);
for (const c of T) if (c != ' ') C[c.charCodeAt(0) - 97]++;
function draw(x, y) {
  const i = floor(x / 2), t = H - 2 - C[i];
  if (y == H - 1) return x % 2 ? ' ' : String.fromCharCode(97 + i);
  if (y == H - 2) return '-';
  if (y >= t) return '#';
  if (y == t - 1 && String(C[i])[x % 2]) return String(C[i])[x % 2];
  return '.';
}`,
    },
    {
      title: 'Sorted Rotations',
      w: 22, h: 20,
      brief: 'Write out all 20 rotations of S (move the first char to the end, again and again), sort them in plain string order (character codes, so $ before . before letters) and print them one per row. Put " <" after the row that is S itself.',
      hint: 'S.slice(i) + S.slice(0, i) is rotation i. The default sort() compares strings by char code.',
      budget: 170,
      given: `const S = 'PAPAYA.BANANA.MANGO$';`,
      solution: `const S = 'PAPAYA.BANANA.MANGO$';
[...S].map((c, i) => S.slice(i) + S.slice(0, i)).sort()
  .forEach((r) => print(r + (r == S ? ' <' : '')));`,
    },
    {
      title: 'Word Search',
      w: 32, h: 16,
      brief: 'P lists words as "WORD x y d": the word starts at (x, y) and runs in direction d, a number on a phone keypad seen from the middle 5: 6 right, 4 left, 2 down, 8 up, 3 down-right, 9 up-right, 1 down-left, 7 up-left. Crossing words share letters. Fill every other cell with the lowercase letter number ((7x*x + 11y*y + 5x*y + 3x + y) % 97) % 26 of the alphabet (0 is a).',
      hint: 'For keypad digit d: dx = (d - 1) % 3 - 1 and dy = 1 - floor((d - 1) / 3). Place the words first, then fill only the empty cells.',
      budget: 480,
      given: `const P = 'RECURSION 1 0 6,ARRAY 0 2 2,PIXEL 3 3 3,MODULO 12 2 2,VECTOR 27 0 2,BINARY 20 13 9,PRIME 26 13 4,SPIRAL 14 10 6,CANVAS 9 13 8,SORT 16 3 3,QUEUE 23 2 2,STACK 1 12 6,LOOP 6 9 7,GRID 15 7 6,HASH 25 7 1';`,
      solution: `const P = 'RECURSION 1 0 6,ARRAY 0 2 2,PIXEL 3 3 3,MODULO 12 2 2,VECTOR 27 0 2,BINARY 20 13 9,PRIME 26 13 4,SPIRAL 14 10 6,CANVAS 9 13 8,SORT 16 3 3,QUEUE 23 2 2,STACK 1 12 6,LOOP 6 9 7,GRID 15 7 6,HASH 25 7 1';
for (const s of P.split(',')) {
  const [w, x, y, d] = s.split(' ');
  for (let i = 0; i < w.length; i++) put(+x + i * ((d - 1) % 3 - 1), +y + i * (1 - floor((d - 1) / 3)), w[i]);
}
function draw(x, y) {
  if (get(x, y) == ' ') return String.fromCharCode(97 + (7 * x * x + 11 * y * y + 5 * x * y + 3 * x + y) % 97 % 26);
}`,
    },
    {
      title: 'Spiral Text',
      w: 36, h: 14,
      brief: 'Write S over and over along a clockwise spiral that fills the whole grid: start at the top-left corner going right, and turn right whenever the next cell is off the grid or already written.',
      hint: 'Keep a position and a direction. get() tells you if a cell is already written. One turn right: [dx, dy] becomes [-dy, dx].',
      budget: 250,
      given: `const S = 'AROUND.WE.GO.';`,
      solution: `const S = 'AROUND.WE.GO.';
let x = 0, y = 0, dx = 1, dy = 0;
for (let i = 0; i < W * H; i++) {
  put(x, y, S[i % S.length]);
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= W || ny >= H || get(nx, ny) != ' ') [dx, dy] = [-dy, dx];
  x += dx; y += dy;
}`,
    },
    {
      title: 'The Page',
      w: 56, h: 22,
      brief: 'Set T as a page. The border: + corners, - top and bottom, | sides. Every cell inside is a dot (paper). Wrap T greedily to width 40 and fully justify it (as in Justify, last line with single gaps), starting at x = 8, with the block centred vertically: first line at y = floor((H - lines) / 2). Centre "[ TITLE ]" in the top border (x = floor((W - length) / 2)) and put "[ N words ]" in the bottom border so it ends at x = W - 3, where N is the number of words in T.',
      hint: 'Fill with dots, draw the border, then only place the words: the gaps are paper already.',
      budget: 1050,
      given: `const TITLE = 'THE PAGE', T = 'Every page in this book is set the same way. The words are wrapped to the width of the column and then the spare spaces are spread over the gaps so both edges line up. The block of text sits in the middle of the page, with dots for paper all around it.';`,
      solution: `const TITLE = 'THE PAGE', T = 'Every page in this book is set the same way. The words are wrapped to the width of the column and then the spare spaces are spread over the gaps so both edges line up. The block of text sits in the middle of the page, with dots for paper all around it.';
const M = 40, w = T.split(' '), L = [[]];
for (const s of w) {
  const l = L[L.length - 1];
  if (l.length && l.join(' ').length + 1 + s.length > M) L.push([s]);
  else l.push(s);
}
fill('.');
for (let x = 0; x < W; x++) { put(x, 0, '-'); put(x, H - 1, '-'); }
for (let y = 0; y < H; y++) { put(0, y, '|'); put(W - 1, y, '|'); }
for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) put(x, y, '+');
const t = '[ ' + TITLE + ' ]', f = '[ ' + w.length + ' words ]';
text(floor((W - t.length) / 2), 0, t);
text(W - 2 - f.length, H - 1, f);
const y0 = floor((H - L.length) / 2);
L.forEach((l, j) => {
  const g = l.length - 1, s = M - l.join('').length;
  let x = 8;
  l.forEach((v, i) => {
    text(x, y0 + j, v);
    x += v.length + (j == L.length - 1 ? 1 : floor(s / g) + (i < s % g));
  });
});`,
    },
  ],
};
