// Small WebAudio bleeps, synthesized in code: no audio files, no network.
// The context starts on the first user gesture, as browsers require.

import { MUTE_KEY } from './config.js';

export function createAudio() {
  let context = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (context === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) context = new AC();
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, start, length, type, gainValue) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + length);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        // Storage may be off; the mute then lasts this visit only.
      }
      return muted;
    },
    type() {
      tone(660, 0, 0.05, 'square', 0.03);
    },
    good(echoes) {
      tone(523, 0, 0.09, 'triangle', 0.08);
      tone(659, 0.07, 0.09, 'triangle', 0.08);
      tone(784, 0.14, 0.12, 'triangle', 0.08);
      if (echoes >= 3) tone(1047, 0.22, 0.16, 'triangle', 0.09);
    },
    bad() {
      tone(160, 0, 0.16, 'sawtooth', 0.05);
    },
    tick() {
      tone(980, 0, 0.04, 'square', 0.03);
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.18, 'triangle', 0.09));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.08));
    },
  };
}
