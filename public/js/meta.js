// Rewards: bits (the coin), badges, the item catalogue and the daily shop.
// Everything is worked out from the player's saved progress, so nothing can be counted twice:
// balance = bits earned from play and badges - prices of what they own.

import { CAMPAIGN, LESSONS, campaignId, lessonId, ADVENT } from './puzzles.js?v=20261207zj';

export const BIT = '¤';
export const WELCOME = 100;

/* ---------- the catalogue ---------- */
// type: avatar | acolor | ncolor | frame | title | theme | song | zen.  price 0 = everyone has it.
// unlock: earned by a badge instead of bought.  rarity comes from price.
// Progress never needs the shop: everything under FREE_BELOW is simply yours (the starter kit).
// The shop only sells rare things, plus exclusive drops that are on sale for one day and never come back.
export const FREE_BELOW = 100;
export const RARITY = [[0, 'free'], [FREE_BELOW, 'rare'], [200, 'epic'], [400, 'legendary']];
export const isStarter = (it) => !!it && !it.unlock && !it.drop && (it.price || 0) < FREE_BELOW;
export const rarityOf = (it) => (it.drop ? 'exclusive' : RARITY.filter(([p]) => (it.price || 0) >= p).pop()[1]);

const AVATARS = [
  ['smile', '(^_^)', 0], ['robot', '[o_o]', 40], ['fish', '<°)))><', 50], ['bird', '<(°v°)>', 60], ['bear', 'ʕ•ᴥ•ʔ', 80],
  ['cat', '=^.^=', 80], ['shades', '(⌐■_■)', 100], ['shrug', '¯\\_(ツ)_/¯', 120], ['wink', '(^_~)', 40], ['surprised', '(O_O)', 40],
  ['sleepy', '(-_-)zz', 50], ['happy', '\\(^o^)/', 60], ['owl', '{O,O}', 70], ['bunny', '(\\_/)', 70], ['crab', '(\\/)!_!(\\/)', 90],
  ['ghost', '.-"-.\'', 0], ['skull', '(x_x)', 110], ['alien', '<(°_°)>', 120], ['ninja', '[-_-]>', 140], ['wizard', '/\\(o.o)', 150],
  ['king', '♔(•‿•)', 220], ['dragon', '<^>~~(@@)', 260], ['flex', 'ᕦ(ò_óˇ)ᕤ', 240], ['table', '(╯°□°)╯︵┻━┻', 300], ['lenny', '( ͡° ͜ʖ ͡°)', 320],
  ['cyber', '[■_■]⚡', 420], ['phoenix', '>=(◉)=<', 450], ['void', '(◕‿◕)∞', 500], ['tree', '*/^\\*', 0, 'doors5'], ['beta', 'β(•_•)β', 0, 'beta'],
  ['champ', '★(◠‿◠)★', 0, 'level50'], ['legend', '♛(⌐■_■)♛', 0, 'level100'],
].map(([name, glyph, price, unlock]) => ({ id: `av-${name}`, type: 'avatar', name, glyph, price, ...(unlock ? { unlock } : {}) }));
AVATARS.find((a) => a.name === 'ghost').glyph = '\\(°o°)/'; AVATARS.find((a) => a.name === 'ghost').price = 60;

// colours for your avatar and your name. css = a special animated look.
const PAINTS = [
  ['white', '#e8eef2', 0], ['cyan', '#00d4ff', 30], ['amber', '#ffb000', 30], ['green', '#33ff66', 30], ['pink', '#ff4fd8', 40],
  ['red', '#ff4a5a', 40], ['violet', '#a98bff', 60], ['mint', '#4fffc8', 60], ['ember', '#ff6a3c', 80], ['ice', '#9fe8ff', 80],
  ['gold', '#ffd24a', 220, 'pgold'], ['rainbow', '#ff4fd8', 400, 'prainbow'], ['glitch', '#00d4ff', 450, 'pglitch'],
];
const ACOLORS = PAINTS.map(([name, hex, price, css]) => ({ id: `ac-${name}`, type: 'acolor', name, hex, price, ...(css ? { css } : {}) }));
const NCOLORS = PAINTS.map(([name, hex, price, css]) => ({ id: `nc-${name}`, type: 'ncolor', name, hex, price, ...(css ? { css } : {}) }));

