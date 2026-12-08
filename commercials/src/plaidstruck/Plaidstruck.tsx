import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { SPOT, SAFE, s } from '../lib/spot';
import { drift, ease, tween } from '../lib/motion';
import { Layer, Plate } from '../lib/Layer';
import { LightSweep } from '../lib/LightSweep';
import { Pop } from '../lib/Pop';
import { StripeWipe, masked, stripeMask } from '../lib/Stripes';
import { display, label } from '../lib/fonts';

// Plaidstruck — The 2027 Collection. "Check yourself. Plain is so last year."
// 0–1.5 s fabric · 1.5–3 s hero reveal · 3–5.5 s colourways · 5.5–7.5 s collection · 7.5–10 s end card, looping back to frame 0.

const A = {
  background: 'plaidstruck/plaidstruck-background.png',
  madras: 'plaidstruck/plaidstruck-bag-madras.png',
  tartan: 'plaidstruck/plaidstruck-bag-tartan.png',
  teal: 'plaidstruck/plaidstruck-bag-teal.png',
  madrasMacro: 'plaidstruck/plaidstruck-madras-macro.png',
  tartanMacro: 'plaidstruck/plaidstruck-tartan-macro.png',
  sound: 'plaidstruck/plaidstruck-soundtrack.wav',
};

// The three bags share one canvas (1448 × 1086) and are aligned to each other
// (handles, outline, plaque), so swapping the fabric never moves the bag.
const BAG = { w: 1448, h: 1086, top: 19, bottom: 1061, left: 186, right: 1258 };
const bagH = BAG.bottom - BAG.top;

const C = {
  teal: '#245C56',
  red: '#C53D30',
  mustard: '#E2A93A',
  navy: '#1C2645',
  cream: '#F4E8CC',
  butter: '#F1E2BC',
};

const T = {
  floor: 912, // where the bags stand on the studio floor, frame pixels
  heroHeight: 0.7, // bag (handle top to base) as a share of the frame height
  // Cues (frames). Beats fall on a 0.5 s grid (the soundtrack's tempo is 120 bpm).
  toTartanMacro: [s(0.75), s(1.4)],
  wipeIn: [s(1.3), s(2.1)], // colour bars cover at the midpoint: the studio appears under them
  heroIn: [s(1.7), s(2.5)],
  wordmark: s(2.25),
  toTartan: [s(3.0), s(3.55)],
  toTeal: [s(4.0), s(4.55)],
  collection: [s(5.5), s(6.4)],
  wipeCard: [s(7.25), s(8.0)],
  loop: [s(9.4), s(9.93)], // must be finished by the last frame so frame 299 matches frame 0
} as const;

const P = (t: readonly number[]) => t as unknown as [number, number];
const mid = (t: readonly number[]) => (t[0] + t[1]) / 2;

/** A bag placed by its centre x, standing on `floor`, at `share` of the frame height. */
function bagAt(share: number, x: number, floor: number = T.floor) {
  const k = (SPOT.height * share) / bagH;
  return { x, y: floor - (BAG.bottom - BAG.h / 2) * k, width: BAG.w * k, k, floor };
}

/** Soft contact shadow under a bag, on the floor. */
const Shadow = ({ x, floor, k, opacity = 1 }: { x: number; floor: number; k: number; opacity?: number }) => {
  const w = (BAG.right - BAG.left) * k * 1.12;
  const h = 70 * k;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: floor - h * 0.55,
        width: w,
        height: h,
        background: 'radial-gradient(ellipse at center, rgba(92,52,18,0.55), rgba(92,52,18,0.18) 45%, rgba(92,52,18,0) 70%)',
        opacity,
      }}
    />
  );
};

const Bag = ({ src, at, sweep, opacity = 1, shadow = 1 }: { src: string; at: ReturnType<typeof bagAt>; sweep?: number; opacity?: number; shadow?: number }) => (
  <AbsoluteFill style={{ opacity }}>
    <Shadow x={at.x} floor={at.floor} k={at.k} opacity={shadow} />
    <Layer src={src} x={at.x} y={at.y} width={at.width}>
      {sweep !== undefined && <LightSweep mask={src} progress={sweep} strength={0.32} angle={110} width={0.12} />}
    </Layer>
  </AbsoluteFill>
);

/** A thin woven band of colour, for framing accents (horizontal or vertical). */
const Band = ({ x, y, length, vertical, grow, colors = [C.teal, C.mustard, C.red] }: { x: number; y: number; length: number; vertical?: boolean; grow: number; colors?: string[] }) => (
  <div style={{ position: 'absolute', left: x, top: y, display: 'flex', flexDirection: vertical ? 'row' : 'column', gap: 6 }}>
    {colors.map((c, i) => (
      <div key={i} style={vertical ? { width: i === 1 ? 6 : 14, height: length * grow, background: c } : { height: i === 1 ? 6 : 14, width: length * grow, background: c }} />
    ))}
  </div>
);

