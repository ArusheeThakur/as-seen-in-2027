import type { CSSProperties, ReactNode } from 'react';
import { Img, staticFile } from 'remotion';

export type Placement = {
  x: number; // centre, composition pixels
  y: number;
  width: number; // drawn width in pixels (height follows the image's aspect)
  rotate?: number; // degrees
  scale?: number;
  opacity?: number;
  blur?: number; // px, for depth of field and motion blur
  flipY?: boolean;
};

const transform = ({ x, y, width, rotate = 0, scale = 1, flipY }: Placement) =>
  `translate(${x - width / 2}px, ${y}px) translateY(-50%) rotate(${rotate}deg) scale(${scale}, ${flipY ? -scale : scale})`;

/**
 * One still-image layer placed by its centre. Used for every cut-out (bottle,
 * ribbons) so motion is 2.5D: move, scale, rotate, blur, never warp the artwork.
 */
export const Layer = ({ src, style, children, ...p }: Placement & { src: string; style?: CSSProperties; children?: ReactNode }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: p.width,
      transform: transform(p),
      transformOrigin: '50% 50%',
      opacity: p.opacity ?? 1,
      filter: p.blur ? `blur(${p.blur.toFixed(2)}px)` : undefined,
      willChange: 'transform',
      ...style,
    }}
  >
    <Img src={staticFile(src)} style={{ display: 'block', width: '100%' }} />
    {children}
  </div>
);

/** A full-frame plate (background, macro), cover-fitted, with a slow push or drift. */
export const Plate = ({ src, scale = 1, x = 0, y = 0, opacity = 1, blur = 0, style }: { src: string; scale?: number; x?: number; y?: number; opacity?: number; blur?: number; style?: CSSProperties }) => (
  <Img
    src={staticFile(src)}
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      opacity,
      filter: blur ? `blur(${blur}px)` : undefined,
      ...style,
    }}
  />
);
