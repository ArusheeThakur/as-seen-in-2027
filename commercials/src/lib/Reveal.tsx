import type { CSSProperties, ReactNode } from 'react';
import { ease, tween } from './motion';

/**
 * Slow, deliberate type reveal: a soft-edged mask wipes from left to right while
 * the letter spacing settles and the line rises a few pixels into place.
 */
export const Reveal = ({ frame, start, duration = 24, children, style, tracking = [0.34, 0.22], rise = 14, out }: { frame: number; start: number; duration?: number; children: ReactNode; style?: CSSProperties; tracking?: [number, number]; rise?: number; out?: [number, number] }) => {
  const t = tween(frame, [start, start + duration], [0, 1], ease.out);
  const gone = out ? tween(frame, out, [1, 0], ease.inOut) : 1;
  const edge = -20 + t * 140; // mask edge, % of the line
  const mask = `linear-gradient(90deg, #000 ${edge - 20}%, transparent ${edge}%)`;
  return (
    <div
      style={{
        letterSpacing: `${tracking[0] + (tracking[1] - tracking[0]) * t}em`,
        transform: `translateY(${(1 - t) * rise}px)`,
        opacity: Math.min(1, t * 1.4) * gone,
        WebkitMaskImage: mask,
        maskImage: mask,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
};