// frames: the ascii box around your avatar
const FRAMES = [
  ['plain', '┌─┐│└─┘│', 0], ['ascii', '+-+|+-+|', 40], ['double', '╔═╗║╚═╝║', 90], ['heavy', '┏━┓┃┗━┛┃', 90], ['round', '╭─╮│╰─╯│', 110],
  ['dotted', '┌┄┐┆└┄┘┆', 120], ['blocks', '█▀█▌█▄█▐', 160], ['shade', '░░░░░░░░', 180], ['stars', '*·*·*·*·', 230], ['sparkle', '✦─✦│✦─✦│', 300],
  ['crown', '♛═♛║♛═♛║', 480], ['snow', '*~*:*~*:', 0, 'doors25'],
].map(([name, chars, price, unlock]) => ({ id: `fr-${name}`, type: 'frame', name, chars, price, ...(unlock ? { unlock } : {}) }));

const TITLES = [
  ['new coder', 0], ['pixel pusher', 50], ['elf on the shelf', 70], ['night owl', 80], ['ascii artist', 90], ['loop wizard', 100],
  ['the compiler', 150], ['bug squasher', 60], ['semicolon fan', 50], ['tab person', 40], ['space person', 40], ['off by one', 70],
  ['recursion enjoyer', 120], ['big o', 130], ['null pointer', 90], ['10x dev', 200], ['the algorithm', 250], ['modulo master', 110],
  ['grid lord', 160], ['zero day', 220], ['root', 300], ['the architect', 350], ['ascii royalty', 450], ['world builder', 500],
  ['season 1 beta tester', 0, 'beta'], ['chapter 5 survivor', 0, 'level50'], ['season 1 champion', 0, 'level100'],
].map(([name, price, unlock]) => ({ id: name === 'new coder' ? 'ti-new' : `ti-${name.replace(/[^a-z0-9]+/g, '-')}`, type: 'title', name, price, ...(unlock ? { unlock } : {}) }));
// keep the old ids working
for (const [old, name] of [['ti-pixel', 'pixel pusher'], ['ti-elf', 'elf on the shelf'], ['ti-owl', 'night owl'], ['ti-artist', 'ascii artist'], ['ti-loop', 'loop wizard'], ['ti-compiler', 'the compiler'], ['ti-beta', 'season 1 beta tester']]) TITLES.find((t) => t.name === name).id = old;

const THEMES = [
  ['ice', '#8fe3ff', 90], ['ember', '#ff6a3c', 90], ['mint', '#4fffc8', 90], ['royal', '#a98bff', 110], ['gold', '#ffd24a', 130],
  ['rose', '#ff7aa8', 90], ['lime', '#b6ff3c', 90], ['ocean', '#2f8cff', 110], ['blood', '#ff2a3a', 160], ['lavender', '#d0a8ff', 120],
  ['sunset', '#ff9a3c', 140], ['toxic', '#7dff00', 200], ['plasma', '#ff3cf0', 240], ['arctic', '#d8f6ff', 260],
].map(([name, hex, price]) => ({ id: `th-${name}`, type: 'theme', name, hex, price }));

const SONGS = [
  ['classic', 'classic', 0], ['christmas', 'xmas', 0], ['arcade', 'arcade', 0, 'beta'], ['lo-fi', 'lofi', 150], ['music box', 'musicbox', 200],
].map(([name, song, price, unlock]) => ({ id: `so-${song === 'xmas' ? 'xmas' : song}`, type: 'song', name, song, price, ...(unlock ? { unlock } : {}) }));

