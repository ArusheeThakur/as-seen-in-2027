import { staticFile } from 'remotion';

/**
 * A soft band of light travelling across a cut-out, clipped to the cut-out's own
 * alpha (mask-image), so it reads as a highlight on the glass rather than a wipe.
 * Place it inside the Layer it should light. progress: 0 = off one side, 1 = off the other.
 */
export const LightSweep = ({ mask, progress, angle = 115, width = 0.16, strength = 0.55, color = '255, 240, 220' }: { mask: string; progress: number; angle?: number; width?: number; strength?: number; color?: string }) => {
  const c = -0.3 + progress * 1.6; // band centre along the gradient
  const stop = (o: number) => `${((c + o) * 100).toFixed(2)}%`;
  const url = `url(${staticFile(mask)})`;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(${angle}deg, rgba(${color},0) ${stop(-width)}, rgba(${color},${strength}) ${stop(0)}, rgba(${color},0) ${stop(width)})`,
        mixBlendMode: 'screen',
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: '100% 100%',
        maskSize: '100% 100%',
        pointerEvents: 'none',
      }}
    />
  );
};
