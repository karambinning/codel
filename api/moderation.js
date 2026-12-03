// Lightweight text moderation for titles and nicknames.
// Reports from players (3 by default) auto-hide gallery art; admins can review via /api/admin/reports.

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

/** Trim, collapse whitespace, strip control chars and anything that is not printable ASCII. */
export function cleanText(s, max) {
  return String(s || '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
