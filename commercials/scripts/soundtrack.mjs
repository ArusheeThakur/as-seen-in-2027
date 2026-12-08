// Procedural soundtracks for the commercials. `npm run sound` writes each one
// into public/<channel>/ before rendering. Cue times match the storyboard.
import { track, bed, chime, whoosh, swell, writeWav, midi, pluck, vibe, brush, tick, click } from './lib/synth.mjs';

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

// Plaidstruck: a cheerful little jazz combo at 120 bpm (0.5 s a beat, five bars
// of 4/4 in 10 s): walking upright bass, brushes and ride, vibraphone. Clicks
// on the colourway changes, fabric whooshes on the wipes, a stab on the tagline.
// Every note's tail wraps round to 0 s, so the loop runs straight on.
function plaidstruck() {
  const t = track(10);
  const B = 0.5; // a beat
  const swing = B * (2 / 3); // the swung "and"

  // Changes: Bb6 | G7 | Cm7 | F7 | Bb6 F7 (back to the top). Walking bass, one note a beat.
  const walk = [46, 50, 53, 54, 43, 47, 50, 49, 48, 51, 55, 52, 41, 45, 48, 47, 46, 50, 41, 45];
  walk.forEach((m, i) => pluck(t, i * B, { freq: midi(m), gain: i % 4 === 0 ? 0.34 : 0.28, pan: -0.1 }));

  // Brushes on 2 and 4, ride ticks on every beat and the swung "and" of 2 and 4.
  for (let i = 0; i < 20; i++) {
    tick(t, i * B, { gain: i % 2 ? 0.05 : 0.035, seed: 40 + i });
    if (i % 2) {
      brush(t, i * B - 0.06, { gain: 0.085, seed: 60 + i });
      tick(t, i * B + swing, { gain: 0.03, seed: 80 + i });
    }
  }

  // Comping: soft vibraphone chords on 1 and the "and" of 2.
  const chords = [[62, 65, 67, 70], [59, 62, 65, 67], [63, 67, 70, 72], [57, 60, 63, 65], [62, 65, 67, 70]];
  chords.forEach((c, bar) => {
    [0, B + swing].forEach((off) => c.forEach((m, k) => vibe(t, bar * 4 * B + off, { freq: midi(m), gain: 0.022, decay: 0.5, pan: -0.4 + k * 0.25 })));
  });

  // 0.75 s: tartan opens in slats; 1.3 s: the colour bars sweep in.
  whoosh(t, 0.7, { dur: 0.7, gain: 0.12, from: -0.2, to: 0.3, low: 500, high: 3200, seed: 5 });
  whoosh(t, 1.28, { dur: 0.85, gain: 0.2, from: -0.8, to: 0.8, low: 300, high: 2800, seed: 17 });
  // 2 s: the hero lands, a little vibes figure; 2.25 s: the wordmark.
  [[79, 2.0], [77, 2.0 + swing], [74, 2.5]].forEach(([m, at]) => vibe(t, at, { freq: midi(m), gain: 0.11, decay: 0.9, pan: 0.2 }));
  // 3 s and 4 s: a clasp click as each colourway snaps in, with a vibes note.
  click(t, 3.0, { gain: 0.2, pan: -0.2 });
  vibe(t, 3.0, { freq: midi(77), gain: 0.1, decay: 0.7, pan: -0.2 });
  click(t, 4.0, { gain: 0.2, pan: 0.2, freq: 3400 });
  vibe(t, 4.0, { freq: midi(75), gain: 0.1, decay: 0.7, pan: 0.2 });
  // 5.5 s: the collection, an arpeggio up as the bags arrive.
  [[72, 5.5], [75, 5.5 + swing / 2], [79, 5.5 + swing], [81, 6.0]].forEach(([m, at], k) => vibe(t, at, { freq: midi(m), gain: 0.09, decay: 0.8, pan: -0.5 + k * 0.33 }));
  whoosh(t, 5.45, { dur: 0.6, gain: 0.08, from: -0.6, to: 0.6, low: 400, high: 2400, seed: 29 });
  // 7.25 s: bars sweep to the end card.
  whoosh(t, 7.22, { dur: 0.8, gain: 0.2, from: 0.8, to: -0.6, low: 300, high: 3000, seed: 41 });
  // 8.17 s: "Check yourself." Bb chord stab and a bell; 8.5 s: "Plain is so last year." a wink.
  [70, 74, 77, 82].forEach((m, k) => vibe(t, 8.17, { freq: midi(m), gain: 0.07, decay: 1.2, pan: -0.3 + k * 0.2 }));
  chime(t, 8.17, { freq: midi(94), gain: 0.05, decay: 0.8, pan: 0.3, partials: [1, 2.76, 5.4] });
  vibe(t, 8.5, { freq: midi(77), gain: 0.07, decay: 0.5, pan: 0.3 });
  vibe(t, 8.5 + swing, { freq: midi(82), gain: 0.08, decay: 0.9, pan: 0.3 });
  // 9.4 s: the loop wipe, and a pickup into the top.
  whoosh(t, 9.38, { dur: 0.6, gain: 0.14, from: -0.7, to: 0.7, low: 400, high: 3000, seed: 53 });
  vibe(t, 9.5, { freq: midi(77), gain: 0.06, decay: 0.4, pan: -0.2 });
  vibe(t, 9.5 + swing, { freq: midi(81), gain: 0.06, decay: 0.4, pan: 0.2 });
  return t;
}

const r = writeWav(royalberry(), 'public/royalberry/royalberry-soundtrack.wav', -4);
console.log('royalberry soundtrack written', r);
const p = writeWav(plaidstruck(), 'public/plaidstruck/plaidstruck-soundtrack.wav', -4);
console.log('plaidstruck soundtrack written', p);
