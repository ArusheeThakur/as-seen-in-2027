import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { velvet, polishedMetal } from './lib/materials.js';

/**
 * A closed, low velvet jewellery box: softly rounded body and lid with a fine
 * dark seam, thin gold piping, a small gold clasp at the front and four tiny
 * gold feet.
 * spec:
 *   size    [width, height, depth], default [0.78, 0.33, 0.5]
 *   velvet  { color, sheenColor, roughness }
 *   gold    { color, roughness }
 */
export function createJewelleryBox(spec) {
  const group = new THREE.Group();
  const [W, H, D] = spec.size ?? [0.78, 0.33, 0.5];
  const cloth = velvet({ color: '#5a0f22', ...spec.velvet, name: 'velvet' });
  const gold = polishedMetal({ color: '#c9a25a', roughness: 0.24, ...spec.gold, name: 'box-gold' });
  const seamMat = new THREE.MeshStandardMaterial({ name: 'seam', color: '#12040a', roughness: 1 });

  const FOOT = 0.028;
  const bodyH = H * 0.6;
  const lidH = H - bodyH - 0.008;
  const r = Math.min(W, D) * 0.09;

  // Feet: small flattened gold buns.
  const footGeo = new THREE.SphereGeometry(0.03, 16, 10);
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const foot = new THREE.Mesh(footGeo, gold);
      foot.scale.set(1, FOOT / 0.06, 1); // squashed to FOOT tall
      foot.position.set(sx * (W / 2 - 0.07), FOOT / 2, sz * (D / 2 - 0.07));
      group.add(foot);
    }),
  );

  const body = new THREE.Mesh(new RoundedBoxGeometry(W, bodyH, D, 4, r), cloth);
  body.position.y = FOOT + bodyH / 2;
  group.add(body);

  // The seam: a dark line between body and lid.
  const seam = new THREE.Mesh(new RoundedBoxGeometry(W - 0.02, 0.012, D - 0.02, 2, r * 0.8), seamMat);
  seam.position.y = FOOT + bodyH + 0.004;
  group.add(seam);

  // Lid: a touch larger than the body, with softer top edges.
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W + 0.012, lidH, D + 0.012, 4, Math.min(r * 1.2, lidH / 2 - 0.001)), cloth);
  lid.position.y = FOOT + bodyH + 0.008 + lidH / 2;
  group.add(lid);

  // Gold piping around the lid's lower edge.
  const piping = new THREE.Mesh(new RoundedBoxGeometry(W + 0.022, 0.012, D + 0.022, 2, r), gold);
  piping.position.y = FOOT + bodyH + 0.014;
  group.add(piping);

  // Clasp: a small gold plate across the seam at the front, with a round catch.
  const clasp = new THREE.Group();
  clasp.position.set(0, FOOT + bodyH + 0.006, D / 2 + 0.008);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.085, 0.014, 2, 0.006), gold);
  clasp.add(plate);
  const catchRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 8, 20), gold);
  catchRing.position.set(0, -0.012, 0.009);
  clasp.add(catchRing);
  group.add(clasp);

  return { group };
}
