// Codel theme music: two original chiptune loops made live with Web Audio (no audio files).
// "classic": a cool minor-key synth loop. "xmas": a bright major-key tune with bells and sleigh shakers.
// On by default (it starts on the first click or key press, as browsers require); M or the music button turns it off.

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// "E5 - A5 . G5" → [[midi, lengthInSteps] | null per step]. "-" holds the previous note, "." is a rest.
function parse(s) {
  const t = s.trim().split(/\s+/), out = Array(t.length).fill(null);
  for (let i = 0; i < t.length; i++) if (t[i] !== '-' && t[i] !== '.') { let n = 1; while (t[i + n] === '-') n++; out[i] = [midi(t[i]), n]; }
  return out;
}
const CH = { Am: [57, 60, 64], F: [53, 57, 60], C: [48, 52, 55], G: [55, 59, 62], E: [52, 56, 59], Dm: [50, 53, 57] };

const SONGS = {
  classic: {
    bpm: 112, swing: 0,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'],
    lead: parse(`E5 - A5 - G5 E5 - D5   C5 - D5 E5 - C5 A4 -   G4 - C5 - E5 - G5 -   F5 E5 D5 - B4 - G4 -
                 E5 - A5 - B5 A5 - G5   A5 - G5 F5 - E5 C5 -   D5 - E5 - F5 - G5 B5   G#5 - - - E5 - . .`),
    leadWave: 'square', leadVol: .1, bell: false, shaker: false,
  },
  xmas: {
    bpm: 132, swing: .12,
    chords: ['C', 'Am', 'F', 'G', 'C', 'E', 'F', 'C'],
    lead: parse(`G4 C5 E5 G5 - E5 C5 -   A4 C5 E5 A5 - G5 E5 -   F5 - A5 - G5 F5 E5 D5   D5 - G5 - - - . .
                 E5 G5 C6 - B5 A5 G5 -   G#5 - B5 - A5 - E5 -   F5 E5 D5 - G5 F5 E5 D5   C5 - G4 - C5 - . .`),
    leadWave: 'triangle', leadVol: .2, bell: true, shaker: true,
  },
  // unlocked by clearing the season 1 beta
  arcade: {
    bpm: 150, swing: 0,
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
    lead: parse(`C5 E5 G5 C6 - G5 E5 G5   D5 G5 B5 D6 - B5 G5 B5   C5 E5 A5 C6 - A5 E5 A5   F5 - A5 - C6 - A5 G5
                 E5 - G5 E5 C5 - E5 G5   D5 - G5 D5 B4 - D5 G5   A5 G5 F5 E5 D5 C5 D5 E5   G5 - - - D5 - . .`),
    leadWave: 'square', leadVol: .09, bell: false, shaker: true,
  },
  // shop
  lofi: {
    bpm: 80, swing: .18,
    chords: ['Dm', 'Am', 'F', 'C', 'Dm', 'Am', 'E', 'E'],
    lead: parse(`. . F5 - E5 - D5 -   C5 - - - . . A4 C5   D5 - C5 - A4 - - -   . . G4 A4 C5 - - -
                 . . F5 - A5 - G5 F5   E5 - - - C5 - . .   D5 - E5 - G#4 - B4 -   E5 - - - - - . .`),
    leadWave: 'triangle', leadVol: .16, bell: false, shaker: false,
  },
  musicbox: {
    bpm: 96, swing: 0,
    chords: ['F', 'C', 'Dm', 'Am', 'F', 'C', 'G', 'C'],
    lead: parse(`A5 - C6 - A5 G5 F5 -   E5 - G5 - - - . .   F5 - A5 - D6 - C6 A5   C6 - - - A5 - . .
                 A5 C6 F6 - E6 D6 C6 -   G5 - C6 - E6 - . .   D6 C6 B5 A5 G5 - B5 -   C6 - - - - - . .`),
    leadWave: 'sine', leadVol: .14, bell: true, shaker: false,
  },
};
for (const [k, S] of Object.entries(SONGS)) if (S.lead.length !== S.chords.length * 8) throw new Error(`song ${k}: ${S.lead.length} steps`);