const ZEN = [
  ['aurora', 60, { mode: 'waves', c1: '#4fffc8', c2: '#a98bff', bg: '#020610', chars: '.-~=≈≡', mirror: 2 }],
  ['lava', 60, { mode: 'clouds', c1: '#ff6a3c', c2: '#ffd24a', bg: '#0c0302', chars: '.:░░▒▒▓▓██', contrast: 1.4 }],
  ['vaporwave', 80, { mode: 'grid', c1: '#ff4fd8', c2: '#4fd8ff', bg: '#0a0414', chars: '.·+*✦', scale: 1.4 }],
  ['ocean floor', 70, { mode: 'clouds', c1: '#2f8cff', c2: '#4fffc8', bg: '#010612', chars: '.·:oO0@', scale: 1.6 }],
  ['neon rain', 90, { mode: 'rain', c1: '#ff3cf0', c2: '#3cf0ff', bg: '#05020a', chars: '..::|||!!' }],
  ['galaxy', 140, { mode: 'vortex', c1: '#d0a8ff', c2: '#2f8cff', bg: '#000005', chars: '.·+*✦', mirror: 2 }],
  ['mandala', 180, { mode: 'rings', c1: '#ffd24a', c2: '#ff4a5a', bg: '#0a0302', chars: '.:-=+*#%@', mirror: 8 }],
  ['warp core', 240, { mode: 'tunnel', c1: '#7dff00', c2: '#00d4ff', bg: '#000300', chars: '.:-=+*#', contrast: 1.3 }],
  ['love', 120, { mode: 'code', expr: 'pow(u*u + v*v - .3, 3) - u*u*v*v*v*1.2 < 0 ? .7 + .3*sin(t*4) : .15*sin(d*20-t*2)+.15', c1: '#ff4a6a', c2: '#ff9ab0', bg: '#0a0205', chars: '.·:♡♥' }],
].map(([name, price, look]) => ({ id: `zn-${name.replace(/ /g, '-')}`, type: 'zen', name, price, look }));

// EXCLUSIVE DROPS: one a day through advent, then on special days. On sale for that one day only, never again.
// The date is printed on the item forever ("OG · 12 dec 2026"): owning one says you were here.
const DROP_LIST = [
  ['2026-12-07', 'avatar', 'snowflake', 300, { glyph: '❄(•‿•)❄' }],
  ['2026-12-08', 'frame', 'candy stripe', 280, { chars: '╭~╮¦╰~╯¦' }],
  ['2026-12-09', 'title', 'snow day coder', 260],
  ['2026-12-10', 'ncolor', 'frostbite', 300, { hex: '#bfefff' }],
  ['2026-12-11', 'avatar', 'gingerbread', 320, { glyph: '{•ᴗ•}' }],
  ['2026-12-12', 'zen', 'blizzard', 350, { look: { mode: 'rain', c1: '#e6f6ff', c2: '#7fb8ff', bg: '#02060c', chars: '.·*+' } }],
  ['2026-12-13', 'theme', 'evergreen', 300, { hex: '#2fbf6a' }],
  ['2026-12-14', 'frame', 'tinsel', 380, { chars: '✶~✶¦✶~✶¦' }],
  ['2026-12-15', 'title', 'midwinter hacker', 300],
  ['2026-12-16', 'avatar', 'reindeer', 400, { glyph: 'Ψ(•ᴥ•)Ψ' }],
  ['2026-12-17', 'acolor', 'holly red', 260, { hex: '#ff3049' }],
  ['2026-12-18', 'zen', 'borealis', 380, { look: { mode: 'waves', c1: '#3ef08a', c2: '#b07bff', bg: '#01040a', chars: '.-~=≈≡' } }],
  ['2026-12-19', 'title', 'sleigh pilot', 320],
  ['2026-12-20', 'frame', 'icicles', 360, { chars: '╦╦╦║╩╩╩║' }],
  ['2026-12-21', 'avatar', 'elf', 340, { glyph: '⌂(•◡•)⌂' }],
  ['2026-12-22', 'theme', 'cranberry', 320, { hex: '#d0213a' }],
  ['2026-12-23', 'ncolor', 'starlight', 380, { hex: '#fff3b0', css: 'pgold' }],
  ['2026-12-24', 'avatar', 'night before', 450, { glyph: '☾(ᵔᴥᵔ)*' }],
  ['2026-12-25', 'title', 'codel og 2026', 600],
  ['2026-12-31', 'avatar', 'countdown', 400, { glyph: '\\(★ω★)/' }],
  ['2027-01-01', 'title', 'first coder of 2027', 400],
];
const DROPS = DROP_LIST.map(([date, type, name, price, extra]) => ({ id: `dr-${date}`, type, name, price, drop: date, ...(extra || {}) }));
export const dropFor = (ymd) => DROPS.find((d) => d.drop === ymd) || null;
export const nextDrop = (ymd) => DROPS.find((d) => d.drop > ymd) || null;

