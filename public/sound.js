// Tiny synthesized sound effects (Web Audio API) — no audio files needed.
(function () {
  let ctx = null;
  let muted = localStorage.getItem('trivia:muted') === '1';

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, { type = 'sine', vol = 0.18, slideTo = null } = {}) {
    const c = ac();
    if (!c || muted) return;
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const sfx = {
    tick() { tone(1200, 0, 0.06, { type: 'square', vol: 0.06 }); },
    tap() { tone(520, 0, 0.08, { type: 'triangle', vol: 0.15 }); },
    join() { tone(660, 0, 0.09, { type: 'triangle' }); tone(990, 0.08, 0.12, { type: 'triangle' }); },
    correct() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.18, { type: 'triangle', vol: 0.2 })); },
    wrong() { tone(220, 0, 0.35, { type: 'sawtooth', vol: 0.12, slideTo: 110 }); },
    timeUp() { tone(440, 0, 0.15, { type: 'square', vol: 0.08 }); tone(330, 0.15, 0.25, { type: 'square', vol: 0.08 }); },
    whoosh() { tone(300, 0, 0.25, { type: 'sine', vol: 0.1, slideTo: 900 }); },
    fanfare() {
      const notes = [523, 523, 523, 659, 784, 659, 784, 1047];
      const times = [0, 0.12, 0.24, 0.36, 0.6, 0.78, 0.9, 1.1];
      notes.forEach((f, i) => tone(f, times[i], i === notes.length - 1 ? 0.6 : 0.16, { type: 'triangle', vol: 0.2 }));
    },
  };

  window.Sound = {
    play(name) { try { sfx[name] && sfx[name](); } catch (e) { /* ignore audio errors */ } },
    unlock() { ac(); },
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      localStorage.setItem('trivia:muted', muted ? '1' : '0');
      if (!muted) sfx.tap();
      return muted;
    },
  };
})();
