// Shared, pure game logic. Used by the browser AND the API (server re-scores every result).

export const MAX_RUNS = 6;
export const MAX_CODE = 5000;
export const STUDIO_MAX_CODE = 20000; // free-roam studio + gallery

/** Keep output strictly printable ASCII (32..126). Anything else becomes '?'. */
export function normChar(c) {
  if (c === null || c === undefined || c === false) return ' ';
  c = String(c);
  if (!c.length) return ' ';
  const code = c.charCodeAt(0);
  return code >= 32 && code <= 126 ? c[0] : '?';
}

/** Frames in an animated puzzle (mega). t runs 0, 1/F, ... (F-1)/F, so the loop is seamless. */
export const FRAMES = 12;
export const frameT = (f, n) => (n > 1 ? f / n : 0);
/** Render a puzzle's reference draw(x, y, W, H, t) into an array of strings (frame f of an animated one). */
export function renderRef(p, f = 0) {
  const rows = [], t = frameT(f, p.frames || 1);
  for (let y = 0; y < p.h; y++) {
    let row = '';
    for (let x = 0; x < p.w; x++) row += normChar(p.draw(x, y, p.w, p.h, t));
    rows.push(row);
  }
  return rows;
}
/** Every frame of a puzzle: one for a still, p.frames for an animated one. */
export function renderFrames(p) {
  return Array.from({ length: p.frames || 1 }, (_, f) => renderRef(p, f));
}
/** Check a list of frames: exactly n grids, each well-formed. */
export function validFrames(frames, w, h, n) {
  return Array.isArray(frames) && frames.length === n && frames.every((g) => validGrid(g, w, h));
}
/** Score an animation: the average over its frames. 100 only when every frame is exact. */
export function scoreFrames(targets, outs) {
  const per = targets.map((t, i) => score(t, outs && outs[i]));
  if (per.every((v) => v === 100)) return 100;
  return Math.min(99, Math.floor(per.reduce((a, b) => a + b, 0) / per.length));
}

/** Check that an output grid is well-formed for a given size. */
export function validGrid(rows, w, h) {
  if (!Array.isArray(rows) || rows.length !== h) return false;
  for (const r of rows) {
    if (typeof r !== 'string' || r.length !== w) return false;
    for (let i = 0; i < r.length; i++) {
      const c = r.charCodeAt(i);
      if (c < 32 || c > 126) return false;
    }
  }
  return true;
}

/**
 * Similarity score.
 * Only cells where the target OR the output has ink count, so an empty
 * canvas scores 0% and flooding the canvas scores badly.
 * Exact char = 1 point, right place but wrong char = 0.5 point.
 */
export function score(target, out) {
  let total = 0, pts = 0, exact = 0;
  for (let y = 0; y < target.length; y++) {
    const t = target[y], o = (out && out[y]) || '';
    for (let x = 0; x < t.length; x++) {
      const a = t[x], b = o[x] || ' ';
      if (a === ' ' && b === ' ') continue;
      total++;
      if (a === b) { pts += 1; exact++; }
      else if (a !== ' ' && b !== ' ') pts += 0.5;
    }
  }
  if (!total) return 100;
  const pct = Math.floor((pts / total) * 100);
  return pct === 100 && exact !== total ? 99 : pct;
}

/** Per-cell diff: 2 exact ink, 1 right place wrong char, 0 miss, -1 extra ink, null empty both. */
export function diff(target, out) {
  return target.map((t, y) => {
    const o = (out && out[y]) || '';
    return [...t].map((a, x) => {
      const b = o[x] || ' ';
      if (a === ' ' && b === ' ') return null;
      if (a === b) return 2;
      if (a !== ' ' && b !== ' ') return 1;
      return a === ' ' ? -1 : 0;
    });
  });
}

/** Golf metric: non-whitespace characters. */
export function countChars(code) {
  return stripComments(String(code || '')).replace(/\s+/g, '').length;
}

// Remove line and block comments, leaving string contents alone.
export function stripComments(src) {
  let out = '', i = 0, q = null;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (q) {
      out += c;
      if (c === '\\') { out += n || ''; i += 2; continue; }
      if (c === q) q = null;
      i++;
    } else if (c === '"' || c === "'" || c === '`') { q = c; out += c; i++; }
    else if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; }
    else if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; }
    else { out += c; i++; }
  }
  return out;
}

/** Emoji tile for a run score (used in share text). */
export function tile(pct, festive) {
  if (pct >= 100) return festive ? '🎄' : '⭐';
  if (pct >= 85) return '🟩';
  if (pct >= 60) return '🟨';
  if (pct >= 30) return '🟥';
  return '⬛';
}

/** Named reward tiers. A name is more memorable to share than a number. */
export const TIERS_FESTIVE = [[100, 'PERFECT PRESENT'], [85, 'GOLD STAR'], [60, 'BAUBLE'], [30, 'TINSEL'], [0, 'LUMP OF COAL']];
export const TIERS_STANDARD = [[100, 'PIXEL PERFECT'], [85, 'CRISP'], [60, 'SHARP'], [30, 'SIGNAL'], [0, 'NOISE']];
export function tierName(pct, festive) {
  for (const [min, name] of festive ? TIERS_FESTIVE : TIERS_STANDARD) if (pct >= min) return name;
  return '';
}

/**
 * Code accuracy, the second score next to visual accuracy (the % match above).
 * It rewards finding the rule: short code against the puzzle's par (the reference
 * solution, or the friend's own code in versus) and few runs. 75% length, 25% runs,
 * then scaled by how right the picture is, so tiny code that draws nothing scores 0.
 */
export const RUN_COST = 15;
export function codeScore({ chars, par, runs, visual }) {
  if (!visual || !chars) return 0;
  const len = par ? Math.min(1, par / chars) : 1;
  const run = Math.max(0, 1 - (Math.max(1, runs || 1) - 1) * (RUN_COST / 100));
  return Math.round((0.75 * len + 0.25 * run) * visual);
}
