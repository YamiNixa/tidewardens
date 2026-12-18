// Tiny WebAudio synth: every sound is an oscillator, no audio files.
// Each element has its own pitch family so a chain literally rises in tone.

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(frequency, seconds, shape, volume, delaySeconds) {
  if (muted) return;
  const context = ensureContext();
  if (!context) return;
  const start = context.currentTime + (delaySeconds || 0);
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

const ELEMENT_PITCH = { ember: 392, tide: 330, gale: 494, bloom: 440 };

export function playCardSound(element, chainLength) {
  const base = ELEMENT_PITCH[element] || 392;
  const lift = Math.pow(2, Math.min(6, chainLength - 1) / 6);
  tone(base * lift, 0.22, 'triangle', 0.16, 0);
  tone(base * lift * 1.5, 0.3, 'sine', 0.1, 0.05);
}

export function playHitSound(big) {
  tone(big ? 110 : 160, 0.28, 'sawtooth', 0.12, 0);
  tone(72, 0.34, 'sine', 0.18, 0);
}

export function playShieldSound() {
  tone(660, 0.24, 'sine', 0.12, 0);
  tone(880, 0.32, 'sine', 0.1, 0.07);
}

export function playHealSound() {
  tone(523, 0.3, 'sine', 0.11, 0);
  tone(659, 0.34, 'sine', 0.11, 0.09);
  tone(784, 0.42, 'sine', 0.11, 0.18);
}

export function playDealSound() {
  tone(240, 0.09, 'triangle', 0.07, 0);
  tone(300, 0.09, 'triangle', 0.07, 0.07);
}

export function playWinFanfare() {
  [392, 494, 587, 784, 988].forEach((note, index) => {
    tone(note, 0.55, 'triangle', 0.16, index * 0.13);
  });
}

export function playLossDrone() {
  [330, 262, 196, 147].forEach((note, index) => {
    tone(note, 0.7, 'sine', 0.15, index * 0.2);
  });
}
