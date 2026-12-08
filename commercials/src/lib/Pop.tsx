import type { CSSProperties, ReactNode } from 'react';
import { Easing, interpolate } from 'remotion';

// A quick, punchy overshoot: lands a touch past 1, then settles (for playful spots).
const back = Easing.bezier(0.34, 1.45, 0.64, 1);

/**
 * Snappy type entrance for upbeat spots: the line slides up out of a clipped
 * slot with a small overshoot, like a catalogue headline being slotted in.
 * The counterpart of Reveal, which is slow and luxurious.
 */
export const Pop = ({ frame, start, duration = 12, children, style, from = 1.05, out }: { frame: number; start: number; duration?: number; children: ReactNode; style?: CSSProperties; from?: number; out?: [number, number] }) => {
  const t = interpolate(frame, [start, start + duration], [0, 1], { easing: back, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const gone = out ? interpolate(frame, out, [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  return (
    <div style={{ overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em', opacity: gone }}>
      <div style={{ transform: `translateY(${(1 - t) * from * 100}%)`, whiteSpace: 'nowrap', ...style }}>{children}</div>
    </div>
  );
};
