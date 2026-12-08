import * as THREE from 'three';
import { noise3 } from './lib/organic.js';

/**
 * An ellipsoid with a gentle hand-modelled wobble, coloured from `top` to
 * `belly` by how much each point faces forward and down (vertex colours).
 */
function body(radii, { top, belly, bellyBias = 0, seed = 1, segments = 48 }) {
  const geo = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75));
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const a = new THREE.Color(top);
  const b = new THREE.Color(belly);
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const wob = 1 + 0.025 * (noise3(v.x * 3 + seed, v.y * 3, v.z * 3, seed) - 0.5);
    const t = THREE.MathUtils.smoothstep(v.z * 0.8 - v.y * 0.7 + bellyBias, 0.1, 0.75);
    c.copy(a).lerp(b, t);
    col.set([c.r, c.g, c.b], i * 3);
    p.setXYZ(i, v.x * radii[0] * wob, v.y * radii[1] * wob, v.z * radii[2] * wob);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * A handmade glazed-ceramic frog, seated: a pear-shaped body tilted up at the
 * front, a broad head with domed eyes, folded haunches and small front feet.
 * Deep moss glaze with a lighter belly, a quiet carved mouth line and dark
 * glossy pupils: decorative rather than cartoonish.
 * spec:
 *   size     overall height, about (default 0.42)
 *   glaze    { top, belly, eye, iris, pupil } colours
 * Base at y = 0, facing +z.
 */
export function createCeramicFrog(spec) {
  const group = new THREE.Group();
  const k = (spec.size ?? 0.42) / 0.42;
  const g = { top: '#2f4a25', belly: '#6d8a48', eye: '#3c5a2c', iris: '#b0872c', pupil: '#1c140a', ...spec.glaze };
  const glaze = new THREE.MeshPhysicalMaterial({ name: 'frog-glaze', color: '#ffffff', vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const plain = (color, name, extra = {}) => new THREE.MeshPhysicalMaterial({ name, color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, ...extra });
  const s = (x) => x * k;

  // Body: pear-shaped, wider low down, tilted up toward the front.
  const torso = new THREE.Mesh(body([s(0.21), s(0.16), s(0.2)], { top: g.top, belly: g.belly, bellyBias: -0.12, seed: 2 }), glaze);
  torso.position.set(0, s(0.16), s(-0.03));
  torso.rotation.x = -0.3;
  group.add(torso);

  // Haunches: folded back legs, broad and low on each side.
  [-1, 1].forEach((side) => {
    const haunch = new THREE.Mesh(body([s(0.1), s(0.085), s(0.15)], { top: g.top, belly: g.top, seed: 5 + side }), glaze);
    haunch.position.set(side * s(0.15), s(0.085), s(-0.04));
    haunch.rotation.set(-0.15, side * -0.25, side * 0.25);
    group.add(haunch);
    // Back foot peeking out in front of the haunch.
    const foot = new THREE.Mesh(body([s(0.06), s(0.022), s(0.075)], { top: g.top, belly: g.belly, seed: 9 }), glaze);
    foot.position.set(side * s(0.17), s(0.02), s(0.11));
    foot.rotation.y = side * 0.4;
    group.add(foot);
    // Front leg: a short column down to a small splayed foot.
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(s(0.042), s(0.06), 6, 14), plain(g.top, 'frog-leg'));
    arm.position.set(side * s(0.08), s(0.075), s(0.125));
    arm.rotation.set(0.25, 0, side * 0.12);
    group.add(arm);
    const hand = new THREE.Mesh(body([s(0.045), s(0.018), s(0.05)], { top: g.top, belly: g.belly, seed: 12 }), glaze);
    hand.position.set(side * s(0.085), s(0.016), s(0.155));
    group.add(hand);
  });

  // Head: broad and flattened, set forward on the body.
  const head = new THREE.Group();
  head.position.set(0, s(0.29), s(0.07));
  head.rotation.x = -0.12;
  group.add(head);
  head.add(new THREE.Mesh(body([s(0.165), s(0.09), s(0.138)], { top: g.top, belly: g.belly, bellyBias: -0.05, seed: 4 }), glaze));
  // Carved mouth line: a thin dark groove around the front of the head.
  // A wide, shallow line wrapping round the front of the head: a glaze groove, not a drawn-on smile.
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(s(0.142), s(0.0032), 6, 64, Math.PI * 0.8), plain('#22331b', 'frog-mouth', { clearcoat: 0.6 }));
  mouth.rotation.set(Math.PI / 2, 0, Math.PI * 0.1);
  mouth.scale.set(1, 0.93, 1);
  mouth.position.set(0, s(-0.022), s(0.004));
  head.add(mouth);
  // Eyes: domed lids with dark glossy pupils, looking slightly outward.
  [-1, 1].forEach((side) => {
    const lid = new THREE.Mesh(new THREE.SphereGeometry(s(0.05), 28, 20), plain(g.eye, 'frog-eyelid'));
    lid.position.set(side * s(0.085), s(0.07), s(0.03));
    head.add(lid);
    // Painted eye: an amber-glazed iris with a small dark pupil, set into the front of the lid.
    const iris = new THREE.Mesh(new THREE.SphereGeometry(s(0.03), 24, 16), plain(g.iris, 'frog-iris', { roughness: 0.15 }));
    iris.position.set(side * s(0.097), s(0.078), s(0.06));
    head.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(s(0.015), 16, 12), plain(g.pupil, 'frog-pupil', { roughness: 0.08 }));
    pupil.position.set(side * s(0.103), s(0.081), s(0.082));
    head.add(pupil);
  });

  return { group };
}
