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

// ---------- Jazz-combo voices (Plaidstruck). Each wraps its tail around the end of
// the track, so a note ringing past 10 s continues from 0 s and the loop is seamless.

/** MIDI note number to Hz. */
export const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

function put(t, i, x, p) {
  const [gl, gr] = pan(p);
  const k = ((i % t.n) + t.n) % t.n;
  t.L[k] += x * gl;
  t.R[k] += x * gr;
}

/** Plucked upright bass: a round fundamental with a quick thump and a short, woody decay. */
export function pluck(t, at, { freq = 110, gain = 0.3, decay = 0.42, pan: p = 0 } = {}) {
  const start = Math.round(at * RATE);
  const len = Math.round(decay * 6 * RATE);
  for (let i = 0; i < len; i++) {
    const time = i / RATE;
    const env = Math.min(1, time / 0.004) * Math.exp(-time / decay);
    const bend = 1 + 0.012 * Math.exp(-time / 0.03); // the string settles into pitch
    const ph = 2 * Math.PI * freq * bend * time;
    const x = (Math.sin(ph) + 0.42 * Math.sin(2 * ph) * Math.exp(-time / 0.12) + 0.2 * Math.sin(3 * ph) * Math.exp(-time / 0.06)) * env * gain;
    put(t, start + i, x, p);
  }
}

/** Vibraphone: a struck bar (fundamental plus its 4x overtone) with a soft motor tremolo. */
export function vibe(t, at, { freq = 523.3, gain = 0.12, decay = 1.1, pan: p = 0, tremolo = 5.6, depth = 0.3 } = {}) {
  const start = Math.round(at * RATE);
  const len = Math.round(decay * 5 * RATE);
  for (let i = 0; i < len; i++) {
    const time = i / RATE;
    const env = Math.min(1, time / 0.002) * Math.exp(-time / decay);
    const trem = 1 - depth * (0.5 + 0.5 * Math.sin(2 * Math.PI * tremolo * time));
    const x = (Math.sin(2 * Math.PI * freq * time) + 0.22 * Math.sin(2 * Math.PI * freq * 4 * time) * Math.exp(-time / 0.25) + 0.06 * Math.sin(2 * Math.PI * freq * 10 * time) * Math.exp(-time / 0.05)) * env * trem * gain;
    put(t, start + i, x, p);
  }
}

/** Noise through a state-variable band-pass, shaped by env(u) over dur. */
function bandNoise(t, at, dur, { gain, pan: p = 0, centre, q = 0.8, seed = 3, env }) {
  const rnd = seeded(seed);
  const start = Math.round(at * RATE);
  const len = Math.round(dur * RATE);
  let lp = 0, bp = 0;
  const fc = 2 * Math.sin((Math.PI * Math.min(centre, RATE / 6)) / RATE);
  for (let i = 0; i < len; i++) {
    const noise = rnd() * 2 - 1;
    lp += fc * bp;
    const hp = noise - lp - q * bp;
    bp += fc * hp;
    put(t, start + i, bp * env(i / len, i / RATE) * gain, p);
  }
}

/** Brush swish on the snare: a soft, airy stroke that swells and fades. */
export function brush(t, at, { dur = 0.28, gain = 0.1, pan: p = 0.15, seed = 5 } = {}) {
  bandNoise(t, at, dur, { gain, pan: p, centre: 4200, q: 1.1, seed, env: (u) => Math.sin(Math.PI * Math.pow(u, 0.6)) ** 2 });
}

/** Light ride-cymbal tick: bright, very short. */
export function tick(t, at, { gain = 0.05, pan: p = -0.25, seed = 9 } = {}) {
  bandNoise(t, at, 0.16, { gain, pan: p, centre: 7600, q: 0.5, seed, env: (u, time) => Math.min(1, time / 0.001) * Math.exp(-time / 0.035) });
}

/** A crisp clasp click: two tiny transients, a few milliseconds apart, with a little metal ring. */
export function click(t, at, { gain = 0.18, pan: p = 0, freq = 3100 } = {}) {
  [0, 0.022].forEach((off, k) => {
    bandNoise(t, at + off, 0.03, { gain: gain * (k ? 0.6 : 1), pan: p, centre: 5200, q: 0.4, seed: 31 + k, env: (u, time) => Math.exp(-time / 0.004) });
    const start = Math.round((at + off) * RATE);
    for (let i = 0; i < 0.08 * RATE; i++) {
      const time = i / RATE;
      put(t, start + i, Math.sin(2 * Math.PI * freq * time) * Math.exp(-time / 0.012) * gain * 0.35 * (k ? 0.6 : 1), p);
    }
  });
}

// ---------- Woodland voices (Moss Boss). Tails wrap round like the jazz voices.

/** A water droplet: a short sine whose pitch rises as it rings ("plip"). */
export function droplet(t, at, { freq = 1300, gain = 0.1, pan: p = 0, decay = 0.045, rise = 0.7 } = {}) {
  const start = Math.round(at * RATE);
  const len = Math.round(decay * 7 * RATE);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const time = i / RATE;
    const f = freq * (1 + rise * (1 - Math.exp(-time / 0.02)));
    ph += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, time / 0.0015) * Math.exp(-time / decay);
    put(t, start + i, Math.sin(ph) * env * gain, p);
  }
}

/**
 * A small songbird phrase: a few quick syllables, each a fast pitch sweep with
 * a flutter, at a seeded rhythm. `base` sets the voice (Hz).
 */
export function birdcall(t, at, { base = 3200, syllables = 4, gain = 0.05, pan: p = 0, seed = 3 } = {}) {
  const rnd = seeded(seed);
  let when = at;
  for (let k = 0; k < syllables; k++) {
    const dur = 0.05 + rnd() * 0.07;
    const from = base * (0.85 + rnd() * 0.3);
    const to = from * (rnd() > 0.5 ? 1.35 + rnd() * 0.3 : 0.7 + rnd() * 0.15);
    const start = Math.round(when * RATE);
    const len = Math.round(dur * RATE);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const f = from + (to - from) * Math.sin((u * Math.PI) / 2) + Math.sin(i / RATE * 2 * Math.PI * 38) * from * 0.04;
      ph += (2 * Math.PI * f) / RATE;
      const env = Math.sin(Math.PI * u) ** 1.5;
      put(t, start + i, (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * env * gain * (k === syllables - 1 ? 0.8 : 1), p);
    }
    when += dur + 0.03 + rnd() * 0.08;
  }
}

/** Leaves rustling through the whole track: band-passed noise in soft gusts that repeat over the loop. */
export function rustle(t, { gain = 0.05, seed = 13, gusts = [[1.2, 1.6], [4.0, 2.2], [7.3, 1.8]], floor = 0.18 } = {}) {
  [[-0.5, 2600, seed], [0.5, 3400, seed + 7]].forEach(([p, centre, sd]) => {
    bandNoise(t, 0, t.seconds, {
      gain,
      pan: p,
      centre,
      q: 1.2,
      seed: sd,
      env: (u, time) => {
        let e = floor;
        for (const [c, w] of gusts) {
          // distance on the loop, so a gust near the end continues at the start
          const d = Math.min(Math.abs(time - c), t.seconds - Math.abs(time - c));
          e += Math.exp(-((d / (w / 2)) ** 2)) * (0.8 + 0.2 * Math.sin(time * 23 + sd));
        }
        return e;
      },
    });
  });
}
