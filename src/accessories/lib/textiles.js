import * as THREE from 'three';
import { seeded } from './shapes.js';

// Woven textiles for accessories: tartan, madras and other checks, generated
// thread by thread so they read as cloth, not a printed grid.

const cache = new Map();

/**
 * A tileable woven check from a sett: the stripe sequence, as [colour, threads]
 * pairs, used for both warp and weft. A symmetric sett mirrors at each end,
 * as most tartans do. Every pixel is the colour of whichever thread is on top
 * in a 2/2 twill, which gives tartan its blended crossings and diagonal rib.
 *
 * Returns { map, bump } CanvasTextures that repeat. Set map.repeat so one tile
 * covers `tile` scene units (see fabricTextures below).
 *   sett       [[colour, threads], ...]
 *   symmetric  mirror the sett (default true)
 *   threadPx   pixels per thread (default 3)
 *   slub       0-1, irregularity of the yarn (default 0.35)
 */
export function wovenCheck({ sett, symmetric = true, threadPx = 3, slub = 0.35, seed = 7 }) {
  const key = JSON.stringify({ sett, symmetric, threadPx, slub, seed });
  if (cache.has(key)) return cache.get(key);

  const seq = [];
  const run = symmetric ? [...sett, ...sett.slice(1, -1).reverse()] : sett;
  run.forEach(([color, n]) => {
    const c = new THREE.Color(color).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace); // canvas pixels are sRGB
    for (let i = 0; i < n; i++) seq.push(c);
  });
  const N = seq.length;
  const S = N * threadPx;
  const rand = seeded(seed);
  const slubs = Array.from({ length: N * 2 }, () => 1 - slub * 0.12 + rand() * slub * 0.24); // per-thread tone

  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const img = g.createImageData(S, S);
  const b = document.createElement('canvas');
  b.width = b.height = S;
  const bg = b.getContext('2d');
  const bimg = bg.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    const ty = Math.floor(y / threadPx);
    const fy = (y % threadPx + 0.5) / threadPx;
    for (let x = 0; x < S; x++) {
      const tx = Math.floor(x / threadPx);
      const fx = (x % threadPx + 0.5) / threadPx;
      const warpUp = (tx + ty) % 4 < 2; // 2/2 twill
      // The thread on top is rounded across its width: brighter in the middle.
      const across = warpUp ? fx : fy;
      const round = Math.sin(Math.PI * across);
      const col = warpUp ? seq[tx] : seq[ty];
      const tone = (0.8 + 0.2 * round) * (warpUp ? slubs[tx] : slubs[N + ty]);
      const i = (y * S + x) * 4;
      img.data[i] = Math.min(255, col.r * 255 * tone);
      img.data[i + 1] = Math.min(255, col.g * 255 * tone);
      img.data[i + 2] = Math.min(255, col.b * 255 * tone);
      img.data[i + 3] = 255;
      const h = 90 + 140 * round;
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = h;
      bimg.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  bg.putImageData(bimg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b);
  [map, bump].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  });
  const out = { map, bump };
  cache.set(key, out);
  return out;
}

/**
 * Woven-check textures for one surface: clones that share the canvas but have
 * their own repeat, so a tile of the sett covers `tile` scene units on a
 * surface `width` x `height` units big (with UVs spanning 0-1 across it).
 */
export function fabricTextures(spec, { width = 1, height = 1, tile = 0.3, rotation = 0 } = {}) {
  const { map, bump } = wovenCheck(spec);
  return [map, bump].map((t) => {
    const c = t.clone();
    c.repeat.set(width / tile, height / tile);
    c.rotation = rotation;
    c.needsUpdate = true;
    return c;
  });
}
