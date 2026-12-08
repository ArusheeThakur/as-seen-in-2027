import * as THREE from 'three';
import { glazedCeramic, brushedMetal } from './lib/materials.js';
import { turnedGeometry, fruitGeometry, stemGeometry, petalGeometry } from './lib/shapes.js';

/**
 * A decorative ceramic ornament: oversized glazed cherries on a small oval
 * tray, their curved antique-brass stems meeting in a knot with a brass leaf.
 * spec:
 *   cherries  colours, one per cherry (2 or 3), e.g. ['#b3122e', '#a10f2a', '#c01a34']
 *   tray      tray glaze colour (null for no tray)
 *   brass     { color, roughness, anisotropy }
 *   knot      height where the stems meet (default 0.48); lower it when scaling up
 * Base at y = 0; about 0.62 across and 0.55 tall at scale 1 (the shelf has 0.75 clear).
 */
export function createCherrySculpture(spec) {
  const group = new THREE.Group();
  const colors = spec.cherries ?? ['#b3122e', '#a00e28', '#c11b36'];
  const brass = brushedMetal({ color: '#a8823f', roughness: 0.3, anisotropy: 0.5, ...spec.brass, name: 'stem-brass' });

  // Tray: a low oval dish in dark plum glaze.
  let rest = 0;
  if (spec.tray !== null) {
    const tray = new THREE.Mesh(
      turnedGeometry([
        [0.0, 0.0],
        [0.24, 0.0],
        [0.29, 0.012],
        [0.31, 0.034],
        [0.3, 0.048],
        [0.27, 0.042],
        [0.18, 0.032],
        [0.0, 0.03],
      ]),
      glazedCeramic({ color: spec.tray ?? '#3b1531', roughness: 0.3, name: 'tray' }),
    );
    tray.scale.set(1.05, 1, 0.78);
    group.add(tray);
    rest = 0.03;
  }

  // Cherries: two large, one smaller, nestled together; each glaze a shade apart.
  const layout = [
    [0.14, -0.1, 0.0],
    [0.122, 0.135, -0.045],
    [0.095, 0.035, 0.145],
  ].slice(0, colors.length);
  const SQUASH = 0.92;
  const tops = layout.map(([r, x, z], i) => {
    const cherry = new THREE.Mesh(fruitGeometry(r, { squash: SQUASH }), glazedCeramic({ color: colors[i], roughness: 0.22, glazeRoughness: 0.04, name: `cherry-${i}` }));
    const y = rest + r * SQUASH - 0.006; // settled slightly into the dish
    cherry.position.set(x, y, z);
    cherry.rotation.set(0.08 * (i - 1), i * 1.3, -0.06 * (i - 1)); // each sits a little differently
    group.add(cherry);
    return new THREE.Vector3(x, y + r * SQUASH * 0.8, z); // in the stem dimple
  });

  // Stems: curving up from each dimple to a shared knot.
  const knot = new THREE.Vector3(0.03, spec.knot ?? 0.48, -0.04);
  tops.forEach((p, i) => {
    const bow = new THREE.Vector3((p.x - knot.x) * 0.55, 0, (p.z - knot.z) * 0.4);
    const pts = [p, p.clone().add(new THREE.Vector3(0, 0.07, 0)), p.clone().lerp(knot, 0.6).add(bow).add(new THREE.Vector3(0, 0.02 * i, 0)), knot];
    const { geo } = stemGeometry(pts, 0.011, { taper: 0.25, segments: 40 });
    group.add(new THREE.Mesh(geo, brass));
  });
  const nub = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), brass);
  nub.position.copy(knot);
  group.add(nub);

  // A single brass leaf from the knot.
  const leafGeo = petalGeometry({ length: 0.2, width: 0.07, cup: 0.25, curl: 0.35, pointed: 0.6 });
  leafGeo.deleteAttribute('color');
  const leaf = new THREE.Mesh(leafGeo, brass.clone());
  leaf.material.side = THREE.DoubleSide;
  leaf.position.copy(knot);
  leaf.rotation.set(0.3, 0.5, -1.3); // out to the right, almost level, slightly toward the viewer
  group.add(leaf);

  return { group };
}
