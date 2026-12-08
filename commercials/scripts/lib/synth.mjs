// Tiny deterministic synth for commercial soundtracks: no samples, no randomness
// outside a seeded generator, so every render is identical.
import { writeFileSync } from 'node:fs';

export const RATE = 48000;

export function track(seconds) {
  const n = Math.round(seconds * RATE);
  return { L: new Float64Array(n), R: new Float64Array(n), n, seconds };
}

export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const pan = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)]; // equal-power, p in -1..1

/**
 * Sustained bed: sines whose frequencies are multiples of 1/seconds, so the
 * whole bed repeats exactly over the track and loops without a seam.
 */
export function bed(t, voices, { gain = 0.1, wobble = 0.25 } = {}) {
  const base = 1 / t.seconds;
  for (const v of voices) {
    const f = Math.round(v.freq / base) * base;
    const [gl, gr] = pan(v.pan ?? 0);
    for (let i = 0; i < t.n; i++) {
      const time = i / RATE;
      // Slow swell, also periodic over the track.
      const swell = 1 - wobble + wobble * Math.sin(2 * Math.PI * base * (v.swell ?? 1) * time + (v.phase ?? 0));
      const x = Math.sin(2 * Math.PI * f * time + (v.phase ?? 0)) * (v.amp ?? 1) * swell * gain;
      t.L[i] += x * gl;
      t.R[i] += x * gr;
    }
  }
}

/** Struck glass: inharmonic partials with fast-decaying highs. */
export function chime(t, at, { freq = 1568, gain = 0.12, decay = 1.6, pan: p = 0, partials = [1, 2.76, 5.4, 8.93], shimmer = 0.6 } = {}) {
  const [gl, gr] = pan(p);
  const start = Math.round(at * RATE);
  const len = Math.min(t.n - start, Math.round(decay * 5 * RATE));
  for (let i = 0; i < len; i++) {
    const time = i / RATE;
    const attack = Math.min(1, time / 0.003);
    let x = 0;
    partials.forEach((m, k) => {
      const d = decay / (1 + k * 1.3);
      x += Math.sin(2 * Math.PI * freq * m * time + Math.sin(2 * Math.PI * shimmer * time) * 0.4 * k) * Math.exp(-time / d) / (1 + k * 0.9);
    });
    x *= attack * gain;
    t.L[start + i] += x * gl;
    t.R[start + i] += x * gr;
  }
}

/** Soft fabric whoosh: filtered noise whose band sweeps up then down, panned across. */
export function whoosh(t, at, { dur = 1.1, gain = 0.18, from = -0.7, to = 0.7, low = 300, high = 2400, seed = 7 } = {}) {
  const rnd = seeded(seed);
  const start = Math.round(at * RATE);
  const len = Math.min(t.n - start, Math.round(dur * RATE));
  let lp = 0, bp = 0; // state-variable filter
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const env = Math.sin(Math.PI * Math.pow(u, 0.8)) ** 2;
    const cutoff = low + (high - low) * Math.sin(Math.PI * u);
    const fc = 2 * Math.sin((Math.PI * cutoff) / RATE);
    const q = 0.7;
    const noise = rnd() * 2 - 1;
    lp += fc * bp;
    const hp = noise - lp - q * bp;
    bp += fc * hp;
    const x = bp * env * gain;
    const [gl, gr] = pan(from + (to - from) * u);
    t.L[start + i] += x * gl;
    t.R[start + i] += x * gr;
  }
}

/** Warm low cinematic note: a soft-attack fundamental with octave and fifth, long decay. */
export function swell(t, at, { freq = 55, gain = 0.3, attack = 0.5, decay = 1.4, dur = 4 } = {}) {
  const start = Math.round(at * RATE);
  const len = Math.min(t.n - start, Math.round(dur * RATE));
  for (let i = 0; i < len; i++) {
    const time = i / RATE;
    const env = Math.min(1, time / attack) ** 2 * Math.exp(-Math.max(0, time - attack) / decay);
    const x = (Math.sin(2 * Math.PI * freq * time) + 0.45 * Math.sin(2 * Math.PI * freq * 2 * time) + 0.18 * Math.sin(2 * Math.PI * freq * 3 * time + 0.5)) * env * gain;
    t.L[start + i] += x;
    t.R[start + i] += x;
  }
}

/** Normalise to a peak (dBFS) and write a 16-bit stereo WAV. */
export function writeWav(t, path, peakDb = -3) {
  let peak = 0;
  for (let i = 0; i < t.n; i++) peak = Math.max(peak, Math.abs(t.L[i]), Math.abs(t.R[i]));
  const k = peak ? Math.pow(10, peakDb / 20) / peak : 1;
  const buf = Buffer.alloc(44 + t.n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + t.n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(t.n * 4, 40);
  for (let i = 0; i < t.n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, t.L[i] * k)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, t.R[i] * k)) * 32767), 46 + i * 4);
  }
  writeFileSync(path, buf);
  return { peak, scale: k };
}
