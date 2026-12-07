// sound-effects.js — one job: all audio, synthesized live with WebAudio.
// No sound files, no network. A tiny synth: whistle, kick thump, crowd roar.

export function createSoundEffects() {
  let ctx = null;
  let muted = false;
  let roarNodes = null;

  function ensureContext() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    const ac = ensureContext();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
    gain.gain.setValueAtTime(gainValue, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function noiseBurst(duration, gainValue, lowpass) {
    const ac = ensureContext();
    if (!ac || muted) return;
    const length = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.value = gainValue;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick() {
      noiseBurst(0.09, 0.5, 900);
      tone(140, 0.12, 'sine', 0.5, 55);
    },
    header() {
      noiseBurst(0.07, 0.4, 1200);
      tone(180, 0.1, 'sine', 0.35, 80);
    },
    bounce() {
      tone(220, 0.06, 'sine', 0.18, 140);
    },
    whistle(blasts) {
      for (let i = 0; i < blasts; i += 1) {
        setTimeout(() => tone(2350, 0.28, 'square', 0.12), i * 340);
      }
    },
    goalCheer() {
      noiseBurst(1.6, 0.35, 2400);
      tone(523, 0.5, 'triangle', 0.12, 784);
      tone(659, 0.5, 'triangle', 0.12, 988);
    },
    click() {
      tone(880, 0.05, 'square', 0.08);
    },
  };
}
