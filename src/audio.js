// Small synth sound effects (Web Audio) - works offline, no audio files.

let ctx = null;

function tone(freq, dur, opts = {}) {
  if (!ctx) return;
  const { type = "sine", vol = 0.2, when = 0, endFreq = null } = opts;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

export const sfx = {
  init() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume();
    } catch {
      // Audio is optional.
    }
  },

  pop() {
    tone(520, 0.09, { type: "triangle", vol: 0.14 });
    tone(780, 0.07, { type: "triangle", vol: 0.08, when: 0.04 });
  },

  tick() {
    tone(920, 0.05, { type: "square", vol: 0.06 });
  },

  correct() {
    tone(523, 0.12, { type: "triangle", vol: 0.2 });
    tone(659, 0.12, { type: "triangle", vol: 0.2, when: 0.09 });
    tone(784, 0.14, { type: "triangle", vol: 0.2, when: 0.18 });
    tone(1046, 0.24, { type: "triangle", vol: 0.22, when: 0.27 });
  },

  streak() {
    tone(1318, 0.08, { type: "square", vol: 0.1, when: 0.42 });
    tone(1568, 0.12, { type: "square", vol: 0.1, when: 0.5 });
  },

  wrong() {
    tone(240, 0.22, { type: "sawtooth", vol: 0.14, endFreq: 130 });
    tone(180, 0.26, { type: "sawtooth", vol: 0.1, when: 0.12, endFreq: 100 });
  },

  gateOpen() {
    tone(280, 0.35, { type: "sine", vol: 0.16, endFreq: 920 });
    tone(784, 0.12, { type: "triangle", vol: 0.16, when: 0.28 });
    tone(988, 0.16, { type: "triangle", vol: 0.16, when: 0.36 });
    tone(1318, 0.22, { type: "triangle", vol: 0.18, when: 0.44 });
  },

  whoosh() {
    tone(180, 0.22, { type: "sine", vol: 0.16, endFreq: 620 });
  },

  coin() {
    tone(988, 0.07, { type: "square", vol: 0.09 });
    tone(1319, 0.12, { type: "square", vol: 0.09, when: 0.06 });
  },

  win() {
    const notes = [523, 659, 784, 1046, 1318, 1568];
    notes.forEach((f, i) => tone(f, 0.22, { type: "triangle", vol: 0.2, when: i * 0.13 }));
    tone(1046, 0.5, { type: "triangle", vol: 0.16, when: 0.8 });
    tone(1318, 0.5, { type: "triangle", vol: 0.16, when: 0.8 });
    tone(1568, 0.6, { type: "triangle", vol: 0.18, when: 0.8 });
  },
};
