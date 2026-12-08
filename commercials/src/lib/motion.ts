import { Easing, interpolate } from 'remotion';

// Deterministic, frame-driven motion helpers. Nothing here reads the clock or Math.random.

export const ease = {
  inOut: Easing.bezier(0.45, 0, 0.2, 1), // slow, deliberate
  out: Easing.bezier(0.16, 1, 0.3, 1), // long settle
  in: Easing.bezier(0.55, 0, 0.9, 0.4),
  linear: (t: number) => t,
};

/** Map frame f across [a, b] to [from, to], clamped, with an easing curve. */
export const tween = (f: number, [a, b]: [number, number], [from, to]: [number, number], curve = ease.inOut) =>
  interpolate(f, [a, b], [from, to], { easing: curve, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

/** 0 -> 1 -> 0 over [a, b, c, d] (fade in a..b, hold, fade out c..d). */
export const window4 = (f: number, a: number, b: number, c: number, d: number, curve = ease.inOut) =>
  Math.min(tween(f, [a, b], [0, 1], curve), tween(f, [c, d], [1, 0], curve));

/** Gentle periodic drift that loops exactly over `period` frames. */
export const drift = (f: number, period: number, amount: number, phase = 0) =>
  Math.sin(((f / period) * 2 + phase) * Math.PI) * amount;

/** A point on a quadratic Bézier from p0 via p1 to p2 at t (curved motion paths). */
export const bezier = (t: number, p0: [number, number], p1: [number, number], p2: [number, number]): [number, number] => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};
