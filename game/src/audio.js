// WebAudio synth sounds for Paper Post. No audio files: every cue is a few
// oscillators and filtered noise shaped with gain envelopes.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, volume, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
}

export const sfx = {
  drop() { tone(1400, 500, 0.45, 'sine', 0.12); },
  bullseye(combo) {
    const base = 660 + Math.min(combo, 8) * 60;
    tone(base, base, 0.14, 'triangle', 0.22);
    tone(base * 1.5, base * 1.5, 0.2, 'triangle', 0.2, 0.09);
    tone(base * 2, base * 2, 0.3, 'sine', 0.16, 0.18);
  },
  delivered() { tone(523, 523, 0.12, 'triangle', 0.2); tone(784, 784, 0.22, 'triangle', 0.18, 0.1); },
  missed() { tone(220, 140, 0.3, 'sawtooth', 0.07); noiseBurst(0.18, 0.1, 300); },
  thud() { noiseBurst(0.22, 0.3, 160); tone(90, 45, 0.25, 'sine', 0.3); },
  flap() { noiseBurst(0.16, 0.12, 900); noiseBurst(0.14, 0.1, 700, 0.1); },
  thermal() { tone(400, 900, 0.5, 'sine', 0.08); },
  gust() { noiseBurst(0.7, 0.14, 500); },
  pickup() { tone(880, 1320, 0.16, 'triangle', 0.16); },
  click() { tone(700, 700, 0.06, 'square', 0.06); },
  gameOver() { tone(392, 392, 0.25, 'triangle', 0.2); tone(330, 330, 0.25, 'triangle', 0.2, 0.22); tone(262, 262, 0.5, 'triangle', 0.22, 0.44); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.2, i * 0.13)); },
};