let vol = 0.7, unlockedAt = 0, ctx = null, master = null, timer = 0, song = 'classic', step = 0, nextT = 0, on = false, noise = null;

function voice(f, t, len, { wave = 'square', vol = .05, attack = .005, decay = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = wave; o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  if (decay) g.gain.exponentialRampToValueAtTime(.0005, t + decay);
  else { g.gain.setValueAtTime(vol, t + len * .8); g.gain.linearRampToValueAtTime(0, t + len * .98); }
  o.connect(g).connect(master);
  o.start(t); o.stop(t + (decay || len) + .05);
}
function shake(t, vol) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .06);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + .08);
}

function playStep(t) {
  const S = SONGS[song], n = S.lead.length, i = step % n, bar = Math.floor(i / 8), k = i % 8, len = 60 / S.bpm / 2;
  const ch = CH[S.chords[bar]], root = ch[0] - (ch[0] > 52 ? 12 : 0); // bass around A2-C3 so laptop and iMac speakers can play it
  // bass: root pulses with an octave and fifth
  const b = [root, null, root + 12, null, root, root + 7, root + 12, null][k];
  if (b !== null) voice(hz(b), t, len * .9, { wave: 'triangle', vol: .16 });
  // soft arpeggio
  voice(hz(ch[[0, 1, 2, 1][k % 4]] + 12), t, len * .5, { wave: 'square', vol: .025 });
  const note = S.lead[i];
  if (note) {
    voice(hz(note[0]), t, note[1] * len, { wave: S.leadWave, vol: S.leadVol });
    if (S.bell) { voice(hz(note[0] + 12), t, len, { wave: 'sine', vol: .12, decay: .9 }); voice(hz(note[0] + 31), t, len, { wave: 'sine', vol: .03, decay: .4 }); }
  }
  if (S.shaker) shake(t + (k % 2 ? 0 : len * .5), k % 2 ? .12 : .06);
}

function tick() {
  if (!ctx) return;
  while (nextT < ctx.currentTime + .15) {
    const S = SONGS[song], len = 60 / S.bpm / 2;
    playStep(nextT + (step % 2 ? S.swing * len : 0));
    nextT += len; step++;
  }
}

function startAudio() {
  if (!ctx) {
    const AC = self.AudioContext || self.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = vol * 1.4;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; // loud but never clipping
    master.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * .1, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
  step = 0; nextT = ctx.currentTime + .05;
  clearInterval(timer); timer = setInterval(tick, 25);
  return true;
}
function stopAudio() { clearInterval(timer); timer = 0; if (ctx) ctx.suspend(); }

export const music = {
  get on() { return on; },
  get volume() { return vol; },
  get song() { return song; },
  /** Volume 0..1 (remembered by the page). */
  setVolume(v) {
    vol = Math.max(0, Math.min(1, +v || 0));
    if (master) master.gain.setTargetAtTime(vol * 1.4, ctx.currentTime, .05);
  },
  /** True for a moment after the first click woke the sound up (so that click does not also switch it off). */
  get justUnlocked() { return Date.now() - unlockedAt < 1500; },
  /** Which loop to play: 'classic', 'xmas', 'arcade', 'lofi' or 'musicbox'. Restarts from bar 1 when it changes. */
  setSong(name) {
    if (!SONGS[name] || name === song) return;
    song = name;
    if (on && ctx) { step = 0; nextT = ctx.currentTime + .05; }
  },
  /** Browsers may keep sound suspended until the first click or key press: call this then. */
  unlock() {
    if (!on || !ctx || ctx.state === 'running') return;
    unlockedAt = Date.now();
    ctx.resume().then(() => { step = 0; nextT = ctx.currentTime + .05; });
  },
  /** Turn on/off. Sound may stay silent until the first click or key press (browser rule): unlock() then. */
  set(v) {
    on = !!v;
    if (on) on = startAudio(); else stopAudio();
    return on;
  },
};

// Pause when the tab is hidden, carry on when it is back.
document.addEventListener('visibilitychange', () => {
  if (!on || !ctx) return;
  if (document.hidden) stopAudio(); else startAudio();
});

// shared with the promo film renderer (video/film.html)
export { SONGS, CH, hz };
