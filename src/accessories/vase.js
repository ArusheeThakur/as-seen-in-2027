import * as THREE from 'three';
import { contactShadow } from './shared.js';

/**
 * A curved, pointed blade (lily petal or leaf). Base at the origin, extends
 * along +y, cups across its width and curls back toward +z near the tip.
 */
function bladeGeometry(length, width, curl, cup = 0.25) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getX(i) * 2; // -1..1 across
    const u = p.getY(i) + 0.5; // 0..1 along
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(u * 1.05, 1)), 0.75) * (1 - 0.25 * u);
    const x = v * w;
    const y = length * u;
    const z = curl * length * u * u * u - cup * w * v * v * 2;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** One lily head: six recurved petals, stamens and a pistil, facing +y. */
function lilyHead(petalMat, stamenMat, antherMat) {
  const head = new THREE.Group();
  const wide = bladeGeometry(0.3, 0.11, 0.95, 0.38);
  const narrow = bladeGeometry(0.31, 0.085, 1.05, 0.34);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(i % 2 ? narrow : wide, petalMat);
    petal.rotation.x = 0.85 + (i % 2) * 0.12; // open outward
    arm.add(petal);
    head.add(arm);
  }
  const filament = new THREE.CylinderGeometry(0.0035, 0.0035, 0.2, 5);
  filament.translate(0, 0.1, 0);
  const anther = new THREE.CapsuleGeometry(0.008, 0.03, 3, 6);
  anther.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 6) * Math.PI * 2 + 0.3;
    const f = new THREE.Mesh(filament, stamenMat);
    f.rotation.x = 0.32;
    const a = new THREE.Mesh(anther, antherMat);
    a.position.y = 0.2;
    f.add(a);
    arm.add(f);
    head.add(arm);
  }
  const pistil = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.24, 6), stamenMat);
  pistil.position.y = 0.12;
  head.add(pistil);
  return head;
}

/**
 * Frosted translucent glass vase with an asymmetric arrangement of lilies on
 * curved stems with a few leaves. Flowers lean away from the TV (toward -x).
 * spec: { tint, flowers: { petals, stems, count } }
 */
export function createVase(spec) {
  const group = new THREE.Group();

  // ---------- vase ----------
  const profile = new THREE.SplineCurve(
    [
      [0.0, 0.0],
      [0.17, 0.0],
      [0.29, 0.22],
      [0.2, 0.5],
      [0.13, 0.68],
      [0.21, 0.88],
      [0.17, 1.02],
      [0.2, 1.1],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
  ).getPoints(80);
  const geo = new THREE.LatheGeometry(profile, 96);
  const vp = geo.attributes.position;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const y = vp.getY(i);
    const z = vp.getZ(i);
    const k = 1 + 0.07 * Math.sin(3 * Math.atan2(z, x) + y * 3.5);
    vp.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  // Frosted glass: diffuse, softly glowing body with a satin sheen; stems show through faintly.
  const glass = new THREE.MeshPhysicalMaterial({
    color: spec.tint,
    transparent: true,
    opacity: 0.68,
    roughness: 0.55,
    ior: 1.48,
    sheen: 0.6,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color('#ffffff'),
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    emissive: spec.tint,
    emissiveIntensity: 0.12,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vase = new THREE.Mesh(geo, glass);
  const VS = 1.2;
  vase.scale.setScalar(VS);
  vase.renderOrder = 3;
  group.add(vase);
  group.add(contactShadow(0.95, 0.65));

  // ---------- lilies ----------
  const f = spec.flowers;
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: f.petals,
    roughness: 0.55,
    sheen: 0.8,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.35,
    emissive: f.petals,
    emissiveIntensity: 0.12, // a little light passing through the petals
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({ color: f.stems, roughness: 0.6 });
  const leafMat = new THREE.MeshStandardMaterial({ color: f.stems, roughness: 0.55, side: THREE.DoubleSide });
  const stamenMat = new THREE.MeshStandardMaterial({ color: '#e9f0d8', roughness: 0.6 });
  const antherMat = new THREE.MeshStandardMaterial({ color: '#b98a44', roughness: 0.7 });

  const mouth = new THREE.Vector3(0, 1.1 * VS, 0);
  // [head position, facing direction, sideways bend of the stem, leaves along it]; deliberately uneven.
  const blooms = [
    [new THREE.Vector3(-0.5, 2.45, 0.05), new THREE.Vector3(-0.8, 0.5, 0.35), -0.12, [0.45]],
    [new THREE.Vector3(0.02, 2.85, -0.12), new THREE.Vector3(0.05, 0.75, 0.65), 0.06, [0.35, 0.6]],
    [new THREE.Vector3(-0.24, 2.05, 0.3), new THREE.Vector3(-0.4, 0.55, 0.75), -0.06, []],
  ].slice(0, f.count ?? 3);

  const up = new THREE.Vector3(0, 1, 0);
  blooms.forEach(([headPos, facing, bend, leaves], i) => {
    facing.normalize();
    const start = mouth.clone().add(new THREE.Vector3((i - 1) * 0.04, -0.45, (i % 2) * 0.04));
    const lip = mouth.clone().add(new THREE.Vector3((i - 1) * 0.05, 0.12, 0));
    const preHead = headPos.clone().sub(facing.clone().multiplyScalar(0.22));
    // Gentle single bow from the vase mouth to just behind the flower: no kinks.
    const mid = lip.clone().lerp(preHead, 0.5).add(new THREE.Vector3(bend, 0, 0));
    const curve = new THREE.CatmullRomCurve3([start, lip, mid, preHead, headPos], false, 'centripetal');
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.014, 6, false), stemMat));

    const head = lilyHead(petalMat, stamenMat, antherMat);
    head.position.copy(headPos);
    head.quaternion.setFromUnitVectors(up, facing);
    head.scale.setScalar(1.3 - i * 0.1);
    group.add(head);

    leaves.forEach((t, j) => {
      const at = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const side = new THREE.Vector3(j % 2 ? 0.8 : -0.9, 0, j % 2 ? 0.3 : 0.4).normalize();
      const dir = tangent.clone().multiplyScalar(0.55).add(side).normalize();
      const leaf = new THREE.Mesh(bladeGeometry(0.42, 0.05, 0.35, 0.3), leafMat);
      leaf.position.copy(at);
      leaf.quaternion.setFromUnitVectors(up, dir);
      group.add(leaf);
    });
  });

  return {
    group,
    update(next, { toColor }) {
      toColor(glass.color, next.tint);
      toColor(glass.emissive, next.tint);
      toColor(petalMat.color, next.flowers.petals);
      toColor(petalMat.emissive, next.flowers.petals);
      toColor(stemMat.color, next.flowers.stems);
      toColor(leafMat.color, next.flowers.stems);
    },
    sameShape: (next) => (next.flowers?.count ?? 3) === (f.count ?? 3),
  };
}
