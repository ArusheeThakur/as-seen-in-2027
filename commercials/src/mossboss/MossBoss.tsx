import type { CSSProperties } from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { SPOT, SAFE, s } from '../lib/spot';
import { drift, ease, tween } from '../lib/motion';
import { Plate } from '../lib/Layer';
import { LightSweep } from '../lib/LightSweep';
import { Pop } from '../lib/Pop';
import { display, label } from '../lib/fonts';

// Moss Boss — The Little Wild, 2027 Collection. "Touch grass. Upgrade to moss."
// A miniature nature documentary that turns out to be a product shot:
// 0–2 s moss macro · 2–5 s the woodland · 5–8 s it's inside a terrarium · 8–10 s end card,
// then a push into the moss that lands exactly on frame 0.

const A = {
  macro: 'mossboss/mossboss-macro.jpg',
  landscape: 'mossboss/mossboss-landscape.jpg',
  terrarium: 'mossboss/mossboss-terrarium.png',
  mushrooms: 'mossboss/mossboss-mushrooms.png',
  fern: 'mossboss/mossboss-fern.png',
  background: 'mossboss/mossboss-background.jpg',
  sound: 'mossboss/mossboss-soundtrack.wav',
};

const C = {
  cream: '#EAE8CE',
  sage: '#B8C99B',
  forest: '#1d2a17',
};

// The terrarium cut-out (1448 × 1086): content from y 9 (knob) to 1073 (base),
// the glass interior spans x 335–1105, y 150–885.
const TERRA = { w: 1448, h: 1086, top: 9, bottom: 1073, dome: { x0: 335, x1: 1105, y0: 150, y1: 885 }, moss: [560, 760] as const };

const T = {
  floor: 1000, // where the terrarium's base sits on the table, frame pixels
  toLandscape: [s(1.55), s(2.35)],
  caption: [s(3.0), s(4.6)],
  pullback: [s(4.45), s(5.45)], // the woodland shrinks into the jar
  intoJar: [s(5.2), s(5.75)], // ...and dissolves into the terrarium's own planting
  toCard: [s(7.4), s(8.25)],
  loop: [s(9.3), s(9.93)], // finished before the last frame, so frame 299 matches frame 0
} as const;

const P = (t: readonly number[]) => t as unknown as [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Terrarium placement: base on `floor`, centred on x, content `share` of the frame height. */
function terraAt(share: number, x: number, floor: number = T.floor) {
  const k = (SPOT.height * share) / (TERRA.bottom - TERRA.top);
  const left = x - (TERRA.w / 2) * k;
  const top = floor - TERRA.bottom * k;
  const d = TERRA.dome;
  return { k, left, top, width: TERRA.w * k, height: TERRA.h * k, floor, x, dome: { x: left + d.x0 * k, y: top + d.y0 * k, w: (d.x1 - d.x0) * k, h: (d.y1 - d.y0) * k } };
}
type Placed = ReturnType<typeof terraAt>;

const Terrarium = ({ at, sweep }: { at: Placed; sweep?: number }) => (
  <>
    {/* Contact shadow on the table, a little toward the right (light from the left) */}
    <div
      style={{
        position: 'absolute',
        left: at.x - 470 * at.k,
        top: at.floor - 46 * at.k,
        width: 980 * at.k,
        height: 96 * at.k,
        background: 'radial-gradient(ellipse at 52% 45%, rgba(20,12,4,0.6), rgba(20,12,4,0.25) 45%, rgba(20,12,4,0) 70%)',
      }}
    />
    <div style={{ position: 'absolute', left: at.left, top: at.top, width: at.width, height: at.height }}>
      <Img src={staticFile(A.terrarium)} style={{ display: 'block', width: '100%' }} />
      {sweep !== undefined && <LightSweep mask={A.terrarium} progress={sweep} strength={0.38} angle={115} width={0.08} />}
    </div>
  </>
);

/** Deterministic pseudo-random in [0, 1). */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Dust motes drifting through the sun shaft. `fade` scales them all. */
const Dust = ({ f, fade }: { f: number; fade: number }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    {Array.from({ length: 18 }, (_, i) => {
      const x0 = 80 + hash(i) * 760;
      const y0 = 60 + hash(i + 50) * 620;
      const speed = 0.35 + hash(i + 90) * 0.45;
      const x = x0 + f * speed * 0.9 + drift(f, 120 + i * 7, 10, i);
      const y = y0 + f * speed * 0.45 + drift(f, 150 + i * 5, 8, i * 0.7);
      const size = 3 + hash(i + 130) * 5;
      const glint = 0.35 + 0.65 * Math.abs(Math.sin(f / (14 + i) + i));
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: size,
            height: size,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,240,200,0.95), rgba(255,226,160,0) 70%)',
            opacity: fade * glint,
            filter: 'blur(0.6px)',
          }}
        />
      );
    })}
  </AbsoluteFill>
);

