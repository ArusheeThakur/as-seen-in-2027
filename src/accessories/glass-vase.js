import * as THREE from 'three';
import { glass, botanical } from './lib/materials.js';
import { shellGeometry, petalGeometry, stemGeometry, seeded } from './lib/shapes.js';

// Undulating hourglass silhouette, [radius, height] for a 0.95-tall vase.
const SILHOUETTE = [
  [0.19, 0.0],
  [0.27, 0.04],
  [0.31, 0.15],
  [0.28, 0.32],
  [0.18, 0.5],
  [0.155, 0.6],
  [0.19, 0.72],
  [0.235, 0.84],
  [0.215, 0.92],
  [0.185, 0.95],
];

/**
 * One stylised orchid, facing +z: three sepals, two broad petals, a ruffled
 * lip and a small column. Rounded, cupped petals with soft colour variation.
 */
function orchid(mat, columnMat, colors, seed) {
  const rand = seeded(seed * 97 + 13);
  const head = new THREE.Group();
  const add = (angleDeg, opts, tilt) => {
    const arm = new THREE.Group();
    arm.rotation.z = THREE.MathUtils.degToRad(angleDeg - 90);
    const m = new THREE.Mesh(petalGeometry({ ...opts, seed: seed + angleDeg }), mat);
    m.rotation.x = tilt; // open slightly toward the viewer
    arm.add(m);
    head.add(arm);
  };
  const j = () => 0.92 + rand() * 0.16; // a little irregularity, petal to petal
  // Sepals: narrower, slightly recurved.
  [92, 212, 328].forEach((a) =>
    add(a + (rand() - 0.5) * 10, { length: 0.2 * j(), width: 0.072, cup: 0.35, curl: -0.18, pointed: 0.2, colors: colors.petals }, 0.22),
  );
  // Petals: broad and round.
  [22, 158].forEach((a) =>
    add(a + (rand() - 0.5) * 8, { length: 0.175 * j(), width: 0.11, cup: 0.45, curl: -0.06, colors: colors.petals }, 0.3),
  );
  // Lip: deeper colour, ruffled, curling forward.
  add(270, { length: 0.13, width: 0.09, cup: 0.9, curl: 0.55, ruffle: 0.3, colors: colors.lip }, 0.55);
  // Column.
  const column = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.035, 4, 10), columnMat);
  column.rotation.x = Math.PI / 2 - 0.4;
  column.position.set(0, 0.012, 0.03);
  head.add(column);
  return head;
}

/**
 * Sculptural glass vase with an asymmetric orchid arrangement.
 * spec:
 *   height   vase height (flowers scale with it), default 0.95
 *   lean     -1 = flowers lean toward -x (use on the left of the TV), 1 = toward +x
 *   glass    { color, attenuationColor, transmission, roughness, thickness, attenuationDistance, emissive, emissiveIntensity }
 *   flowers  { petals: [throat, mid, edge], lip: [throat, edge], column, stems, leaves }
 */
