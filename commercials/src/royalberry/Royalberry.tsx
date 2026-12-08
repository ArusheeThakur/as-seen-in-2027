import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { SPOT, SAFE, s } from '../lib/spot';
import { bezier, drift, ease, tween } from '../lib/motion';
import { Layer, Plate } from '../lib/Layer';
import { LightSweep } from '../lib/LightSweep';
import { Reveal } from '../lib/Reveal';
import { IVORY, serif, sans } from '../lib/fonts';

// Royalberry — Eau de 2027. "Two colours. Zero restraint."
// 0–2 s material tease · 2–5 s colour choreography · 5–7.2 s hero · 7.2–10 s end card, looping back to frame 0.

const A = {
  background: 'royalberry/royalberry-background.png',
  bottle: 'royalberry/royalberry-bottle.png',
  red: 'royalberry/royalberry-red-ribbon.png',
  purple: 'royalberry/royalberry-purple-ribbon.png',
  redMacro: 'royalberry/royalberry-red-macro.png',
  purpleMacro: 'royalberry/royalberry-purple-macro.png',
  sound: 'royalberry/royalberry-soundtrack.wav',
};

// Where things are in the bottle artwork (1199 × 1312 px).
const BOTTLE = {
  w: 1199,
  h: 1312,
  content: { top: 78, bottom: 1226, left: 119, right: 1080 }, // the glass and cap, without the empty margin
  label: { left: 426, right: 773, top: 623, bottom: 814 }, // the blank cream label
};
const contentH = BOTTLE.content.bottom - BOTTLE.content.top;

const T = {
  heroHeight: 0.7, // bottle (cap to base) as a share of the frame height in the hero shot
  cardScale: 0.88, // ...and relative to that on the end card (~62% of the frame)
  floor: 935, // where the base sits, in frame pixels
  // Cues (frames)
  tease: [0, s(2)],
  ribbons: [s(1.6), s(4.7)],
  bottleIn: [s(3.1), s(4.9)],
  pullback: [s(4.4), s(7.2)],
  label: [s(5.6), s(6.5)],
  sweep: [s(5.3), s(6.9)],
  toCard: [s(7.1), s(8.1)],
  loop: [s(9.55), s(9.9)], // must be finished by the last frame so frame 299 matches frame 0
} as const;

const P = (t: readonly number[]) => t as unknown as [number, number];

/** Bottle placement: drawn width from its scale, anchored so the base stays on the floor. */
function bottleAt(scale: number, x: number) {
  const width = ((SPOT.height * T.heroHeight) / contentH) * BOTTLE.w * scale;
  const k = width / BOTTLE.w;
  const baseBelowCentre = (BOTTLE.content.bottom - BOTTLE.h / 2) * k;
  return { x, y: T.floor - baseBelowCentre, width, k };
}

/** Ribbon position along its curved path, with a speed-matched motion blur. */
function ribbon(f: number, path: [[number, number], [number, number], [number, number]], rot: [number, number], scale: [number, number]) {
  const at = (fr: number) => tween(fr, P(T.ribbons), [0, 1], ease.out);
  const t = at(f);
  const [x, y] = bezier(t, ...path);
  const [px, py] = bezier(at(f - 1), ...path);
  const speed = Math.hypot(x - px, y - py);
  return {
    x: x + drift(f, 150, 8, 0.3), // once settled, a slow breath of movement
    y: y + drift(f, 300, 6),
    rotate: rot[0] + (rot[1] - rot[0]) * t + drift(f, 300, 0.6, 0.5),
    scale: scale[0] + (scale[1] - scale[0]) * t,
    blur: Math.min(9, speed * 0.16),
  };
}

