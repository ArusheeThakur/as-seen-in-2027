// Procedural soundtracks for the commercials. `npm run sound` writes each one
// into public/<channel>/ before rendering. Cue times match the storyboard.
import { track, bed, chime, whoosh, swell, writeWav } from './lib/synth.mjs';

function royalberry() {
  const t = track(10);
  // Atmospheric bed: a soft D-major-ninth haze, slowly breathing, seamless at the loop.
  bed(t, [
    { freq: 73.4, amp: 0.9, pan: 0 }, // D2
    { freq: 110, amp: 0.55, pan: -0.3, swell: 1, phase: 1 }, // A2
    { freq: 146.8, amp: 0.4, pan: 0.3, swell: 2, phase: 2 }, // D3
    { freq: 185, amp: 0.25, pan: -0.5, swell: 1, phase: 3 }, // F#3
    { freq: 329.6, amp: 0.12, pan: 0.6, swell: 3, phase: 0.5 }, // E4
    { freq: 440.1, amp: 0.07, pan: -0.6, swell: 2, phase: 4 }, // A4 shimmer, a hair detuned
  ], { gain: 0.09, wobble: 0.3 });
  // 0–2 s: delicate glass chime as the macro appears, an answering one as purple slides in.
  chime(t, 0.25, { freq: 1567.9, gain: 0.1, decay: 1.4, pan: -0.3 });
  chime(t, 1.15, { freq: 2349.3, gain: 0.06, decay: 1.1, pan: 0.4 });
  // 2–5 s: fabric whooshes as the ribbons cross (red from the right, purple from the left).
  whoosh(t, 1.75, { dur: 1.5, gain: 0.22, from: 0.8, to: -0.4, low: 250, high: 1900, seed: 11 });
  whoosh(t, 2.05, { dur: 1.6, gain: 0.18, from: -0.8, to: 0.5, low: 350, high: 2600, seed: 23 });
  // 5 s: warm low note under the hero reveal.
  swell(t, 4.7, { freq: 73.4, gain: 0.34, attack: 0.6, decay: 1.2, dur: 4.6 });
  chime(t, 5.35, { freq: 1174.7, gain: 0.04, decay: 2, pan: 0.2 }); // the light catching the glass
  // 8.3 s: a final subtle chime with the tagline, faded out before the loop.
  chime(t, 8.25, { freq: 1567.9, gain: 0.07, decay: 0.9, pan: -0.1, partials: [1, 2.76, 5.4] });
  chime(t, 8.45, { freq: 2093, gain: 0.045, decay: 0.8, pan: 0.25, partials: [1, 2.76, 5.4] });
  return t;
}

const r = writeWav(royalberry(), 'public/royalberry/royalberry-soundtrack.wav', -4);
console.log('royalberry soundtrack written', r);
