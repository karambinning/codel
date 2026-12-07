// Live wallpaper links: #/wall/<payload>. The payload carries a creation (studio code, or a zen design)
// so it can keep running full screen as a desktop wallpaper (Plash on Mac, Lively on Windows).
// Same rules as versus links: code must be printable ASCII, hard size caps, and anything odd is rejected.
// The code itself only ever runs inside the locked sandbox (sandbox.html + worker): no network, no storage.

export const WALL_CODE_MAX = 12000; // characters of code
export const WALL_LINK_MAX = 17000; // characters of payload in the URL
const ASCII = /^[\x20-\x7e\n\t]*$/;
// JSON with every non-ASCII character escaped (\u2591), so zen designs can keep their block characters
const asciiJson = (v) => JSON.stringify(v).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const clampInt = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);

const b64e = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => { try { return atob(s.replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return null; } };

/** Check a wallpaper object. Returns a clean copy, or null if it breaks a rule. */
export function cleanWall(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.k === 'c') {
    const code = typeof o.c === 'string' ? o.c.replace(/\r\n?/g, '\n') : '';
    const w = clampInt(o.w, 8, 160), h = clampInt(o.h, 4, 90);
    if (!code.trim() || code.length > WALL_CODE_MAX || !ASCII.test(code) || w == null || h == null) return null;
    const t = typeof o.t === 'string' ? o.t.replace(/[^\x20-\x7e]/g, '').slice(0, 40) : '';
    return { k: 'c', c: code, w, h, t };
  }
  if (o.k === 'z') {
    if (!o.z || typeof o.z !== 'object' || Array.isArray(o.z)) return null;
    const json = asciiJson(o.z);
    if (json.length > 2000) return null;
    return { k: 'z', z: JSON.parse(json) }; // the zen page cleans each field again (zclean)
  }
  return null;
}
/** Object → URL payload, or null when it can't be a live wallpaper (non-ASCII code, too big...). */
export function encodeWall(o) {
  const c = cleanWall(o);
  if (!c) return null;
  const s = b64e(asciiJson(c));
  return s.length <= WALL_LINK_MAX ? s : null;
}
/** URL payload → clean object, or null. */
export function decodeWall(s) {
  if (typeof s !== 'string' || !s || s.length > WALL_LINK_MAX || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  const raw = b64d(s);
  if (raw == null) return null;
  try { return cleanWall(JSON.parse(raw)); } catch (e) { return null; }
}
