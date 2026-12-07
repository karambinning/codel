// Lightweight text moderation for titles and nicknames.
// Reports from players (3 by default) auto-hide gallery art; admins can review via /api/admin/reports.

// The word list lives in public/js/clean.js so the browser can use the same filter (typed avatars).
import { normalise, isClean } from '../public/js/clean.js';
export { normalise, isClean };

/** Trim, collapse whitespace, strip control chars and anything that is not printable ASCII. */
export function cleanText(s, max) {
  return String(s || '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
