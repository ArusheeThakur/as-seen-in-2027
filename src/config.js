import * as THREE from 'three';
import { ROYALBERRY } from './trends/royalberry.js';

// Central knobs for the piece. Everything a channel changes lives in its LINEUP
// entry; BACKDROP is the neutral studio colour.
// You can also try colours live: add ?bg=c8d6c1 to the URL, or call
// window.studio.setBackdrop('#c8d6c1') from the console.
export const BACKDROP = '#d9b8ad';

export const PALETTE = {
  cream: '#efe2c6',
  bezel: '#2b221d',
  wood: '#6b3f26',
  brass: '#e2b35c',
  chrome: '#d9d9d6',
};

// Resolve a file in /public so it works under the GitHub Pages subpath.
export const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

/**
 * The format every room image is generated to, so the 3D TV and console land
 * in the same place in every room:
 *   - 16:9 (e.g. 2560 x 1440), eye-level, straight-on, one-point perspective
 *   - the wall meets the floor at floorLine (fraction of the height from the top)
 *   - a clear area around the centre for the set: roughly the middle 50% of the
 *     width, from ~22% down to the floor line, plus floor space in front of it
 * Images are cover-fit (never stretched). On very wide screens the crop keeps
 * the floor line where it is; on tall screens the sides are cropped.
 *
 * A room that doesn't match exactly can say so in its LINEUP entry:
 *   room: { image, floorLine, wallZ }
 *   floorLine  where its wall meets its floor (fraction from the top)
 *   wallZ      how far back its wall stands in the scene (the console's back
 *              is at -1.15; the default -4 leaves generous floor behind the set)
 * The image is then slid, and zoomed in only as much as needed, so its floor
 * line lands at that depth. The camera and set never move between rooms.
 */
export const ROOM_FORMAT = {
  aspect: 16 / 9,
  floorLine: 745 / 941,
  wallZ: -4,
};

/**
 * The lighting rig, per channel. Colours are hex; intensities multiply the base
 * rig (1 = as tuned in main.js). Any field a channel leaves out uses these.
 *   ambient      soft light from the whole room (hemisphere; its ground is a darker shade)
 *   key          main soft key from the upper left (directional + softbox: the gloss streak)
 *   fill         gentle fill from the right
 *   rim          edge light from behind, on the TV, console and accessories
 *   shadows      strength of every contact shadow (TV, console, accessories)
 *   reflections  colour mixed into the reflections on the gloss, walnut and metals
 */
export const DEFAULT_LIGHTING = {
  ambient: { color: '#fff6ee', intensity: 1 },
  key: { color: '#fff3e4', intensity: 1 },
  fill: { color: '#ffe9e0', intensity: 1 },
  rim: { color: '#ffffff', intensity: 1 },
  shadows: 1,
  reflections: { color: '#ffffff', strength: 0 },
};

/**
 * The TV and console finish, per channel. Only materials change: geometry,
 * screen and controls are untouched. This is the original cream-and-walnut
 * set; a channel's `finish` overrides any part of it.
 *   body          enamel: { color, roughness, clearcoat, clearcoatRoughness, sheen, sheenColor }
 *   bezel         screen surround: { color, roughness, clearcoat, clearcoatRoughness }
 *   metal         shorthand { color, roughness, clearcoat }: one metal for every
 *                 metal part below (trim, brushed, legs, badge, consoleMetal)
 *   trim          screen trim, knob caps and antenna rods/dome
 *   brushed       dial rims, knob grips and antenna collar (a touch rougher)
 *   legs          TV legs ({ emissive, glow } lift them out of the body's shade)
 *   badge         "Channel 27" plate ({ color: null } = the original polished brass)
 *   panelWood     control panel: { color (target tone, null = as textured), grain (0-1 strength) }
 *   dial          dial printing: { face, ink }
 *   pointer       knob pointer colour
 *   console       console walnut: { color, grain }
 *   consoleMetal  console handles and legs
 */
export const CLASSIC_FINISH = {
  body: { color: '#efe2c6', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, sheen: 0.2, sheenColor: '#fff4dc' },
  bezel: { color: '#2b221d', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 },
  trim: { color: '#d9d9d6', roughness: 0.16 },
  brushed: { color: '#c4c3bf', roughness: 0.32 },
  legs: { color: '#e2b35c', roughness: 0.2, clearcoat: 0.8, emissive: '#5a370c', glow: 0.45 },
  badge: { color: null },
  panelWood: { color: null, grain: 1 },
  dial: { face: '#141110', ink: '#e8dcc2' },
  pointer: '#efe2c6',
  console: { color: null, grain: 1 },
  consoleMetal: { color: '#e2b35c', roughness: 0.2, clearcoat: 0.8, emissive: '#5a370c', glow: 0.45 },
};

