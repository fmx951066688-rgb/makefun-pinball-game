// Firefly Hollow — tiny synthesized sounds, no audio files.
// One file, one job: WebAudio bleeps. Everything is guarded: silence is always fine.
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  const voices = {
    bumper() { tone(180, 0.09, 'square', 0.06, 520); },
    sling() { tone(140, 0.07, 'square', 0.06, 300); },
    target() { tone(660, 0.08, 'sine', 0.07, 880); },
    rollover() { tone(520, 0.1, 'sine', 0.07, 780); },
    flipper() { tone(220, 0.04, 'square', 0.04); },
    launch() { tone(160, 0.3, 'sawtooth', 0.05, 900); },
    rampEnter() { tone(440, 0.12, 'sine', 0.06, 660); },
    ramp() {
      tone(523, 0.12, 'sine', 0.07);
      setTimeout(() => tone(659, 0.12, 'sine', 0.07), 90);
      setTimeout(() => tone(784, 0.2, 'sine', 0.08), 180);
    },
    jackpot() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.08), i * 90));
    },
    glow() {
      tone(392, 0.12, 'sine', 0.07);
      setTimeout(() => tone(587, 0.18, 'sine', 0.07), 100);
    },
    drain() { tone(320, 0.5, 'sine', 0.08, 90); },
  };

  return {
    play(name) {
      const fn = voices[name];
      if (fn) fn();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