export const Royalberry = () => {
  const f = useCurrentFrame();

  // ---------- 1. Material tease: macro glass, a travelling highlight, purple slides in ----------
  const macroOut = tween(f, [s(2.0), s(2.8)], [1, 0]);
  const macroPush = tween(f, [0, s(2.8)], [1.12, 1.2], ease.linear);
  const purpleEdge = tween(f, [s(0.5), s(2.0)], [125, 22], ease.inOut); // diagonal mask edge, %
  const purpleX = tween(f, [s(0.5), s(2.0)], [180, 0], ease.out);
  const highlight = tween(f, [s(0.2), s(1.8)], [0, 1], ease.inOut);

  // ---------- 2. Colour choreography: ribbons cross in opposite directions, then part ----------
  // Red comes in from the upper right and settles low across the front (foreground parallax).
  const red = ribbon(f, [[2350, 330], [880, 320], [600, 1000]], [-14, -5], [1.15, 0.95]);
  // Purple comes in from the lower left and settles high behind the bottle.
  const purple = ribbon(f, [[-1150, 860], [420, 900], [1010, 230]], [10, 9], [1.1, 0.92]);
  const purpleLift = tween(f, P(T.toCard), [0, -60]); // clears the headline on the end card

  // ---------- 3. Hero: the bottle emerges, a slow pullback, light across glass and cap ----------
  const appear = tween(f, P(T.bottleIn), [0, 1], ease.out);
  const pull = tween(f, P(T.pullback), [1.1, 1], ease.inOut);
  // ---------- 4. End card: bottle steps right, type on the left ----------
  const card = tween(f, P(T.toCard), [0, 1], ease.inOut);
  const scale = pull * (1 + (T.cardScale - 1) * card) * (1.06 - 0.06 * appear);
  const bottle = bottleAt(scale, SPOT.width / 2 + 290 * card);
  const bgScale = tween(f, [s(2), s(8)], [1.07, 1], ease.inOut);
  const bgX = -30 * card; // the room drifts the other way: parallax

  // ---------- loop: a red ribbon wipes across and the opening macro returns ----------
  const wipe = tween(f, P(T.loop), [0, 1], ease.inOut);
  const backToMacro = tween(f, [T.loop[0] + 2, T.loop[1] - 1], [0, 1], ease.inOut);

  const label = tween(f, P(T.label), [0, 1], ease.out);
  const lw = BOTTLE.label;

  return (
    <AbsoluteFill style={{ backgroundColor: '#2a0618', overflow: 'hidden' }}>
      <Audio src={staticFile(A.sound)} />

      {/* Room */}
      <Plate src={A.background} scale={bgScale} x={bgX} />
      {/* Warm golden bloom behind the bottle: the "subtle golden reflections" */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 34% 40% at ${(bottle.x / SPOT.width) * 100}% 52%, rgba(255,186,120,0.22), rgba(255,186,120,0) 70%)`,
          mixBlendMode: 'screen',
          opacity: appear,
        }}
      />

      {/* Purple ribbon: behind the bottle */}
      <Layer src={A.purple} width={1750} {...purple} y={purple.y + purpleLift} opacity={tween(f, [s(1.6), s(2.2)], [0, 1])} />

      {/* Bottle: contact shadow, reflection on the floor, then the bottle itself */}
      <AbsoluteFill style={{ opacity: appear }}>
        <div
          style={{
            position: 'absolute',
            left: bottle.x - 300 * bottle.k * 1.6,
            top: T.floor - 26 * bottle.k * 1.6,
            width: 600 * bottle.k * 1.6,
            height: 52 * bottle.k * 1.6,
            background: 'radial-gradient(ellipse at center, rgba(12,0,8,0.75), rgba(12,0,8,0) 70%)',
          }}
        />
        <Layer
          src={A.bottle}
          x={bottle.x}
          y={T.floor + (BOTTLE.content.bottom - BOTTLE.h / 2) * bottle.k}
          width={bottle.width}
          flipY
          opacity={0.16}
          blur={3}
          style={{
            WebkitMaskImage: 'linear-gradient(to top, #000 0%, transparent 28%)',
            maskImage: 'linear-gradient(to top, #000 0%, transparent 28%)',
          }}
        />
        <Layer src={A.bottle} x={bottle.x} y={bottle.y} width={bottle.width} blur={(1 - appear) * 14}>
          {/* Printed label, inked into the cream so it takes the glass's light */}
          <div
            style={{
              position: 'absolute',
              left: `${(lw.left / BOTTLE.w) * 100}%`,
              width: `${((lw.right - lw.left) / BOTTLE.w) * 100}%`,
              top: `${(lw.top / BOTTLE.h) * 100}%`,
              height: `${((lw.bottom - lw.top) / BOTTLE.h) * 100}%`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#3b0d27',
              mixBlendMode: 'multiply',
              opacity: label,
            }}
          >
            <div style={{ fontFamily: serif, fontWeight: 500, fontSize: bottle.width * 0.0265, letterSpacing: `${0.12 + 0.06 * label}em`, marginRight: '-0.18em' }}>ROYALBERRY</div>
            <div style={{ width: bottle.width * 0.07 * label, height: Math.max(1, bottle.width * 0.0013), background: '#8a6a32', margin: `${bottle.width * 0.009}px 0` }} />
            <div style={{ fontFamily: sans, fontSize: bottle.width * 0.0115, letterSpacing: '0.42em', marginRight: '-0.42em' }}>EAU DE 2027</div>
          </div>
          <LightSweep mask={A.bottle} progress={tween(f, P(T.sweep), [0, 1], ease.inOut)} strength={0.5} />
          <LightSweep mask={A.bottle} progress={tween(f, [s(8.3), s(9.5)], [0, 1], ease.inOut)} strength={0.28} angle={100} />
        </Layer>
      </AbsoluteFill>

      {/* Red ribbon: in front, slightly soft (foreground depth) */}
      <Layer src={A.red} width={1650} {...red} blur={red.blur + 1.2} opacity={tween(f, [s(1.6), s(2.2)], [0, 1])} />

      {/* End card type, inside the safe area on the left */}
      <AbsoluteFill style={{ left: SAFE.left + 18, top: 0, width: 600, justifyContent: 'center', color: IVORY, fontFamily: serif, opacity: 1 - wipe }}>
        <div style={{ transform: 'translateY(-40px)' }}>
          <Reveal frame={f} start={s(7.4)} duration={s(0.95)} tracking={[0.2, 0.1]} style={{ fontSize: 70, fontWeight: 400, lineHeight: 1 }}>
            ROYALBERRY
          </Reveal>
          <div style={{ height: 1.5, width: 170 * tween(f, [s(7.75), s(8.45)], [0, 1], ease.out), background: 'linear-gradient(90deg, #c9a45e, rgba(201,164,94,0))', margin: '30px 0 30px 2px' }} />
          <Reveal frame={f} start={s(7.9)} duration={s(0.8)} tracking={[0.06, 0.015]} style={{ fontSize: 50, fontStyle: 'italic', lineHeight: 1.22 }}>
            Two colours.
          </Reveal>
          <Reveal frame={f} start={s(8.15)} duration={s(0.8)} tracking={[0.06, 0.015]} style={{ fontSize: 50, fontStyle: 'italic', lineHeight: 1.22 }}>
            Zero restraint.
          </Reveal>
          <Reveal frame={f} start={s(8.45)} duration={s(0.6)} tracking={[0.55, 0.42]} rise={6} style={{ fontFamily: sans, fontSize: 17, marginTop: 34, color: 'rgba(243,232,210,0.72)' }}>
            EAU DE 2027
          </Reveal>
        </div>
      </AbsoluteFill>

      {/* Macros: the opening tease, and its return at the loop point */}
      <AbsoluteFill style={{ opacity: Math.max(macroOut, backToMacro) }}>
        <Plate src={A.redMacro} scale={f < T.loop[0] ? macroPush : 1.12} />
        <AbsoluteFill
          style={{
            opacity: f < T.loop[0] ? 1 : 0,
            WebkitMaskImage: `linear-gradient(112deg, transparent ${purpleEdge - 18}%, #000 ${purpleEdge}%)`,
            maskImage: `linear-gradient(112deg, transparent ${purpleEdge - 18}%, #000 ${purpleEdge}%)`,
          }}
        >
          <Plate src={A.purpleMacro} scale={1.14} x={purpleX} />
        </AbsoluteFill>
        {/* Soft highlight travelling diagonally across the glass */}
        <AbsoluteFill
          style={{
            background: `linear-gradient(125deg, rgba(255,226,214,0) ${highlight * 160 - 40}%, rgba(255,226,214,0.34) ${highlight * 160 - 22}%, rgba(255,226,214,0) ${highlight * 160 - 4}%)`,
            mixBlendMode: 'screen',
            opacity: f < T.loop[0] ? 1 : 0,
          }}
        />
      </AbsoluteFill>

      {/* Loop wipe: a red ribbon sweeps up and across, uncovering the opening macro */}
      {f >= T.loop[0] && (
        <Layer src={A.red} width={3400} x={-1750 + wipe * 4900} y={1350 - wipe * 1550} rotate={-24} blur={10} />
      )}

      {/* Gentle vignette to hold the eye in the middle (no CRT effects: the TV adds those) */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 60%, rgba(14,0,8,0.38) 100%)' }} />
    </AbsoluteFill>
  );
};
