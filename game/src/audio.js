// Tidebound Abyss — synthesized WebAudio sound effects. No audio files.
// The context is created lazily on the first user gesture (browser policy).

let ctx = null;
let master = null;
export let muted = false;

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return true;
}

// A slow, deep pad: two detuned sines through a lowpass, breathing gain.
function startAmbience() {
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
  for (const f of [55, 82.5, 110.3]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    o.connect(filter); o.start();
  }
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain); lfo.start();
  filter.connect(gain); gain.connect(master);
}

function tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol = 0.2, freq = 800, delay = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.15, 440); },
  card() { noise(0.12, 0.12, 1800); tone(520, 0.1, 'triangle', 0.1, 780); },
  slash() { noise(0.16, 0.28, 2400); tone(300, 0.14, 'sawtooth', 0.08, 90); },
  hit() { noise(0.18, 0.3, 500); tone(140, 0.2, 'sine', 0.3, 60); },
  block() { tone(220, 0.16, 'square', 0.12, 180); noise(0.08, 0.1, 900); },
  hurt() { tone(200, 0.25, 'sawtooth', 0.18, 80); noise(0.2, 0.2, 400); },
  poison() { tone(880, 0.3, 'sine', 0.12, 330); tone(1174, 0.25, 'sine', 0.08, 440, 0.08); },
  heal() { tone(523, 0.35, 'sine', 0.16); tone(784, 0.45, 'sine', 0.14, null, 0.12); },
  coin() { tone(1318, 0.12, 'square', 0.08); tone(1760, 0.22, 'square', 0.08, null, 0.09); },
  power() { tone(392, 0.4, 'triangle', 0.18, 784); tone(587, 0.5, 'sine', 0.12, null, 0.1); },
  draw() { noise(0.09, 0.08, 1400); },
  turn() { tone(440, 0.15, 'triangle', 0.14, 587); },
  die() { tone(320, 0.6, 'sawtooth', 0.16, 45); noise(0.5, 0.2, 300); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'sine', 0.18, null, i * 0.2)); },
};