// Dew drops in the moss macro (frame pixels at scale 1), for small glints.
const DEW = [
  [839, 319, 1.3],
  [560, 515, 0.9],
  [613, 494, 0.8],
  [1047, 790, 0.9],
  [514, 160, 0.7],
  [1347, 181, 0.7],
] as const;

/** The moss macro: a slow drift across the texture with dew glints. Frame 0 is the loop's landing state. */
const Macro = ({ f }: { f: number }) => {
  const scale = 1.08 + tween(f, [0, s(2.4)], [0, 0.1], ease.linear);
  const x = tween(f, [0, s(2.4)], [0, -60], ease.linear);
  const y = tween(f, [0, s(2.4)], [0, -18], ease.linear);
  const light = tween(f, [0, s(2.4)], [0, 1], ease.linear);
  const cx = SPOT.width / 2;
  const cy = SPOT.height / 2;
  return (
    <AbsoluteFill>
      <Plate src={A.macro} scale={scale} x={x} y={y} />
      {/* A soft pool of sunlight moving slowly across */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 55% 45% at ${lerp(20, 45, light)}% ${lerp(18, 30, light)}%, rgba(255,214,130,0.22), rgba(255,214,130,0) 70%)`, mixBlendMode: 'screen' }} />
      {DEW.map(([dx, dy, k], i) => {
        const px = cx + x + (dx - cx) * scale;
        const py = cy + y + (dy - cy) * scale;
        const tw = Math.max(0, Math.sin(f / 9 + i * 1.7)) ** 3;
        const r = 26 * k;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px - r,
              top: py - r,
              width: r * 2,
              height: r * 2,
              background: 'radial-gradient(circle, rgba(255,250,230,0.9), rgba(255,240,200,0.25) 22%, rgba(255,240,200,0) 60%)',
              mixBlendMode: 'screen',
              opacity: 0.25 + 0.75 * tw,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const MossBoss = () => {
  const f = useCurrentFrame();

  // ---------- 1 → 2: the macro pushes in and the woodland opens through it ----------
  const open = tween(f, P(T.toLandscape), [0, 1], ease.inOut);
  const landscape = f >= T.toLandscape[0];
  const pull = tween(f, [T.toLandscape[0], T.pullback[0]], [1.22, 1.06], ease.out); // gentle camera pullback
  const ferns = tween(f, [s(2.2), s(3.2)], [0, 1], ease.out);
  const mush = tween(f, [s(2.6), s(3.6)], [0, 1], ease.out);
  const dust = Math.min(tween(f, [s(2.0), s(2.8)], [0, 1]), tween(f, [s(4.6), s(5.2)], [1, 0]));

  // ---------- 3: the woodland pulls back into the jar ----------
  const shrink = tween(f, P(T.pullback), [0, 1], ease.inOut);
  const inJar = tween(f, P(T.intoJar), [0, 1], ease.inOut);
  const studio = f >= T.pullback[0];

  // ---------- 4: the terrarium slides right; the type arrives on the left ----------
  const toCard = tween(f, P(T.toCard), [0, 1], ease.inOut);
  const settle = tween(f, [T.pullback[1], T.toCard[0]], [0, 1], ease.linear);
  const terra = terraAt(lerp(0.84 + 0.02 * settle, 0.66, toCard), lerp(720, 1010, toCard), lerp(T.floor, 990, toCard));
  const bgShift = lerp(0, -50, toCard);

  // ---------- loop: push into the moss, the macro grows out of it ----------
  const loop = tween(f, P(T.loop), [0, 1], ease.in);
  const loopMask = tween(f, [T.loop[0] + 4, T.loop[1]], [0, 1], ease.inOut);
  const mossX = terra.left + TERRA.moss[0] * terra.k;
  const mossY = terra.top + TERRA.moss[1] * terra.k;

  // The window the woodland is seen through: the full frame, shrinking to the jar's glass.
  const d = terra.dome;
  const win = {
    left: lerp(0, d.x, shrink),
    top: lerp(0, d.y, shrink),
    width: lerp(SPOT.width, d.w, shrink),
    height: lerp(SPOT.height, d.h, shrink),
  };
  const winScale = Math.max(win.width / SPOT.width, win.height / SPOT.height);
  const winRadius = `${50 * shrink}% ${50 * shrink}% ${6 * shrink}% ${6 * shrink}% / ${36 * shrink}% ${36 * shrink}% ${3 * shrink}% ${3 * shrink}%`;

  const woodland = (
    <AbsoluteFill>
      <Plate src={A.landscape} scale={pull} x={lerp(0, -20, shrink)} />
      {/* Foreground fern, soft-focus, swaying from its base at the right edge */}
      <div
        style={{
          position: 'absolute',
          left: 980,
          top: 560,
          width: 640,
          transformOrigin: '60% 96%',
          transform: `translateY(${(1 - ferns) * 160}px) scale(${0.94 + 0.06 * ferns}) rotate(${-14 + drift(f, 84, 1.6)}deg)`,
          opacity: ferns,
          filter: 'blur(3.5px) brightness(0.62) saturate(1.1)',
          WebkitMaskImage: `linear-gradient(0deg, #000 ${ferns * 120 - 20}%, transparent ${ferns * 120}%)`,
          maskImage: `linear-gradient(0deg, #000 ${ferns * 120 - 20}%, transparent ${ferns * 120}%)`,
        }}
      >
        <Img src={staticFile(A.fern)} style={{ display: 'block', width: '100%' }} />
      </div>
      {/* Mushroom cluster rising in the lower left foreground */}
      <div
        style={{
          position: 'absolute',
          left: -40,
          top: 640,
          width: 520,
          transformOrigin: '50% 100%',
          transform: `scale(${0.92 + 0.08 * mush}) rotate(${drift(f, 140, 0.4)}deg)`,
          filter: 'blur(1.8px) brightness(0.8) saturate(1.05)',
          WebkitMaskImage: `linear-gradient(0deg, #000 ${mush * 115 - 15}%, transparent ${mush * 115}%)`,
          maskImage: `linear-gradient(0deg, #000 ${mush * 115 - 15}%, transparent ${mush * 115}%)`,
        }}
      >
        <Img src={staticFile(A.mushrooms)} style={{ display: 'block', width: '100%' }} />
      </div>
      <Dust f={f} fade={dust} />
      {/* Warm light leaking in from the top left */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 50% at 8% 6%, rgba(255,210,120,0.18), rgba(255,210,120,0) 70%)', mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  );

  // A nature-documentary caption, with the scale given away.
  const caption = (
    <AbsoluteFill style={{ left: SAFE.left + 6, top: SAFE.bottom - 140, height: 140, opacity: Math.min(tween(f, [T.caption[0], T.caption[0] + 10], [0, 1]), tween(f, [T.caption[1] - 8, T.caption[1]], [1, 0])) }}>
      <div style={{ fontFamily: label, fontWeight: 600, fontSize: 30, letterSpacing: '0.26em', color: C.cream, textShadow: '0 2px 10px rgba(0,0,0,0.55)' }}>THE FOREST FLOOR</div>
      <div style={{ width: 70, height: 2, background: C.sage, margin: '14px 0 12px', transformOrigin: 'left', transform: `scaleX(${tween(f, [T.caption[0] + 4, T.caption[0] + 18], [0, 1], ease.out)})` }} />
      <Pop frame={f} start={T.caption[0] + 14} duration={10} style={{ fontFamily: display, fontStyle: 'italic', fontWeight: 600, fontSize: 42, color: C.sage, textShadow: '0 2px 10px rgba(0,0,0,0.55)' }}>
        Actual size: 14 cm.
      </Pop>
    </AbsoluteFill>
  );

  const typeIn = (start: number): CSSProperties => ({ opacity: tween(f, [start, start + 9], [0, 1]) * tween(f, [T.loop[0], T.loop[0] + 8], [1, 0]) });

  return (
    <AbsoluteFill style={{ backgroundColor: C.forest, overflow: 'hidden' }}>
      <Audio src={staticFile(A.sound)} />

      {/* ---------- Studio: background, terrarium, end card ---------- */}
      {studio && (
        <AbsoluteFill style={{ transformOrigin: `${mossX}px ${mossY}px`, transform: `scale(${1 + 2.2 * loop})` }}>
          <Plate src={A.background} scale={1.04} x={bgShift} />
          {/* Darken the left a touch behind the type */}
          <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,20,10,0.55), rgba(12,20,10,0) 55%)', opacity: toCard }} />
          <Terrarium at={terra} sweep={f < s(7.4) ? tween(f, [s(5.6), s(6.8)], [0, 1], ease.inOut) : tween(f, [s(8.4), s(9.3)], [0, 1], ease.inOut)} />

          {/* End card type, inside the safe area on the left */}
          {toCard > 0 && (
            <AbsoluteFill style={{ left: SAFE.left + 6, width: 600, justifyContent: 'center' }}>
              <div style={{ transform: 'translateY(-10px)' }}>
                <div style={{ fontFamily: label, fontWeight: 600, fontSize: 23, letterSpacing: '0.2em', color: C.sage, ...typeIn(s(7.9)) }}>THE LITTLE WILD — 2027 COLLECTION</div>
                <div style={{ height: 22 }} />
                <div style={typeIn(s(7.95))}>
                  <Pop frame={f} start={s(7.95)} duration={12} style={{ fontFamily: display, fontWeight: 900, fontSize: 132, lineHeight: 0.92, letterSpacing: '0.01em', color: C.cream }}>
                    MOSS
                    <br />
                    BOSS
                  </Pop>
                </div>
                <div style={{ width: 150, height: 3, background: C.sage, margin: '30px 0 26px', transformOrigin: 'left', transform: `scaleX(${tween(f, [s(8.15), s(8.5)], [0, 1], ease.out)})`, ...typeIn(s(8.1)) }} />
                <div style={typeIn(s(8.3))}>
                  <Pop frame={f} start={s(8.3)} duration={12} style={{ fontFamily: display, fontStyle: 'italic', fontWeight: 700, fontSize: 64, lineHeight: 1.1, color: C.cream }}>
                    Touch grass.
                  </Pop>
                </div>
                <div style={typeIn(s(8.6))}>
                  <Pop frame={f} start={s(8.6)} duration={12} style={{ fontFamily: display, fontWeight: 600, fontSize: 52, lineHeight: 1.25, color: C.sage, marginTop: 4 }}>
                    Upgrade to moss.
                  </Pop>
                </div>
              </div>
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* ---------- The woodland, full frame, then seen through the shrinking window ---------- */}
      {landscape && inJar < 1 && (
        <div
          style={{
            position: 'absolute',
            left: win.left,
            top: win.top,
            width: win.width,
            height: win.height,
            overflow: 'hidden',
            borderRadius: winRadius,
            opacity: 1 - inJar,
          }}
        >
          {/* Uniform scale (cover), so the woodland never stretches as the window changes shape */}
          <div style={{ position: 'absolute', left: (win.width - SPOT.width * winScale) / 2, top: (win.height - SPOT.height * winScale) / 2, width: SPOT.width, height: SPOT.height, transformOrigin: '0 0', transform: `scale(${winScale})` }}>
            {woodland}
          </div>
          {/* Glass catching the light as we pull back */}
          <AbsoluteFill style={{ background: `linear-gradient(115deg, rgba(255,250,235,0) ${lerp(-20, 80, shrink)}%, rgba(255,250,235,${0.35 * shrink}) ${lerp(-10, 90, shrink)}%, rgba(255,250,235,0) ${lerp(0, 100, shrink)}%)`, mixBlendMode: 'screen' }} />
        </div>
      )}
      {f >= T.caption[0] && f < T.caption[1] && caption}

      {/* ---------- Moss macro: the opening, and where the loop lands ---------- */}
      {(f < T.toLandscape[1] || f >= T.loop[0]) && (
        <AbsoluteFill
          style={
            f >= T.loop[0]
              ? {
                  WebkitMaskImage: `radial-gradient(circle at ${(mossX / SPOT.width) * 100}% ${(mossY / SPOT.height) * 100}%, #000 ${loopMask * 140 - 30}%, transparent ${loopMask * 140}%)`,
                  maskImage: `radial-gradient(circle at ${(mossX / SPOT.width) * 100}% ${(mossY / SPOT.height) * 100}%, #000 ${loopMask * 140 - 30}%, transparent ${loopMask * 140}%)`,
                }
              : {
                  // The woodland opens through a growing, soft-edged hole in the moss.
                  transformOrigin: '46% 52%',
                  transform: `scale(${1 + 0.25 * open})`,
                  WebkitMaskImage: `radial-gradient(circle at 46% 52%, transparent ${open * 110 - 25}%, #000 ${open * 110}%)`,
                  maskImage: `radial-gradient(circle at 46% 52%, transparent ${open * 110 - 25}%, #000 ${open * 110}%)`,
                }
          }
        >
          <Macro f={f >= T.loop[0] ? 0 : f} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
