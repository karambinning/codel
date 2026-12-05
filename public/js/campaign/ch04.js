// Chapter 4: numbers. Digits, padding, primes, bases and a tiny pixel font.
export default {
  n: 4,
  name: 'numbers',
  about: 'digits, primes, bases and number fonts',
  levels: [
    {
      title: 'Powers Table',
      w: 23, h: 20,
      brief: 'Row n - 1 shows n, n squared, n cubed and 2 to the power n for n = 1..20. Each number is right-aligned in its column: widths 3, 5, 6 and 9.',
      hint: 'padStart(width) lines numbers up on the right.',
      budget: 150,
      solution: `for (let n = 1; n <= 20; n++) {
  print([[n, 3], [n * n, 5], [n ** 3, 6], [2 ** n, 9]].map(([v, w]) => String(v).padStart(w)).join(''))
}`,
    },
    {
      title: 'FizzBuzz Grid',
      w: 54, h: 15,
      brief: 'The numbers 1 to 90, six per row, each right-aligned in a cell 9 wide. Multiples of 3 show Fizz, multiples of 5 show Buzz, and multiples of both show FizzBuzz.',
      hint: 'Check 15 before 3 and 5. Cell k sits at x = (k % 6) * 9.',
      budget: 170,
      solution: `for (let n = 1; n <= 90; n++) {
  const s = n % 15 == 0 ? 'FizzBuzz' : n % 3 == 0 ? 'Fizz' : n % 5 == 0 ? 'Buzz' : String(n)
  text((n - 1) % 6 * 9, floor((n - 1) / 6), s.padStart(9))
}`,
    },
    {
      title: 'Prime Columns',
      w: 30, h: 20,
      brief: 'Write the numbers 1 to 600 row by row, 30 per row: cell (x, y) holds n = 30y + x + 1. Primes are #, every other number is a dot. (1 is not prime.)',
      hint: 'Trial division up to sqrt(n) is fast enough. Why do the primes line up in columns?',
      budget: 200,
      solution: `function prime(n) {
  if (n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d == 0) return false
  return true
}
function draw(x, y) { return prime(30 * y + x + 1) ? '#' : '.' }`,
    },
    {
      title: 'Binary Cubes',
      w: 20, h: 22,
      brief: 'Row y shows c = y cubed (y = 0..21) right-aligned in 5 columns, a space, then c in binary as exactly 14 bits: # for 1, a dot for 0.',
      hint: 'toString(2) and padStart, then swap the characters.',
      budget: 190,
      solution: `for (let y = 0; y < 22; y++) {
  const c = y ** 3
  print(String(c).padStart(5) + ' ' + c.toString(2).padStart(14, '0').replace(/0/g, '.').replace(/1/g, '#'))
}`,
    },
    {
      title: 'Gray Code',
      w: 32, h: 16,
      brief: 'For n = 0..31: the Gray code of n is n XOR (n >> 1). Each line is n right-aligned in 2, a space, n as 5 binary digits (0 and 1), a space, then its Gray code as 5 bits with # for 1 and a dot for 0. Lines 0..15 go down the left at x = 0, lines 16..31 down the right at x = 18.',
      hint: 'Only one bit of the Gray code changes from one line to the next. ^ and >> are the operators.',
      budget: 250,
      solution: `const bits = (v) => v.toString(2).padStart(5, '0')
for (let n = 0; n < 32; n++) {
  const g = bits(n ^ (n >> 1)).replace(/0/g, '.').replace(/1/g, '#')
  text(n < 16 ? 0 : 18, n % 16, String(n).padStart(2) + ' ' + bits(n) + ' ' + g)
}`,
    },
    {
      title: 'Collatz Skyline',
      w: 56, h: 20,
      brief: 'Collatz: from n, halve it if even, else make it 3n + 1, until you reach 1. Count the steps (n = 1 takes 0). Column x is a bar for n = x + 1, made of # cells standing on the bottom row, ceil(steps / 6) tall.',
      hint: 'A while loop counts the steps. A cell is lit when H - y <= its bar height.',
      budget: 170,
      solution: `function steps(n) {
  let s = 0
  while (n > 1) { n = n % 2 ? 3 * n + 1 : n / 2; s++ }
  return s
}
function draw(x, y) { if (H - y <= ceil(steps(x + 1) / 6)) return '#' }`,
    },
    {
      title: 'Roman Numerals',
      w: 55, h: 20,
      brief: 'The numbers 1 to 100 in Roman numerals (I V X L C, with the subtractive forms IV IX XL XC). Five columns of 20, filled top to bottom: n sits at x = 11 * floor((n - 1) / 20), y = (n - 1) % 20, left-aligned.',
      hint: 'Greedy: keep taking the biggest value (including 90, 40, 9, 4) that still fits.',
      budget: 300,
      solution: `const V = [100, 90, 50, 40, 10, 9, 5, 4, 1], S = ['C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I']
function roman(n) {
  let s = ''
  V.forEach((v, i) => { while (n >= v) { s += S[i]; n -= v } })
  return s
}
for (let n = 1; n <= 100; n++) text(11 * floor((n - 1) / 20), (n - 1) % 20, roman(n))`,
    },
    {
      title: 'Pixel Font',
      w: 38, h: 21,
      brief: 'F holds a 3x5 font for the digits 0-9: 15 bits per digit, read from the top bit down, three bits per row, left to right. Draw the digits of N five per row (two rows), each pixel 2x2 cells of #, digits 8 cells apart. The top row starts at y = 0, the second row at y = 11.',
      hint: 'Bit (14 - (3 * row + col)) of F[d] is the pixel at row, col. Use >> and & 1.',
      budget: 320,
      given: `const F = [31599, 11415, 29671, 29391, 23497, 31183, 31215, 29330, 31727, 31695];
const N = '3141592653';`,
      solution: `const F = [31599, 11415, 29671, 29391, 23497, 31183, 31215, 29330, 31727, 31695];
const N = '3141592653';
function draw(x, y) {
  const k = floor(x / 8) + 5 * floor(y / 11), px = floor(x % 8 / 2), py = floor(y % 11 / 2)
  if (px > 2 || py > 4) return
  if (F[N[k]] >> (14 - 3 * py - px) & 1) return '#'
}`,
    },
    {
      title: 'Long Division',
      w: 55, h: 20,
      brief: 'For n = 2..21, row n - 2 shows "1/" then n right-aligned in 2, then " = 0." and the first 46 decimal digits of 1/n. Floating point runs out of digits long before that.',
      hint: 'Do it like on paper: keep a remainder r, multiply it by 10, the digit is floor(r / n), the new remainder is r % n.',
      budget: 190,
      solution: `for (let n = 2; n <= 21; n++) {
  let s = '1/' + String(n).padStart(2) + ' = 0.', r = 1
  for (let i = 0; i < 46; i++) { r *= 10; s += floor(r / n); r %= n }
  print(s)
}`,
    },
    {
      title: 'Number Portrait',
      w: 56, h: 18,
      brief: 'Fill the grid with dots. Draw N in the pixel font F (same as Pixel Font: 2x2 cells per pixel, digits 8 apart) at x = 13, y = 1 in #. Centre two lines of text: on row 13, N in binary; on row 16, its prime factors as "3960 = 2^3 x 3^2 x 5 x 11" (smallest first, ^k only when k > 1). Centred text starts at x = floor((W - length) / 2).',
      hint: 'Factor by trial division, counting how often each divisor goes in. Text spaces erase the dots.',
      budget: 600,
      given: `const F = [31599, 11415, 29671, 29391, 23497, 31183, 31215, 29330, 31727, 31695];
const N = 3960;`,
      solution: `const F = [31599, 11415, 29671, 29391, 23497, 31183, 31215, 29330, 31727, 31695];
const N = 3960;
fill('.')
const D = String(N)
for (let k = 0; k < D.length; k++)
  for (let p = 0; p < 15; p++)
    if (F[D[k]] >> (14 - p) & 1)
      for (let i = 0; i < 4; i++) put(13 + k * 8 + p % 3 * 2 + i % 2, 1 + floor(p / 3) * 2 + (i >> 1), '#')
const f = []
let m = N
for (let d = 2; m > 1; d++) {
  let e = 0
  while (m % d == 0) { m /= d; e++ }
  if (e) f.push(e > 1 ? d + '^' + e : d)
}
const mid = (y, s) => text(floor((W - s.length) / 2), y, s)
mid(13, N.toString(2))
mid(16, N + ' = ' + f.join(' x '))`,
    },
  ],
};
