// Rewards: bits (the coin), badges, the item catalogue and the daily shop.
// Everything is worked out from the player's saved progress, so nothing can be counted twice:
// balance = bits earned from play and badges - prices of what they own.

import { CAMPAIGN, campaignId, ADVENT } from './puzzles.js?v=20261203k';

export const BIT = '¤';
export const WELCOME = 100;

/* ---------- the catalogue ---------- */
// type: avatar | title | theme | song | zen.  price 0 = everyone has it.  unlock: earned by a badge instead of bought.
export const ITEMS = [
  // avatars: the face on your profile
  { id: 'av-smile', type: 'avatar', name: 'smile', glyph: '(^_^)', price: 0 },
  { id: 'av-robot', type: 'avatar', name: 'robot', glyph: '[o_o]', price: 40 },
  { id: 'av-fish', type: 'avatar', name: 'fish', glyph: '<°)))><', price: 50 },
  { id: 'av-bird', type: 'avatar', name: 'bird', glyph: '<(°v°)>', price: 60 },
  { id: 'av-bear', type: 'avatar', name: 'bear', glyph: 'ʕ•ᴥ•ʔ', price: 80 },
  { id: 'av-cat', type: 'avatar', name: 'cat', glyph: '=^.^=', price: 80 },
  { id: 'av-cool', type: 'avatar', name: 'shades', glyph: '(⌐■_■)', price: 100 },
  { id: 'av-shrug', type: 'avatar', name: 'shrug', glyph: '¯\\_(ツ)_/¯', price: 120 },
  { id: 'av-tree', type: 'avatar', name: 'tree', glyph: '*/^\\*', price: 0, unlock: 'doors5' },
  // titles: shown under your name
  { id: 'ti-new', type: 'title', name: 'new coder', price: 0 },
  { id: 'ti-pixel', type: 'title', name: 'pixel pusher', price: 50 },
  { id: 'ti-elf', type: 'title', name: 'elf on the shelf', price: 70 },
  { id: 'ti-owl', type: 'title', name: 'night owl', price: 80 },
  { id: 'ti-artist', type: 'title', name: 'ascii artist', price: 90 },
  { id: 'ti-loop', type: 'title', name: 'loop wizard', price: 100 },
  { id: 'ti-compiler', type: 'title', name: 'the compiler', price: 150 },
  { id: 'ti-beta', type: 'title', name: 'season 1 beta tester', price: 0, unlock: 'beta' },
  // colour themes for the classic screens
  { id: 'th-ice', type: 'theme', name: 'ice', hex: '#8fe3ff', price: 90 },
  { id: 'th-ember', type: 'theme', name: 'ember', hex: '#ff6a3c', price: 90 },
  { id: 'th-mint', type: 'theme', name: 'mint', hex: '#4fffc8', price: 90 },
  { id: 'th-royal', type: 'theme', name: 'royal', hex: '#a98bff', price: 110 },
  { id: 'th-gold', type: 'theme', name: 'gold', hex: '#ffd24a', price: 130 },
  // music
  { id: 'so-classic', type: 'song', name: 'classic', song: 'classic', price: 0 },
  { id: 'so-xmas', type: 'song', name: 'christmas', song: 'xmas', price: 0 },
  { id: 'so-arcade', type: 'song', name: 'arcade', song: 'arcade', price: 0, unlock: 'beta' },
  { id: 'so-lofi', type: 'song', name: 'lo-fi', song: 'lofi', price: 150 },
  { id: 'so-musicbox', type: 'song', name: 'music box', song: 'musicbox', price: 200 },
  // zen looks
  { id: 'zn-aurora', type: 'zen', name: 'aurora', price: 60, look: { mode: 'waves', c1: '#4fffc8', c2: '#a98bff', bg: '#020610', chars: '.-~=≈≡', mirror: 2 } },
  { id: 'zn-lava', type: 'zen', name: 'lava', price: 60, look: { mode: 'clouds', c1: '#ff6a3c', c2: '#ffd24a', bg: '#0c0302', chars: '.:░░▒▒▓▓██', contrast: 1.4 } },
  { id: 'zn-vapor', type: 'zen', name: 'vaporwave', price: 80, look: { mode: 'grid', c1: '#ff4fd8', c2: '#4fd8ff', bg: '#0a0414', chars: '.·+*✦', scale: 1.4 } },
];
export const item = (id) => ITEMS.find((i) => i.id === id);
export const TYPE_NAMES = { avatar: 'avatars', title: 'titles', theme: 'themes', song: 'music', zen: 'zen looks' };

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
  { id: 'level1', glyph: 'L1', name: 'first level', how: 'clear campaign level 1' },
  { id: 'beta', glyph: 'S1β', name: 'beta tester', how: 'clear all 5 beta levels (unlocks the arcade song and a title)' },
  { id: 'nocode', glyph: '✎', name: 'no code, no problem', how: 'finish a picture in draw mode' },
  { id: 'zen', glyph: '~≈~', name: 'zen artist', how: 'save a zen design' },
  { id: 'shopper', glyph: BIT, name: 'first purchase', how: 'buy something in the shop' },
  { id: 'rival', glyph: 'vs', name: 'rival', how: 'open a challenge from a friend' },
];

