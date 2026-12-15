/**
 * Original background loop for the marketing videos, synthesised from code so
 * there are no licensing questions. 124 BPM house groove in A minor (8A),
 * 8 bars (about 15.5s): Am, F, C, G. Deterministic: same file every run.
 *
 *   node marketing/video/music.js [out.wav]
 */
const fs = require('fs');
const path = require('path');

const SR = 44100;
const BPM = 124;
const BEAT = 60 / BPM;
const BARS = 8;
const LEN = Math.ceil(BARS * 4 * BEAT * SR);

// Chords, two bars each: bass root and pad notes (Hz).
const CHORDS = [
  { bass: 110.0, pad: [220.0, 261.63, 329.63] }, // Am
  { bass: 87.31, pad: [174.61, 220.0, 261.63] }, // F
  { bass: 130.81, pad: [261.63, 329.63, 392.0] }, // C
  { bass: 98.0, pad: [196.0, 246.94, 293.66] }, // G
];
const chordAt = (t) => CHORDS[Math.floor(t / (BEAT * 8)) % CHORDS.length];

let seed = 0x2f86ff;
const noise = () => {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return ((seed >>> 0) / 4294967296) * 2 - 1;
};
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));
const lpCoef = (fc) => 1 - Math.exp((-2 * Math.PI * fc) / SR);

function render() {
  const L = new Float32Array(LEN);
  const R = new Float32Array(LEN);
  const add = (i, l, r = l) => { if (i >= 0 && i < LEN) { L[i] += l; R[i] += r; } };

  const beats = BARS * 4;
  for (let b = 0; b < beats; b++) {
    const t0 = b * BEAT;
    const i0 = Math.round(t0 * SR);

    // Kick: pitch sweep with a click so it reads on phone speakers.
    let ph = 0;
    for (let n = 0; n < 0.32 * SR; n++) {
      const t = n / SR;
      const f = 48 + 110 * Math.exp(-t * 28);
      ph += f / SR;
      const body = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 7.5);
      const click = n < 120 ? noise() * 0.25 * (1 - n / 120) : 0;
      add(i0 + n, 0.95 * body + click);
    }

    // Clap on 2 and 4.
    if (b % 2 === 1) {
      let y = 0;
      for (let n = 0; n < 0.18 * SR; n++) {
        const t = n / SR;
        const env = Math.exp(-t * 22) * (t < 0.012 ? 0.6 : 1);
        const x = noise();
        y += lpCoef(2400) * (x - y);
        add(i0 + n, 0.22 * env * y, 0.2 * env * y);
      }
    }

    // Open hat on the offbeat, closed hats on 16ths.
    for (let s = 0; s < 4; s++) {
      const iS = i0 + Math.round((s * BEAT * SR) / 4);
      const open = s === 2;
      const dur = open ? 0.12 : 0.03;
      let prev = 0;
      for (let n = 0; n < dur * SR; n++) {
        const x = noise();
        const hpX = x - prev; prev = x; // crude high-pass
        const env = Math.exp(-(n / SR) * (open ? 30 : 120));
        const g = open ? 0.11 : 0.035;
        add(iS + n, g * env * hpX * 0.8, g * env * hpX);
      }
    }

    // Bass on the offbeat 8th and the last 16th.
    for (const off of [0.5, 0.75]) {
      const iB = i0 + Math.round(off * BEAT * SR);
      const f = chordAt(t0 + off * BEAT).bass;
      let y = 0, p = 0;
      const dur = off === 0.5 ? 0.2 : 0.1;
      for (let n = 0; n < dur * SR; n++) {
        const t = n / SR;
        p += f / SR;
        const x = 0.6 * saw(p) + 0.4 * Math.sin(2 * Math.PI * p);
        y += lpCoef(500 + 900 * Math.exp(-t * 25)) * (x - y);
        const env = Math.min(1, t * 400) * Math.exp(-t * 9);
        add(iB + n, 0.3 * env * y);
      }
    }
  }

  // Pad: detuned saws, filtered, ducked by the kick.
  {
    const phases = new Float64Array(18);
    let yl = 0, yr = 0;
    for (let n = 0; n < LEN; n++) {
      const t = n / SR;
      const ch = chordAt(t);
      let l = 0, r = 0;
      ch.pad.forEach((f, k) => {
        for (let d = 0; d < 3; d++) {
          const idx = k * 3 + d;
          const det = [0.996, 1, 1.004][d];
          phases[idx] += (f * det) / SR;
          const v = saw(phases[idx]);
          if (d === 0) l += v; else if (d === 2) r += v; else { l += v * 0.5; r += v * 0.5; }
        }
      });
      const cut = lpCoef(900 + 500 * Math.sin(2 * Math.PI * t / (BEAT * 16)));
      yl += cut * (l - yl); yr += cut * (r - yr);
      const sinceBeat = (t % BEAT);
      const duck = 1 - 0.75 * Math.exp(-sinceBeat / 0.11);
      const fadeIn = Math.min(1, t / 1.5);
      add(n, 0.035 * yl * duck * fadeIn, 0.035 * yr * duck * fadeIn);
    }
  }

  // Pluck arpeggio from bar 3: chord tones an octave up, 16ths.
  for (let s = 2 * 16; s < BARS * 16; s++) {
    if (s % 16 === 0 || s % 4 === 3) continue; // leave space
    const t0 = (s * BEAT) / 4;
    const notes = chordAt(t0).pad;
    const f = notes[s % 3] * 2;
    const i0 = Math.round(t0 * SR);
    let p = 0, y = 0;
    for (let n = 0; n < 0.16 * SR; n++) {
      const t = n / SR;
      p += f / SR;
      y += lpCoef(2500 * Math.exp(-t * 18) + 300) * (saw(p) - y);
      const env = Math.exp(-t * 20);
      const pan = s % 2 ? 0.7 : 1;
      add(i0 + n, 0.06 * env * y * pan, 0.06 * env * y * (1.7 - pan));
      // Simple dotted-8th echo.
      const echo = i0 + n + Math.round(0.75 * BEAT * SR);
      add(echo, 0.02 * env * y * (1.7 - pan), 0.02 * env * y * pan);
    }
  }

  // Master: gentle saturation, normalise to -1 dBFS, 1s fade out.
  let peak = 0;
  for (let n = 0; n < LEN; n++) {
    L[n] = Math.tanh(L[n] * 1.1); R[n] = Math.tanh(R[n] * 1.1);
    peak = Math.max(peak, Math.abs(L[n]), Math.abs(R[n]));
  }
  const gain = 0.89 / peak;
  const fadeStart = LEN - SR;
  for (let n = 0; n < LEN; n++) {
    const f = n > fadeStart ? (LEN - n) / SR : 1;
    L[n] *= gain * f; R[n] *= gain * f;
  }
  return [L, R];
}

function wav([L, R]) {
  const buf = Buffer.alloc(44 + LEN * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + LEN * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(LEN * 4, 40);
  for (let n = 0; n < LEN; n++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[n])) * 32767), 44 + n * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[n])) * 32767), 46 + n * 4);
  }
  return buf;
}

function makeMusic(out) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, wav(render()));
  return out;
}

module.exports = { makeMusic };

if (require.main === module) {
  const out = process.argv[2] || path.join(__dirname, 'out', 'music.wav');
  console.log('wrote', makeMusic(out));
}