export const ITEMS = [...AVATARS, ...ACOLORS, ...NCOLORS, ...FRAMES, ...TITLES, ...THEMES, ...SONGS, ...ZEN, ...DROPS];
export const item = (id) => ITEMS.find((i) => i.id === id);
export const TYPE_NAMES = { avatar: 'avatars', acolor: 'avatar colours', frame: 'frames', ncolor: 'name colours', title: 'titles', theme: 'themes', song: 'music', zen: 'zen looks' };
export const TYPE_ONE = { avatar: 'avatar', acolor: 'avatar colour', frame: 'frame', ncolor: 'name colour', title: 'title', theme: 'theme', song: 'song', zen: 'zen look' };

/* ---------- badges ---------- */
// each is worth BADGE_BITS when earned
export const BADGE_BITS = 20;
export const BADGES = [
  { id: 'first', glyph: '>_', name: 'hello world', how: 'run your first code' },
  { id: 'named', glyph: '@', name: 'name tag', how: 'set a leaderboard name' },
  { id: 'perfect', glyph: '100', name: 'pixel perfect', how: 'score 100% on any puzzle' },
  { id: 'streak3', glyph: '»3', name: 'on a roll', how: 'a 3 day streak' },
  { id: 'streak7', glyph: '»7', name: 'week warrior', how: 'a 7 day streak' },
  { id: 'doors5', glyph: '[5]', name: 'door opener', how: 'finish 5 advent doors (unlocks the tree avatar)' },
  { id: 'doors25', glyph: '25!', name: 'all of advent', how: 'finish all 25 doors' },
  { id: 'student', glyph: '{ }', name: 'student', how: 'finish the 5 beta lessons in learn' },
  { id: 'level1', glyph: 'L1', name: 'first level', how: 'clear campaign level 1' },
  { id: 'beta', glyph: 'C1', name: 'booted up', how: 'clear chapter 1 of the campaign (unlocks the arcade song, an avatar and a title)' },
  { id: 'level50', glyph: 'L50', name: 'halfway there', how: 'clear campaign level 50 (unlocks an avatar and a title)' },
  { id: 'level100', glyph: 'L100', name: 'season 1 champion', how: 'clear campaign level 100 (unlocks a legendary avatar and title)' },
  { id: 'vs', glyph: '⚔', name: 'duellist', how: 'finish a versus round with a friend' },
  { id: 'nocode', glyph: '✎', name: 'no code, no problem', how: 'retired: draw mode is gone. kept for anyone who earned it', retired: true },
  { id: 'zen', glyph: '~≈~', name: 'zen artist', how: 'save a zen design' },
  { id: 'shopper', glyph: BIT, name: 'first purchase', how: 'buy something in the shop' },
  { id: 'rival', glyph: 'vs', name: 'rival', how: 'open a challenge from a friend' },
];

