// Sound, synthesised with WebAudio and nothing else: no audio files, no network. Every
// call is guarded, so a browser without audio (or with it blocked) plays silently instead
// of throwing. The context is created on the first user gesture, never before.

let context = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

/** Unlock audio from a user gesture (key press or click). Safe to call any time. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx !== null && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function blip(frequency, duration, type, volume, when) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + when);
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + duration);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

/** The turkey's gobble: two quick low clucks. */
export function playGobble() {
  blip(220, 0.09, 'square', 0.08, 0);
  blip(180, 0.12, 'square', 0.08, 0.11);
}

/** Corn picked up: a bright rising chirp. */
export function playPickup() {
  blip(660, 0.08, 'sine', 0.1, 0);
  blip(990, 0.12, 'sine', 0.1, 0.07);
}

/** Hurt: a dull low thud. */
export function playHit() {
  blip(140, 0.2, 'sawtooth', 0.12, 0);
}

/** Escaped: a little rising fanfare. */
export function playEscaped() {
  blip(523, 0.14, 'triangle', 0.12, 0);
  blip(659, 0.14, 'triangle', 0.12, 0.14);
  blip(784, 0.22, 'triangle', 0.12, 0.28);
}

/** Caught: a short falling phrase. */
export function playCaught() {
  blip(392, 0.18, 'triangle', 0.12, 0);
  blip(311, 0.18, 'triangle', 0.12, 0.18);
  blip(233, 0.3, 'triangle', 0.12, 0.36);
}