export function createGlassVase(spec) {
  const group = new THREE.Group();
  const H = spec.height ?? 0.95;
  const k = H / 0.95;
  const L = spec.lean ?? -1;
  const f = spec.flowers;

  // ---------- vase: thick hollow glass ----------
  const vaseMat = glass({ attenuationDistance: 0.3, thickness: 0.3, ...spec.glass, name: 'vase-glass' });
  const vase = new THREE.Mesh(
    shellGeometry(
      SILHOUETTE.map(([r, y]) => [r * k, y * k]),
      { thickness: 0.032 * k, baseThickness: 0.07 * k, open: 'top' },
    ),
    vaseMat,
  );
  group.add(vase);

  if (!f) return { group };

  // ---------- flowers ----------
  const petalMat = botanical({ roughness: 0.5, sheen: 0.35, sheenColor: f.petals[2], translucency: 0.1, name: 'petals' });
  const columnMat = new THREE.MeshStandardMaterial({ name: 'column', color: f.column ?? '#f1e4d6', roughness: 0.5 });
  const stemMat = new THREE.MeshStandardMaterial({ name: 'stems', color: f.stems, roughness: 0.62 });
  const leafMat = botanical({ roughness: 0.5, sheen: 0.3, translucency: 0.04, name: 'leaves' });

  const V = (x, y, z) => new THREE.Vector3(x * L, y, z).multiplyScalar(k);
  const mouth = 0.95 * k;
  // [head, facing, extra lift on the stem's bow] - deliberately uneven heights and angles.
  const blooms = [
    [V(0.3, 1.86, 0.06), new THREE.Vector3(0.35 * L, 0.18, 1), 0.06],
    [V(0.64, 1.53, 0.17), new THREE.Vector3(0.7 * L, 0.06, 1), 0.2],
    [V(-0.07, 1.4, 0.27), new THREE.Vector3(-0.12 * L, 0.12, 1), 0.04],
  ].slice(0, f.count ?? 3);
  const up = new THREE.Vector3(0, 0, 1);

  blooms.forEach(([head, facing, lift], i) => {
    facing.normalize();
    const start = new THREE.Vector3((i - 1) * 0.03 * k, 0.25 * k, (i - 1) * 0.02 * k);
    const lip = new THREE.Vector3((i - 1) * 0.035 * k, mouth, (i % 2) * 0.03 * k);
    const behind = head.clone().sub(facing.clone().multiplyScalar(0.09 * k));
    const mid = lip.clone().lerp(behind, 0.5).add(new THREE.Vector3(0.06 * L * k, lift * k, 0));
    const { geo } = stemGeometry([start, lip, mid, behind, head.clone().sub(facing.clone().multiplyScalar(0.015 * k))], 0.013 * k);
    group.add(new THREE.Mesh(geo, stemMat));

    const bloom = orchid(petalMat, columnMat, f, i + 1);
    bloom.position.copy(head);
    bloom.quaternion.setFromUnitVectors(up, facing);
    bloom.rotateZ((i - 1) * 0.25); // each turned a little differently
    bloom.scale.setScalar(k * (1.12 - i * 0.07));
    group.add(bloom);
  });

  // Two buds on a short spray above the tallest flower.
  if ((f.count ?? 3) >= 1) {
    const b0 = blooms[0][0];
    const spray = [b0.clone().add(V(-0.06, -0.12, -0.05)), b0.clone().add(V(0.0, 0.0, -0.07)), b0.clone().add(V(0.09, 0.12, -0.06)), V(0.42, 2.0, 0.0)];
    const { geo, curve } = stemGeometry(spray, 0.009 * k, { taper: 0.5 });
    group.add(new THREE.Mesh(geo, stemMat));
    const budMat = new THREE.MeshPhysicalMaterial({ name: 'buds', color: f.petals[1], roughness: 0.5, sheen: 0.6 });
    [
      [1, 0.03],
      [0.72, 0.024],
    ].forEach(([t, r]) => {
      const bud = new THREE.Mesh(new THREE.SphereGeometry(r * k, 16, 12), budMat);
      bud.scale.set(1, 1.35, 1);
      bud.position.copy(curve.getPointAt(t));
      bud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(t));
      group.add(bud);
    });
  }

  // Leaves: a few long, arching blades spilling over the rim.
  [
    [-62, 0.44, 0.5, 0.75],
    [-135, 0.38, 0.45, 0.85],
    [38, 0.3, 0.6, 0.7],
  ].forEach(([deg, len, lean, curl], i) => {
    const holder = new THREE.Group();
    holder.position.set(0, mouth - 0.02 * k, 0);
    holder.rotation.y = THREE.MathUtils.degToRad(L < 0 ? deg : -deg); // mirrored for a right-hand vase
    const leaf = new THREE.Mesh(
      petalGeometry({ length: len * k, width: 0.07 * k, cup: 0.35, curl, pointed: 0.7, colors: [f.leaves, f.stems], seed: i * 3 }),
      leafMat,
    );
    leaf.rotation.x = lean; // grow up and outward, then curl over
    leaf.position.z = 0.1 * k;
    holder.add(leaf);
    group.add(holder);
  });

  return { group };
}