/**
 * Channel line-up. One entry per dial position:
 *   name         trend name
 *   card         placeholder colour card on the screen (until the commercials land)
 *   backdrop     studio colour, seen when there's no room image
 *   room         room image in /public, made to ROOM_FORMAT, or { image, floorLine, wallZ }
 *                (null = colour studio)
 *   lighting     overrides of DEFAULT_LIGHTING
 *   finish       overrides of CLASSIC_FINISH (the TV and console colourway)
 *   accessories  this channel's own 3D pieces on the console and shelf
 *                (see src/accessories/index.js for the fields), e.g.
 *                { type: 'model', src: 'accessories/x.glb', slot: 'top-left',
 *                  position: [0.1, 0, 0], rotation: [0, -20, 0], scale: 1.2,
 *                  materials: { '*': { color: '#d8c3a5', roughness: 0.6 } },
 *                  animation: { type: 'sway' } }
 *                Left empty until each trend's pieces are designed.
 */
const plain = (card, backdrop, ambient, rim) => ({
  card,
  backdrop,
  room: null,
  lighting: { ambient: { color: ambient }, rim: { color: rim }, reflections: { color: rim, strength: 0.25 } },
  accessories: [],
});

export const LINEUP = {
  1: ROYALBERRY, // see src/trends/royalberry.js
  2: plain('#f2a541', '#efd9b6', '#f5e7de', '#fad5b8'),
  3: plain('#3f8f6b', '#c6d9cc', '#def5e8', '#bbf8d8'),
  4: plain('#2b59c3', '#c5cde4', '#dee1f5', '#b8c4fa'),
  5: plain('#9b5de5', '#dacde9', '#e6def5', '#d1b8fa'),
  6: plain('#f15bb5', '#efc8dc', '#f5dee9', '#fab8da'),
  7: plain('#00a6a6', '#c0dcd9', '#def5f5', '#b8fafa'),
  8: plain('#7a3e2b', '#d9c2b6', '#f5e1de', '#fac4b8'),
  9: plain('#b5c22c', '#dfe1bf', '#f1f5de', '#f2fab8'),
  10: plain('#1f2a44', '#c4c7d0', '#dee3f5', '#bfccf6'),
  11: plain('#ff8c61', '#f3d3c3', '#f5e2de', '#fac5b8'),
  // Test channel from the earlier passes, kept for comparing the pipeline.
  12: {
    name: 'Cool Blue (test)',
    card: '#3d6fb6',
    backdrop: '#b9c9e2',
    room: 'rooms/cool-blue.png',
    lighting: {
      ambient: { color: '#a9c2ff' },
      key: { color: '#f7eee7' },
      fill: { color: '#e6dceb' },
      rim: { color: '#7fa6ff' },
      reflections: { color: '#7fa6ff', strength: 0.45 },
    },
    accessories: [],
  },
};

/** A channel's lighting with the defaults filled in. */
export function lightingFor(ch) {
  const l = LINEUP[ch].lighting ?? {};
  const merged = {};
  Object.entries(DEFAULT_LIGHTING).forEach(([k, v]) => {
    merged[k] = typeof v === 'object' ? { ...v, ...l[k] } : (l[k] ?? v);
  });
  return merged;
}

const METAL_ROLES = ['trim', 'brushed', 'legs', 'badge', 'consoleMetal'];

/** A channel's TV and console finish with the classic values filled in. */
export function finishFor(ch) {
  const f = LINEUP[ch].finish ?? {};
  const merged = {};
  Object.entries(CLASSIC_FINISH).forEach(([k, v]) => {
    let fromMetal = {};
    if (f.metal && METAL_ROLES.includes(k)) {
      const { color, roughness = 0.3, clearcoat = 0.2 } = f.metal;
      fromMetal = { color, roughness: k === 'brushed' ? roughness + 0.06 : roughness, clearcoat };
      if (k === 'legs' || k === 'consoleMetal') {
        // A warm lift so legs in the shade still read as metal.
        fromMetal.emissive = `#${new THREE.Color(color).multiplyScalar(0.3).getHexString()}`;
        fromMetal.glow = 0.3;
      }
    }
    merged[k] = v !== null && typeof v === 'object' ? { ...v, ...fromMetal, ...f[k] } : (f[k] ?? v);
  });
  return merged;
}
