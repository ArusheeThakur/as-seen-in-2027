import { AbsoluteFill } from 'remotion';
import { ease } from './motion';

// Stripe transitions: the motion language for patterned (plaid, stripe) spots.
// Deterministic: everything is a function of `progress`.

type Dir = 'right' | 'left' | 'down' | 'up';
const AXIS: Record<Dir, string> = { right: '90deg', left: '270deg', down: '180deg', up: '0deg' };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * A CSS mask (for maskImage) that reveals a layer in `count` parallel stripes.
 * Each stripe fills along `dir`, one after another (stagger, 0-1 of the total),
 * so at progress 0 nothing shows and at 1 everything does.
 * Stripe widths can vary (weights) for a woven, tartan-like rhythm.
 */
export function stripeMask(progress: number, { count = 8, dir = 'right' as Dir, across = false, stagger = 0.6, weights }: { count?: number; dir?: Dir; across?: boolean; stagger?: number; weights?: number[] } = {}) {
  const w = weights ?? Array.from({ length: count }, () => 1);
  const total = w.reduce((a, b) => a + b, 0);
  const n = w.length;
  // across=false: stripes lie along dir and each grows along it (venetian blind);
  // across=true: the stripes are perpendicular, and they fill one by one in dir order.
  let at = 0;
  const stops: string[] = [];
  w.forEach((wi, i) => {
    const a = (at / total) * 100;
    const b = ((at + wi) / total) * 100;
    at += wi;
    const start = (i / Math.max(1, n - 1)) * stagger;
    const p = ease.inOut(clamp01((progress - start) / (1 - stagger)));
    if (across) {
      stops.push(`#000 ${a}%`, `#000 ${a + (b - a) * p}%`, `transparent ${a + (b - a) * p}%`, `transparent ${b}%`);
    } else {
      // Every stripe shares a band that opens to p of its width, centred: a woven "slat".
      const mid = (a + b) / 2;
      const half = ((b - a) / 2) * p;
      stops.push(`transparent ${a}%`, `transparent ${mid - half}%`, `#000 ${mid - half}%`, `#000 ${mid + half}%`, `transparent ${mid + half}%`, `transparent ${b}%`);
    }
  });
  const perpendicular: Record<Dir, string> = { right: '180deg', left: '180deg', down: '90deg', up: '90deg' };
  const angle = across ? AXIS[dir] : perpendicular[dir];
  return `linear-gradient(${angle}, ${stops.join(', ')})`;
}

/** Styles that mask a wrapper with stripeMask(). */
export const masked = (mask: string) => ({ WebkitMaskImage: mask, maskImage: mask });

/**
 * Coloured bars that sweep across the whole frame, cover it at progress 0.5,
 * then sweep away in the same direction: the scene underneath can change at
 * the midpoint unseen. Vertical bars (dir right/left) fall from the top in
 * sequence; horizontal bars (down/up) slide in from the side. A second, sheer
 * set of cross bands gives the crossings a woven, tartan look.
 */
export function StripeWipe({ progress, colors, weights, dir = 'right', cross }: { progress: number; colors: string[]; weights?: number[]; dir?: Dir; cross?: string[] }) {
  if (progress <= 0 || progress >= 1) return null;
  const w = weights ?? colors.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  const vertical = dir === 'right' || dir === 'left';
  const order = dir === 'left' || dir === 'up' ? -1 : 1;
  const n = w.length;
  let at = 0;
  const bars = w.map((wi, i) => {
    const a = at / total;
    at += wi;
    const k = order === 1 ? i : n - 1 - i;
    const delay = (k / n) * 0.35;
    const inP = ease.inOut(clamp01((progress - delay) / 0.5)); // grows over its first half
    const outP = ease.inOut(clamp01((progress - 0.5 - delay * 0.6) / 0.45)); // retreats after the midpoint
    return { a, size: wi / total, color: colors[i % colors.length], inP, outP };
  });
  const bandStyle = ({ a, size, color, inP, outP }: (typeof bars)[number]) => {
    const lead = inP * 100;
    const tail = outP * 100;
    return vertical
      ? { left: `${a * 100}%`, width: `${size * 100 + 0.08}%`, top: `${tail}%`, height: `${Math.max(0, lead - tail)}%`, background: color }
      : { top: `${a * 100}%`, height: `${size * 100 + 0.08}%`, left: `${tail}%`, width: `${Math.max(0, lead - tail)}%`, background: color };
  };
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {bars.map((b, i) => (
        <div key={i} style={{ position: 'absolute', ...bandStyle(b) }} />
      ))}
      {cross && (
        <AbsoluteFill style={{ mixBlendMode: 'multiply', opacity: Math.sin(Math.PI * progress) * 0.55 }}>
          {cross.map((c, i) => {
            const pos = ((i + 0.5) / cross.length) * 100;
            return <div key={i} style={vertical ? { position: 'absolute', left: 0, right: 0, top: `${pos - 4}%`, height: '8%', background: c } : { position: 'absolute', top: 0, bottom: 0, left: `${pos - 4}%`, width: '8%', background: c }} />;
          })}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
