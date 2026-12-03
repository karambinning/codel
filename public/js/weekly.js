// Weekly studio challenge: one theme per ISO week (Monday to Sunday). Shared by the site and the API.

export const THEMES = [
  ['snowfall', 'something falling from the sky'],
  ['tiny planet', 'a world that fits in the canvas'],
  ['night city', 'lights, towers, a moon'],
  ['ocean', 'waves, boats, something below'],
  ['clockwork', 'gears, ticks, time'],
  ['bugs', 'crawling, buzzing, glitching'],
  ['fire', 'flames, sparks, warmth'],
  ['robots', 'beep boop, in ascii'],
  ['space race', 'rockets, stars, orbits'],
  ['one button game', 'a game you play with a single key'],
  ['loading...', 'the best loading screen ever'],
  ['pets', 'a creature that lives in the canvas'],
];
// December weeks are always festive.
const XMAS = [['winter lights', 'make it twinkle'], ['gift wrap', 'patterns, bows, surprises'], ['the big night', 'sleighs, chimneys, stars'], ['new year', 'fireworks and countdowns']];

/** ISO week key for a yyyy-mm-dd date, e.g. "2026-W49". */
export function weekKey(ymd) {
  const d = new Date(`${ymd}T00:00:00Z`), day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day + 3); // Thursday of this week decides the year
  const y = d.getUTCFullYear(), jan4 = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
/** The week before a week key. */
export function prevWeek(key) {
  const [y, w] = key.split('-W').map(Number);
  if (w > 1) return `${y}-W${String(w - 1).padStart(2, '0')}`;
  return weekKey(`${y - 1}-12-28`); // always in the last ISO week of the year
}
/** Monday of a week key as yyyy-mm-dd (for display). */
export function weekStart(key) {
  const [y, w] = key.split('-W').map(Number), jan4 = new Date(Date.UTC(y, 0, 4));
  jan4.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (w - 1) * 7);
  return jan4.toISOString().slice(0, 10);
}
export function themeFor(key) {
  const [y, w] = key.split('-W').map(Number), thu = new Date(`${weekStart(key)}T00:00:00Z`);
  thu.setUTCDate(thu.getUTCDate() + 3);
  if (thu.getUTCMonth() === 11) { const d = thu.getUTCDate(); return XMAS[d < 10 ? 0 : d < 17 ? 1 : d < 28 ? 2 : 3]; }
  return THEMES[(y * 53 + w) % THEMES.length];
}
