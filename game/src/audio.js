// Tiny WebAudio bleeps: engine hum, drift screech, boost whoosh,
// pickup chime, spin wobble. No audio files, starts on first key.
let context = null;
let engineOsc = null;
let engineGain = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  context = new AC();
  engineOsc = context.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 60;
  engineGain = context.createGain();
  engineGain.gain.value = 0;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  engineOsc.connect(filter).connect(engineGain).connect(context.destination);
  engineOsc.start();
  return context;
}

export function engineSound(speedRatio, drifting, boosting) {
  if (!context || !engineOsc) return;
  const t = context.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165 + (boosting ? 45 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(0.015 + speedRatio * 0.035, t, 0.08);
  if (drifting && Math.random() < 0.3) blip(900 + Math.random() * 500, 0.05, 'square', 0.012);
}

function blip(freq, seconds, type, volume) {
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume || 0.05, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start();
  osc.stop(context.currentTime + seconds);
}

export function pickupSound() { blip(880, 0.12, 'sine', 0.06); setTimeout(() => blip(1320, 0.14, 'sine', 0.06), 70); }
export function boostSound() { blip(300, 0.3, 'sawtooth', 0.05); }
export function spinSound() { blip(600, 0.4, 'triangle', 0.07); }
export function countSound(final) { blip(final ? 1046 : 523, final ? 0.4 : 0.16, 'square', 0.05); }
export function finishSound() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.07), i * 130)); }