/** What a cleared campaign level is: 80% or better. */
export const CLEAR = 80;
export const cleared = (store, n) => (store.progress[campaignId(n)]?.best || 0) >= CLEAR;
/** Campaign level n can be played once the one before is cleared. */
export const levelOpen = (store, n) => n === 1 || cleared(store, n - 1);
/** Learn lessons work the same way. */
export const lessonDone = (store, n) => (store.progress[lessonId(n)]?.best || 0) >= CLEAR;
export const lessonOpen = (store, n) => n === 1 || lessonDone(store, n - 1);

/** Which badges are earned. streak = { best } from the app. */
export function earnedBadges(store, streak) {
  const P = Object.entries(store.progress || {});
  const doors = ADVENT.filter((d) => store.progress[`advent-2026-${String(d.n).padStart(2, '0')}`]?.done).length;
  const has = {
    first: P.some(([, p]) => p.runs && p.runs.length),
    named: !!store.nick,
    perfect: P.some(([, p]) => p.best === 100 && !p.assisted),
    streak3: (streak.best || 0) >= 3 || (store.srvStreak?.best || 0) >= 3,
    streak7: (streak.best || 0) >= 7 || (store.srvStreak?.best || 0) >= 7,
    doors5: doors >= 5,
    doors25: doors >= 25,
    level1: cleared(store, 1),
    student: LESSONS.every((c) => lessonDone(store, c.n)),
    beta: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => cleared(store, n)),
    level50: cleared(store, 50),
    level100: cleared(store, 100),
    vs: Object.values(store.vs || {}).some((f) => (f.rounds || 0) > 0),
    nocode: P.some(([, p]) => p.assisted && p.done),
    zen: (store.zenSaved || []).length > 0,
    shopper: Object.keys(store.owned || {}).some((id) => item(id)?.price > 0),
    rival: Object.keys(store.challenges || {}).length > 0,
  };
  return new Set(BADGES.filter((b) => has[b.id]).map((b) => b.id));
}

/** Bits earned from one puzzle's progress. */
export function puzzleBits(id, p) {
  if (/^s1-/.test(id)) return (p.best || 0) >= CLEAR ? 25 + Math.floor(+id.slice(3) / 2) + (p.best === 100 ? 10 : 0) : 0;
  if (/^learn-/.test(id)) return (p.best || 0) >= CLEAR ? 15 + (p.best === 100 ? 5 : 0) : 0;
  if (!p.done) return 0;
  let b = Math.floor((p.best || 0) / 10) + (p.best === 100 ? 10 : 0) + (/^advent-/.test(id) ? 5 : 0);
  if (p.assisted) b = Math.floor(b / 2);
  return b;
}

/** The wallet: earned, spent, balance, plus the breakdown for the profile. */
export function wallet(store, badges) {
  let play = 0;
  for (const [id, p] of Object.entries(store.progress || {})) play += puzzleBits(id, p);
  const fromBadges = badges.size * BADGE_BITS;
  for (const f of Object.values(store.vs || {})) play += 15 * (f.me || 0);
  const earned = WELCOME + play + fromBadges;
  // starter-kit items are free now: anything bought before that is refunded
  const spent = Object.entries(store.owned || {}).reduce((s, [id, paid]) => (isStarter(item(id)) ? s : s + (typeof paid === 'number' ? paid : item(id)?.price || 0)), 0);
  return { earned, spent, balance: earned - spent, play, fromBadges };
}

/** Owned = bought, free, or unlocked by a badge. */
export function owns(store, badges, id) {
  const it = item(id);
  if (!it) return false;
  if (it.unlock) return badges.has(it.unlock);
  return isStarter(it) || !!(store.owned && store.owned[id]);
}

/* ---------- the daily shop ----------
   What makes a shop worth opening every day (see review/shop-research.md):
   - a fresh mix daily, and nothing that was on sale yesterday comes straight back
   - two featured pieces (one legendary, one epic) and ten rare-or-better daily pieces
   - one EXCLUSIVE DROP on special days: on sale that day only, never again, dated forever
   - a single sale item, and "last seen" / "first time" labels so returning stock feels like an event */
