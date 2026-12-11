// 16-bit GBA Harvest Moon + Digimon Pendulum Chiptune Audio Synthesizer
const AudioFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.08, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() { tone(660, 0.05, 'square', 0.05); },
    till() {
      tone(160, 0.08, 'triangle', 0.11, 0, 90);
      tone(120, 0.07, 'sawtooth', 0.05, 0.03, 70);
    },
    water() {
      tone(520, 0.06, 'sine', 0.07, 0, 780);
      tone(680, 0.08, 'sine', 0.06, 0.05, 920);
    },
    plant() {
      tone(330, 0.06, 'triangle', 0.08, 0);
      tone(494, 0.08, 'triangle', 0.08, 0.05);
    },
    harvest() {
      tone(523, 0.07, 'square', 0.06, 0);
      tone(659, 0.07, 'square', 0.06, 0.06);
      tone(784, 0.08, 'square', 0.06, 0.12);
      tone(1046, 0.14, 'square', 0.07, 0.18);
    },
    build() {
      tone(220, 0.07, 'square', 0.07, 0);
      tone(330, 0.08, 'triangle', 0.09, 0.06);
      tone(440, 0.09, 'square', 0.06, 0.12);
    },
    clean() {
      tone(440, 0.05, 'sine', 0.08, 0, 880);
      tone(660, 0.08, 'triangle', 0.08, 0.05, 1100);
    },
    feed() {
      tone(392, 0.06, 'square', 0.06, 0);
      tone(494, 0.06, 'square', 0.06, 0.07);
      tone(587, 0.10, 'square', 0.06, 0.14);
    },
    pet() {
      tone(587, 0.07, 'sine', 0.08, 0);
      tone(784, 0.09, 'sine', 0.08, 0.07);
      tone(988, 0.12, 'sine', 0.07, 0.14);
    },
    poop() {
      tone(240, 0.08, 'sawtooth', 0.06, 0, 120);
      tone(140, 0.10, 'triangle', 0.08, 0.07, 80);
    },
    pendulumBeep() {
      tone(880, 0.05, 'square', 0.07, 0);
    },
    pendulumShoot() {
      tone(620, 0.12, 'square', 0.08, 0, 220);
      tone(980, 0.14, 'sawtooth', 0.06, 0.04, 340);
    },
    hatch() {
      const notes = [392, 440, 494, 587, 784];
      notes.forEach((n, i) => tone(n, 0.09, 'square', 0.06, i * 0.07));
    },
    evolve() {
      // Classic upbeat digital evolution fanfare
      const seq = [
        [523, 0.08, 0.00], [523, 0.08, 0.09], [523, 0.08, 0.18],
        [659, 0.12, 0.28], [587, 0.12, 0.42], [659, 0.12, 0.56],
        [784, 0.14, 0.70], [1046, 0.32, 0.86]
      ];
      seq.forEach(([f, d, t]) => tone(f, d, 'square', 0.075, t));
    },
    error() {
      tone(190, 0.10, 'sawtooth', 0.07, 0, 140);
    },
    coin() {
      tone(988, 0.06, 'square', 0.06, 0);
      tone(1319, 0.13, 'square', 0.06, 0.06);
    }
  };
})();
