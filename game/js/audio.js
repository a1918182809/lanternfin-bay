/* Lanternfin Bay — every sound is synthesised live with WebAudio (no audio files) */
const sound = { ctx: null, master: null, muted: false, noise: null, reelGain: null, last: {} };

function ac() { return sound.ctx; }

export function initAudio() {
  if (sound.ctx) { if (sound.ctx.state === 'suspended') sound.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    sound.ctx = new AC();
    sound.master = sound.ctx.createGain();
    sound.master.gain.value = sound.muted ? 0 : 0.55;
    sound.master.connect(sound.ctx.destination);
    const len = sound.ctx.sampleRate * 2;
    sound.noise = sound.ctx.createBuffer(1, len, sound.ctx.sampleRate);
    const d = sound.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    startSea();
    startReelLoop();
  } catch (e) { sound.ctx = null; }
}

export function setMuted(m) {
  sound.muted = m;
  if (sound.master) sound.master.gain.setTargetAtTime(m ? 0 : 0.55, ac().currentTime, 0.05);
}
export function isMuted() { return sound.muted; }

/** Endless soft surf: filtered noise breathing in and out. */
function startSea() {
  const c = ac();
  const src = c.createBufferSource(); src.buffer = sound.noise; src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  const g = c.createGain(); g.gain.value = 0.07;
  const lfo = c.createOscillator(); lfo.frequency.value = 0.13;
  const lfoG = c.createGain(); lfoG.gain.value = 0.05;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(lp); lp.connect(g); g.connect(sound.master);
  src.start(); lfo.start();
}

/** Ratchet clicks while reeling, faded in and out by setReeling. */
function startReelLoop() {
  const c = ac();
  const osc = c.createOscillator(); osc.type = 'square'; osc.frequency.value = 24;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 4;
  const g = c.createGain(); g.gain.value = 0;
  osc.connect(bp); bp.connect(g); g.connect(sound.master);
  osc.start();
  sound.reelGain = g;
  sound.reelOsc = osc;
}

export function setReeling(on, tension) {
  if (!sound.reelGain) return;
  const now = ac().currentTime;
  sound.reelGain.gain.setTargetAtTime(on ? 0.05 : 0, now, 0.04);
  sound.reelOsc.frequency.setTargetAtTime(18 + (tension || 0) * 26, now, 0.1);
}

function tone(freq, dur, type, vol, slideTo, delay) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + (delay || 0);
  const o = c.createOscillator(); o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(sound.master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, vol, q) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime;
  const src = c.createBufferSource(); src.buffer = sound.noise;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q || 0.8;
  f.frequency.exponentialRampToValueAtTime(freq * 0.35, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(sound.master);
  src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
}

function throttled(key, gap) {
  const c = ac(); if (!c) return false;
  if (sound.last[key] && c.currentTime - sound.last[key] < gap) return false;
  sound.last[key] = c.currentTime; return true;
}

export const sfx = {
  whoosh() { noiseBurst(0.35, 1800, 0.25, 1.4); },
  splash(p) { noiseBurst(0.25 + p * 0.4, 1200, 0.3 + p * 0.3, 0.6); tone(180, 0.15, 'sine', 0.12, 60); },
  plip() { if (throttled('plip', 0.25)) tone(900 + Math.random() * 300, 0.08, 'sine', 0.06, 500); },
  bite() { tone(660, 0.12, 'triangle', 0.25); tone(990, 0.18, 'triangle', 0.22, null, 0.1); },
  hook() { tone(220, 0.25, 'sawtooth', 0.14, 110); noiseBurst(0.2, 3000, 0.15, 2); },
  thrash() { if (throttled('thrash', 0.35)) noiseBurst(0.3, 900, 0.22, 0.7); },
  strain() { if (throttled('strain', 0.3)) tone(1400, 0.2, 'sawtooth', 0.05, 1700); },
  snap() { noiseBurst(0.15, 4000, 0.4, 3); tone(300, 0.4, 'square', 0.12, 50); },
  escape() { tone(440, 0.25, 'sine', 0.12, 220); tone(330, 0.3, 'sine', 0.1, 160, 0.18); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, null, i * 0.09)); },
  newSpecies() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, 0.4 + i * 0.11)); },
  coin() { tone(1320, 0.08, 'square', 0.06); tone(1760, 0.14, 'square', 0.06, null, 0.07); },
  click() { tone(520, 0.05, 'triangle', 0.08); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.6, 'sine', 0.14, null, i * 0.22)); },
};