// Bar sets for the stripe wipes: plaid proportions (wide grounds, thin over-checks).
const BARS = {
  colors: [C.teal, C.mustard, C.red, C.navy, C.cream, C.red, C.teal, C.mustard, C.navy, C.red],
  weights: [5, 1.2, 4, 3, 0.8, 2.5, 4, 1, 3.5, 2],
};

export const Plaidstruck = () => {
  const f = useCurrentFrame();

  // ---------- 1. Fabric: madras drifts on a diagonal, then tartan opens in woven slats ----------
  const macroDrift = (sx: number, sy: number) => ({ x: tween(f, [0, s(1.5)], [0, sx], ease.linear), y: tween(f, [0, s(1.5)], [0, sy], ease.linear) });
  const madrasMove = macroDrift(-46, -30);
  const tartanMove = macroDrift(40, 26);
  const tartanOpen = tween(f, P(T.toTartanMacro), [0, 1], ease.linear);

  // ---------- 2. Hero: plaid bars sweep in, the studio and the madras bag are under them ----------
  const wipeIn = tween(f, P(T.wipeIn), [0, 1], ease.linear);
  const studio = f >= mid(T.wipeIn);
  const heroIn = tween(f, P(T.heroIn), [0, 1], ease.out);
  const push = tween(f, [s(1.7), s(5.5)], [1.0, 1.035], ease.linear);

  // ---------- 3. Colourways: the fabric changes, the bag stays exactly where it is ----------
  const toTartan = tween(f, P(T.toTartan), [0, 1], ease.linear);
  const toTeal = tween(f, P(T.toTeal), [0, 1], ease.linear);

  // ---------- 4. Collection: the teal bag steps back, the other two arrive from either side ----------
  const col = tween(f, P(T.collection), [0, 1], ease.out);
  const colL = tween(f, [T.collection[0] - 2, T.collection[1] + 2], [0, 1], ease.out);
  const colR = tween(f, [T.collection[0] + 3, T.collection[1] + 6], [0, 1], ease.out);
  const heroShare = T.heroHeight * (1 - 0.2 * col) * (0.96 + 0.04 * heroIn);
  const hero = bagAt(heroShare, SPOT.width / 2, T.floor + 10 * col);
  const left = bagAt(T.heroHeight * 0.6, -380 + (345 + 380) * colL, T.floor - 34);
  const right = bagAt(T.heroHeight * 0.6, SPOT.width + 380 - (SPOT.width + 380 - 1095) * colR, T.floor + 26);
  const heroLift = (1 - heroIn) * 70; // rises into place

  // ---------- 5. End card: bars sweep across, the madras bag on the right, type on the left ----------
  const wipeCard = tween(f, P(T.wipeCard), [0, 1], ease.linear);
  const card = f >= mid(T.wipeCard);
  const cardBag = bagAt(0.56, 1015, 905);
  const cardIn = tween(f, [mid(T.wipeCard), mid(T.wipeCard) + s(0.5)], [0, 1], ease.out);
  const cardFloat = drift(f, 150, 4);

  // ---------- loop: the opening madras returns in stripes ----------
  const loop = tween(f, P(T.loop), [0, 1], ease.linear);

  const wordmark = (
    <AbsoluteFill style={{ alignItems: 'center', top: SAFE.top + 4, height: 80, opacity: card ? 0 : 1 }}>
      <Pop frame={f} start={T.wordmark} duration={11} style={{ fontFamily: display, fontWeight: 900, fontSize: 54, letterSpacing: '0.16em', marginRight: '-0.16em', color: C.teal }}>
        PLAIDSTRUCK
      </Pop>
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: C.butter, overflow: 'hidden' }}>
      <Audio src={staticFile(A.sound)} />

      {/* ---------- Studio scenes (hero, colourways, collection) ---------- */}
      {studio && !card && (
        <AbsoluteFill>
          <Plate src={A.background} scale={push} />

          {/* Framing accents for the catalogue pose */}
          <AbsoluteFill style={{ opacity: col }}>
            <Band x={SAFE.left - 40} y={SAFE.top + 140} length={190} grow={col} />
            <Band x={SAFE.left + 40} y={SAFE.top + 60} length={210} vertical grow={col} />
            <Band x={SAFE.right - 150} y={SAFE.top + 140} length={190} grow={col} colors={[C.red, C.mustard, C.teal]} />
            <Band x={SAFE.right - 74} y={SAFE.top + 60} length={210} vertical grow={col} colors={[C.red, C.mustard, C.teal]} />
          </AbsoluteFill>

          {/* Side bags arrive for the collection */}
          {col > 0 && (
            <>
              <Bag src={A.madras} at={left} shadow={colL} />
              <Bag src={A.tartan} at={right} shadow={colR} />
            </>
          )}

          {/* Hero: madras, then tartan, then teal, each revealed in stripes over the last */}
          <AbsoluteFill style={{ transform: `translateY(${heroLift}px)`, opacity: Math.min(1, heroIn * 2) }}>
            <Bag src={toTartan < 1 ? A.madras : toTeal < 1 ? A.tartan : A.teal} at={hero} sweep={tween(f, [s(2.0), s(2.9)], [0, 1], ease.inOut)} />
            {toTartan > 0 && toTartan < 1 && (
              <AbsoluteFill style={masked(stripeMask(toTartan, { across: true, dir: 'right', weights: [3, 1, 2, 1, 3, 1, 2, 1, 3], stagger: 0.55 }))}>
                <Bag src={A.tartan} at={hero} shadow={0} />
              </AbsoluteFill>
            )}
            {toTeal > 0 && toTeal < 1 && (
              <AbsoluteFill style={masked(stripeMask(toTeal, { across: true, dir: 'down', weights: [3, 1, 2, 1, 3, 1, 2], stagger: 0.55 }))}>
                <Bag src={A.teal} at={hero} shadow={0} />
              </AbsoluteFill>
            )}
          </AbsoluteFill>

          {wordmark}
        </AbsoluteFill>
      )}

      {/* ---------- End card ---------- */}
      {card && (
        <AbsoluteFill>
          <Plate src={A.background} scale={1.06} x={-40} />
          {/* A woven band down the right edge, behind the bag */}
          <AbsoluteFill style={{ left: 1070, width: 220, opacity: 0.9 * cardIn }}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 10, justifyContent: 'center', transform: `translateY(${(1 - cardIn) * -100}%)` }}>
              <div style={{ width: 56, background: C.teal }} />
              <div style={{ width: 14, background: C.mustard }} />
              <div style={{ width: 56, background: C.red }} />
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ transform: `translate(${(1 - cardIn) * 120}px, ${cardFloat}px)`, opacity: cardIn }}>
            <Bag src={A.madras} at={cardBag} sweep={tween(f, [s(8.4), s(9.3)], [0, 1], ease.inOut)} />
          </AbsoluteFill>

          {/* Type, inside the safe area on the left */}
          <AbsoluteFill style={{ left: SAFE.left + 6, width: 620, justifyContent: 'center' }}>
            <div style={{ transform: 'translateY(-18px)' }}>
              <Pop frame={f} start={s(7.75)} duration={10} style={{ fontFamily: label, fontWeight: 600, fontSize: 31, letterSpacing: '0.26em', color: C.red }}>
                THE 2027 COLLECTION
              </Pop>
              <div style={{ height: 18 }} />
              <Pop frame={f} start={s(7.85)} duration={12} style={{ fontFamily: display, fontWeight: 900, fontSize: 72, letterSpacing: '0.005em', lineHeight: 1, color: C.teal }}>
                PLAIDSTRUCK
              </Pop>
              <div style={{ display: 'flex', gap: 6, margin: '26px 0 30px', transformOrigin: 'left', transform: `scaleX(${tween(f, [s(8.0), s(8.4)], [0, 1], ease.out)})` }}>
                <div style={{ width: 120, height: 8, background: C.red }} />
                <div style={{ width: 22, height: 8, background: C.mustard }} />
                <div style={{ width: 60, height: 8, background: C.teal }} />
              </div>
              <Pop frame={f} start={s(8.15)} duration={12} style={{ fontFamily: display, fontStyle: 'italic', fontWeight: 700, fontSize: 70, lineHeight: 1.08, color: C.red }}>
                Check yourself.
              </Pop>
              <Pop frame={f} start={s(8.45)} duration={12} style={{ fontFamily: display, fontWeight: 600, fontSize: 50, lineHeight: 1.3, color: C.teal, marginTop: 8 }}>
                Plain is so last year.
              </Pop>
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      )}

      {/* ---------- Fabric macros: the opening, and its return at the loop ---------- */}
      {(!studio || f >= T.loop[0]) && (
        <AbsoluteFill style={f >= T.loop[0] ? masked(stripeMask(loop, { across: true, dir: 'right', weights: BARS.weights, stagger: 0.5 })) : undefined}>
          <Plate src={A.madrasMacro} scale={1.1} x={f >= T.loop[0] ? 0 : madrasMove.x} y={f >= T.loop[0] ? 0 : madrasMove.y} />
          {f < T.loop[0] && tartanOpen > 0 && (
            <AbsoluteFill style={masked(stripeMask(tartanOpen, { count: 7, dir: 'down', weights: [3, 1, 2.5, 1, 3, 1.4, 2.5], stagger: 0.5 }))}>
              <Plate src={A.tartanMacro} scale={1.1} x={tartanMove.x} y={tartanMove.y} />
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      )}

      {/* ---------- Colour-bar wipes ---------- */}
      <StripeWipe progress={wipeIn} colors={BARS.colors} weights={BARS.weights} dir="right" cross={[C.navy, C.teal, C.red]} />
      <StripeWipe progress={wipeCard} colors={[...BARS.colors].reverse()} weights={[...BARS.weights].reverse()} dir="down" cross={[C.teal, C.navy, C.mustard]} />
    </AbsoluteFill>
  );
};
