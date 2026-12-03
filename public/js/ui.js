// Small DOM + ASCII UI kit: windows with box-drawing frames, bracket buttons,
// block-digit numbers, typewriter and "decode" text effects.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'color') el.style.color = v; // CSSOM, allowed by the page's style CSP (style attributes are not)
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
}

const RULE = '─'.repeat(400);

/** A terminal window:  ┌─[ TITLE ]──── right ─┐ │ body │ └──── foot ─┘ */
export function win(title, body, { cls = '', right = '', foot = '', tag = 'section' } = {}) {
  const top = h('div', { class: 'win-top', 'aria-hidden': 'false' },
    h('span', { class: 'wc', text: '┌─' }),
    title ? h('span', { class: 'wt' }, h('span', { class: 'wb', text: '[ ' }), h('span', { class: 'wtt', text: title }), h('span', { class: 'wb', text: ' ]' })) : '',
    h('span', { class: 'wfill', text: RULE }),
    right ? h('span', { class: 'wr' }, right) : '',
    h('span', { class: 'wc', text: '─┐' }));
  const bot = h('div', { class: 'win-bot', 'aria-hidden': 'true' },
    h('span', { class: 'wc', text: '└─' }),
    h('span', { class: 'wfill', text: RULE }),
    foot ? h('span', { class: 'wr' }, foot) : '',
    h('span', { class: 'wc', text: '─┘' }));
  return h(tag, { class: `win ${cls}` }, top, h('div', { class: 'win-body' }, body), bot);
}

/** [ LABEL ] button. */
export function btn(label, onclick, { primary = false, cls = '', href = null, title = null, key = null } = {}) {
  const inner = [h('span', { class: 'bb', text: '[ ' }), key ? h('u', { text: key }) : '', h('span', { class: 'bl', text: label }), h('span', { class: 'bb', text: ' ]' })];
  if (href) return h('a', { class: `abtn ${primary ? 'pri' : ''} ${cls}`, href, title }, ...inner);
  return h('button', { class: `abtn ${primary ? 'pri' : ''} ${cls}`, type: 'button', onclick, title }, ...inner);
}

/* ---------- block digits for big scores ---------- */
const DIG = {
  0: ['███', '█ █', '█ █', '█ █', '███'], 1: [' █ ', '██ ', ' █ ', ' █ ', '███'], 2: ['███', '  █', '███', '█  ', '███'],
  3: ['███', '  █', ' ██', '  █', '███'], 4: ['█ █', '█ █', '███', '  █', '  █'], 5: ['███', '█  ', '███', '  █', '███'],
  6: ['███', '█  ', '███', '█ █', '███'], 7: ['███', '  █', ' █ ', ' █ ', ' █ '], 8: ['███', '█ █', '███', '█ █', '███'],
  9: ['███', '█ █', '███', '  █', '███'], '%': ['█ █', '  █', ' █ ', '█  ', '█ █'], '-': ['   ', '   ', '███', '   ', '   '],
  '/': ['  █', '  █', ' █ ', '█  ', '█  '], ':': ['   ', ' █ ', '   ', ' █ ', '   '], ' ': ['   ', '   ', '   ', '   ', '   '],
};
export function bigText(s) {
  return [0, 1, 2, 3, 4].map((r) => [...String(s)].map((c) => (DIG[c] || DIG['-'])[r]).join(' ')).join('\n');
}

/** Progress bar like  ███████░░░  */
export function bar(pct, width = 20) {
  const f = Math.round((pct / 100) * width);
  return '█'.repeat(f) + '░'.repeat(width - f);
}

/* ---------- text effects ---------- */
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function typeInto(el, text, { cps = 60, done } = {}) {
  if (reduce()) { el.textContent = text; done && done(); return () => {}; }
  let i = 0, stop = false;
  const step = () => {
    if (stop) return;
    i = Math.min(text.length, i + Math.max(1, Math.round(cps / 30)));
    el.textContent = text.slice(0, i);
    if (i < text.length) setTimeout(step, 33); else done && done();
  };
  step();
  return () => { stop = true; el.textContent = text; };
}

const NOISE = '!<>-_\\/[]{}=+*^?#%&@$~:;';
/** Scramble then settle rows of text, top to bottom. rowEls[i].textContent becomes rows[i]. */
export function decode(rowEls, rows, ms = 520) {
  return new Promise((resolve) => {
    if (reduce()) { rowEls.forEach((e, i) => (e.textContent = rows[i])); return resolve(); }
    const t0 = performance.now(), n = rows.length;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      rowEls.forEach((e, y) => {
        const local = Math.min(1, Math.max(0, p * 1.6 - (y / n) * 0.6));
        const r = rows[y];
        let s = '';
        for (let x = 0; x < r.length; x++) {
          const settle = local >= 1 || Math.random() < local;
          s += settle ? r[x] : (r[x] === ' ' && Math.random() < 0.75 ? ' ' : NOISE[(Math.random() * NOISE.length) | 0]);
        }
        e.textContent = s;
      });
      if (p < 1) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  });
}

/** Count a number up inside an element (used for scores). */
export function countUp(el, from, to, ms, fmt) {
  if (reduce()) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / ms), v = Math.round(from + (to - from) * (1 - (1 - p) ** 3));
    el.textContent = fmt(v);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