function rng(seed) { // mulberry32 on a mixed seed: neighbouring days look nothing alike
  let a = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a ^= a >>> 16;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const dayNum = (ymd) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
const ymdOf = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
export const DAILY_N = 10;
function rawShop(day, avoid = new Set()) {
  const r = rng(day);
  const pool = ITEMS.filter((i) => i.price >= FREE_BELOW && !i.unlock && !i.drop);
  const fresh = pool.filter((i) => !avoid.has(i.id));
  const take = (list) => list.splice(Math.floor(r() * list.length), 1)[0];
  const legend = fresh.filter((i) => i.price >= 400), epic = fresh.filter((i) => i.price >= 200 && i.price < 400);
  const featured = [take(legend.length ? legend : pool.filter((i) => i.price >= 400)), take(epic.length ? epic : pool.filter((i) => i.price >= 200 && i.price < 400))];
  const rest = fresh.filter((i) => !featured.includes(i));
  const byType = {};
  for (const i of rest) (byType[i.type] ||= []).push(i);
  const types = Object.keys(byType).sort(() => r() - 0.5);
  const daily = types.map((t) => take(byType[t]));
  const left = Object.values(byType).flat();
  while (daily.length < DAILY_N && left.length) daily.push(take(left));
  daily.length = Math.min(daily.length, DAILY_N);
  return { featured, daily, sale: daily[Math.floor(r() * daily.length)].id };
}
// Each day avoids what was really on sale the day before, so days chain from SHOP_EPOCH (memoised, built forwards).
const SHOP_EPOCH = dayNum('2026-11-01');
const rawMemo = new Map();
function chainShop(day) {
  if (day <= SHOP_EPOCH) return rawShop(day);
  if (rawMemo.has(day)) return rawMemo.get(day);
  let d = day - 1;
  while (d > SHOP_EPOCH && !rawMemo.has(d)) d--;
  let prev = d <= SHOP_EPOCH ? rawShop(d) : rawMemo.get(d);
  for (d += 1; d <= day; d++) {
    prev = rawShop(d, new Set([...prev.featured, ...prev.daily].map((i) => i.id)));
    rawMemo.set(d, prev);
  }
  return prev;
}
const shopMemo = new Map();
export function shopFor(ymd) {
  if (shopMemo.has(ymd)) return shopMemo.get(ymd);
  const raw = chainShop(dayNum(ymd));
  const price = (i, cut) => ({ ...i, sale: !!cut, cost: cut ? Math.round(i.price * (1 - cut)) : i.price, rarity: rarityOf(i) });
  const drop = dropFor(ymd);
  const out = { featured: price(raw.featured[0], 0), featured2: price(raw.featured[1], 0), daily: raw.daily.map((i) => price(i, i.id === raw.sale ? 0.4 : 0)), drop: drop ? price(drop, 0) : null };
  out.all = [out.featured, out.featured2, ...out.daily, ...(out.drop ? [out.drop] : [])];
  shopMemo.set(ymd, out);
  if (shopMemo.size > 400) shopMemo.delete(shopMemo.keys().next().value);
  return out;
}
/** The last day before `ymd` (back to `since`) an item was in the shop, or null. */
export function lastSeen(id, ymd, since = '2026-12-07') {
  for (let d = dayNum(ymd) - 1; d >= dayNum(since); d--) if (shopFor(ymdOf(d)).all.some((i) => i.id === id)) return ymdOf(d);
  return null;
}
/** The next day after `ymd` (within 120 days) an item is in the shop, or null. Drops never come back. */
export function nextSeen(id, ymd) {
  const it = item(id);
  if (it && it.drop) return it.drop > ymd ? it.drop : null;
  for (let d = dayNum(ymd) + 1; d <= dayNum(ymd) + 120; d++) if (shopFor(ymdOf(d)).all.some((i) => i.id === id)) return ymdOf(d);
  return null;
}
