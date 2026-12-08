import * as THREE from 'three';
import { turnedGeometry } from './lib/shapes.js';
import { stoneGeometry, mossTufts } from './lib/organic.js';

/**
 * A low sculpture of weathered stones in a shallow ceramic tray, with moss
 * growing over parts of them in irregular patches.
 * spec:
 *   stones  [{ x, z, size: [w, h, d], cover (0-1 moss), rotate (deg) }]
 *   stone   [dark, light] colours
 *   moss    greens for the tufts
 *   tray    { color, radius } (false for none)
 *   seed
 * Base at y = 0.
 */
export function createMossStones(spec) {
  const group = new THREE.Group();
  const seed = spec.seed ?? 3;
  const tray = spec.tray === false ? null : { color: '#2a2622', radius: 0.46, ...spec.tray };
  let lift = 0;
  if (tray) {
    const R = tray.radius;
    group.add(
      new THREE.Mesh(
        turnedGeometry([
          [0, 0],
          [R * 0.86, 0],
          [R * 0.94, 0.012],
          [R, 0.045],
          [R * 0.985, 0.055],
          [R * 0.93, 0.03],
          [0, 0.024],
        ]),
        new THREE.MeshPhysicalMaterial({ name: 'tray', color: tray.color, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      ),
    );
    lift = 0.024;
  }

  const mat = new THREE.MeshStandardMaterial({ name: 'stone', vertexColors: true, roughness: 0.88 });
  (spec.stones ?? [
    { x: -0.1, z: -0.03, size: [0.46, 0.3, 0.36], cover: 0.55, rotate: 20 },
    { x: 0.2, z: 0.08, size: [0.3, 0.2, 0.26], cover: 0.35, rotate: -35 },
    { x: 0.04, z: 0.2, size: [0.18, 0.1, 0.15], cover: 0.1, rotate: 60 },
  ]).forEach((st, i) => {
    const { geometry, mossPoints } = stoneGeometry({ size: st.size, seed: seed + i * 13, colors: spec.stone ?? ['#5b5248', '#a1968a'], moss: { cover: st.cover ?? 0.4 } });
    const stone = new THREE.Mesh(geometry, mat);
    stone.position.set(st.x, lift - 0.004, st.z);
    stone.rotation.y = THREE.MathUtils.degToRad(st.rotate ?? 0);
    const area = st.size[0] * st.size[2];
    if (mossPoints.length) stone.add(mossTufts(mossPoints, { count: Math.round(6000 * area * (st.cover ?? 0.4) / 0.4), size: 0.013, seed: seed + 30 + i, colors: spec.moss }));
    group.add(stone);
  });

  return { group };
}
