// Word filter shared by the browser and the API (api/moderation.js re-exports it).
// Substring match after leet-speak normalising. Words chosen to avoid false positives (grape, peacock, Sussex...).
const BLOCK = [
  'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'faggot', 'retard', 'rapist', 'nazi', 'hitler', 'whore', 'slut',
  'pussy', 'penis', 'vagina', 'porn', 'killyourself', 'tranny', 'chink', 'kike', 'wank', 'twat',
];

const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };

export function normalise(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c])
    .replace(/[^a-z]/g, '');
}

export function isClean(s) {
  const n = normalise(s);
  return !BLOCK.some((w) => n.includes(w));
}

/** Longest typed avatar, in characters (the shop's (^_^) style is 5). */
export const AV_MAX = 9;
/**
 * A typed avatar: one line of printable ASCII, spaces squashed, trimmed, at most AV_MAX characters, and friendly.
 * Returns the clean avatar, or '' when it can't be used.
 */
export function cleanAvatar(s) {
  const a = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (!a || a.length > AV_MAX || !/^[\x20-\x7e]+$/.test(a) || !isClean(a)) return '';
  return a;
}