/** What a cleared campaign level is: 80% or better. */
export const CLEAR = 80;
export const cleared = (store, n) => (store.progress[campaignId(n)]?.best || 0) >= CLEAR;
/** Campaign level n can be played once the one before is cleared. */
export const levelOpen = (store, n) => n === 1 || cleared(store, n - 1);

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
    beta: CAMPAIGN.every((c) => cleared(store, c.n)),
    nocode: P.some(([, p]) => p.assisted && p.done),
    zen: (store.zenSaved || []).length > 0,
    shopper: Object.keys(store.owned || {}).some((id) => item(id)?.price > 0),
    rival: Object.keys(store.challenges || {}).length > 0,
  };
  return new Set(BADGES.filter((b) => has[b.id]).map((b) => b.id));
}

/** Bits earned from one puzzle's progress. */
function puzzleBits(id, p) {
  if (/^s1-/.test(id)) return (p.best || 0) >= CLEAR ? 25 + (p.best === 100 ? 10 : 0) : 0;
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
  const earned = WELCOME + play + fromBadges;
  const spent = Object.entries(store.owned || {}).reduce((s, [id, paid]) => s + (typeof paid === 'number' ? paid : item(id)?.price || 0), 0);
  return { earned, spent, balance: earned - spent, play, fromBadges };
}

/** Owned = bought, free, or unlocked by a badge. */
export function owns(store, badges, id) {
  const it = item(id);
  if (!it) return false;
  if (it.unlock) return badges.has(it.unlock);
  return it.price === 0 || !!(store.owned && store.owned[id]);
}

/* ---------- the daily shop: 6 items, a fresh mix every day ---------- */
function rng(seed) { // mulberry32 on a mixed seed: neighbouring days look nothing alike
  let a = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a ^= a >>> 16;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shopFor(ymd) {
  const day = Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
  const r = rng(day);
  const pool = ITEMS.filter((i) => i.price > 0 && !i.unlock);
  const byType = {};
  for (const i of pool) (byType[i.type] ||= []).push(i);
  // one of every type, then fill up to 6 from the rest
  const picks = Object.values(byType).map((list) => list[Math.floor(r() * list.length)]);
  const rest = pool.filter((i) => !picks.includes(i));
  while (picks.length < 6 && rest.length) picks.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
  // one item a day is on sale
  const sale = picks[Math.floor(r() * picks.length)].id;
  return picks.map((i) => ({ ...i, sale: i.id === sale, cost: i.id === sale ? Math.round(i.price * 0.6) : i.price }));
}
