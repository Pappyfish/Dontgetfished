/**
 * Don'tGetFished — Pure 8-Bit Chiptune SFX Engine (Web Audio API)
 * Uses square/triangle/noise oscillators only for authentic retro sound.
 */

const Audio8Bit = (() => {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    gain.gain.setValueAtTime(vol, c.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + dur);
  }

  return {
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    isEnabled() {
      return enabled;
    },
    click() {
      tone(520, 0.05, 'square', 0.06);
    },
    splash() {
      tone(280, 0.07, 'triangle', 0.09, 0);
      tone(190, 0.09, 'triangle', 0.08, 0.06);
    },
    bite() {
      tone(660, 0.06, 'square', 0.09, 0);
      tone(880, 0.09, 'square', 0.09, 0.07);
    },
    catchWin() {
      tone(523, 0.08, 'square', 0.08, 0);
      tone(659, 0.08, 'square', 0.08, 0.08);
      tone(784, 0.14, 'square', 0.09, 0.16);
    },
    fail() {
      tone(220, 0.12, 'sawtooth', 0.09, 0);
      tone(150, 0.22, 'sawtooth', 0.09, 0.12);
    },
    knock() {
      tone(140, 0.06, 'triangle', 0.14, 0);
      tone(140, 0.06, 'triangle', 0.14, 0.14);
      tone(140, 0.06, 'triangle', 0.14, 0.28);
    },
    siren() {
      tone(620, 0.16, 'square', 0.08, 0);
      tone(440, 0.16, 'square', 0.08, 0.18);
      tone(620, 0.16, 'square', 0.08, 0.36);
    },
    hide() {
      tone(340, 0.05, 'square', 0.07, 0);
      tone(480, 0.06, 'square', 0.07, 0.05);
    },
    coins() {
      tone(988, 0.06, 'square', 0.07, 0);
      tone(1319, 0.12, 'square', 0.08, 0.06);
    },
    cook() {
      tone(400, 0.07, 'triangle', 0.08, 0);
      tone(520, 0.07, 'triangle', 0.08, 0.08);
      tone(640, 0.1, 'triangle', 0.08, 0.16);
    },
    gurgle() {
      tone(170, 0.09, 'sawtooth', 0.1, 0);
      tone(125, 0.11, 'sawtooth', 0.1, 0.09);
      tone(95, 0.25, 'sawtooth', 0.11, 0.2);
    },
    shotgun() {
      tone(150, 0.08, 'sawtooth', 0.16, 0);
      tone(85, 0.14, 'square', 0.14, 0.04);
      tone(55, 0.22, 'triangle', 0.15, 0.08);
    },
    giantHook() {
      tone(90, 0.18, 'sawtooth', 0.14, 0);
      tone(65, 0.28, 'square', 0.13, 0.15);
      tone(440, 0.12, 'square', 0.1, 0.35);
    }
  };
})();
