'use client';

// ─── LIGHTWEIGHT UI SOUND EFFECTS ────────────────────────────────────────────
// EDIT HERE: All sounds are synthesized on the fly with the Web Audio API —
// no audio files to download/host/license, and they work instantly on
// Vercel's static hosting. Tweak the frequencies/durations below to change
// how each interaction sounds.
//
// Browsers block audio until a real user gesture happens, so the
// AudioContext is created lazily on the first click/hover rather than at
// import time.

let audioCtx = null;
let enabled = true;

if (typeof window !== 'undefined') {
  enabled = window.localStorage.getItem('fitcheck-sound') !== 'off';
}

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Plays a short, percussive tone — a sine blip with a fast exponential
// decay so it reads as a "click" rather than a musical note.
function blip({ frequency, duration, volume, type = 'sine' }) {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

// EDIT HERE: tune these to change the character of each interaction sound.
export function playClick() {
  blip({ frequency: 620, duration: 0.09, volume: 0.05 });
}

export function playHover() {
  blip({ frequency: 1400, duration: 0.045, volume: 0.018 });
}

export function playSuccess() {
  // A quick two-note "up-chirp" for positive moments (saved, good fit, etc).
  blip({ frequency: 660, duration: 0.1, volume: 0.05 });
  if (typeof window !== 'undefined') {
    window.setTimeout(() => blip({ frequency: 990, duration: 0.14, volume: 0.05 }), 80);
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = next;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('fitcheck-sound', next ? 'on' : 'off');
  }
}
