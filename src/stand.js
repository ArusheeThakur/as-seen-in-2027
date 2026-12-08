import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from './config.js';
import { woodTexture } from './textures.js';

// Low mid-century walnut console: two rounded drawer cabinets with an open
// shelf between them, on splayed brass legs. The TV sits on top.
const W = 6.6; // overall width
const D = 2.3; // depth
const BODY_H = 0.95; // carcass height
const LEG_H = 0.55; // floor to underside of carcass
const CAB_W = 1.5; // end cabinet width
const SLAB = 0.1; // top / bottom slab thickness
export const STAND_TOP = LEG_H + BODY_H;

function horizontalWood(shade = 1) {
  const map = woodTexture();
  map.center.set(0.5, 0.5);
  map.rotation = Math.PI / 2; // grain runs along the length of the console
  return new THREE.MeshPhysicalMaterial({
    map,
    color: new THREE.Color(shade, shade, shade),
    roughness: 0.48,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
}

function brassMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: PALETTE.brass,
    metalness: 0.8,
    roughness: 0.2,
    clearcoat: 0.8,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.2,
    emissive: '#5a370c',
    emissiveIntensity: 0.45,
  });
}

/** A hardback lying flat, spine facing the camera. Returns the group and its cover material. */
function book(w, h, d, cover, pages) {
  const g = new THREE.Group();
  const board = 0.014;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, board, d), cover);
  top.position.y = h / 2 - board / 2;
  const bottom = top.clone();
  bottom.position.y = -h / 2 + board / 2;
  const spine = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.03, 2, 0.012), cover);
  spine.position.z = d / 2 - 0.015;
  const block = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, h - 2 * board, d - 0.04), pages);
  block.position.z = -0.01;
  g.add(top, bottom, spine, block);
  return g;
}

export function createStand() {
  const group = new THREE.Group();
  group.name = 'stand';
  const wood = horizontalWood(1);
  const drawerWood = horizontalWood(0.82);
  const brass = brassMaterial();

  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };

  // ---------- carcass ----------
  const midW = W - 2 * CAB_W + 0.3; // slabs tuck into the cabinets
  const cy = LEG_H + BODY_H / 2;
  add(new RoundedBoxGeometry(midW, SLAB, D, 3, 0.03), wood, 0, STAND_TOP - SLAB / 2, 0);
  add(new RoundedBoxGeometry(midW, SLAB, D, 3, 0.03), wood, 0, LEG_H + SLAB / 2, 0);
  add(new THREE.BoxGeometry(midW, BODY_H - 2 * SLAB, 0.05), drawerWood, 0, cy, -D / 2 + 0.06);

  [-1, 1].forEach((sx) => {
    const x = sx * (W / 2 - CAB_W / 2);
    add(new RoundedBoxGeometry(CAB_W, BODY_H, D, 8, 0.16), wood, x, cy, 0);
    // Drawer front, set just proud of the cabinet face, with a slim brass pull.
    add(new RoundedBoxGeometry(CAB_W - 0.3, BODY_H - 0.26, 0.04, 3, 0.015), drawerWood, x + sx * 0.02, cy, D / 2 + 0.005);
    const pull = add(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 16), brass, x + sx * 0.02, cy + 0.12, D / 2 + 0.05);
    pull.rotation.z = Math.PI / 2;
  });

  // ---------- splayed brass legs ----------
  const SPLAY_X = 0.3;
  const SPLAY_Z = 0.12;
  const len = LEG_H / (Math.cos(SPLAY_X) * Math.cos(SPLAY_Z));
  const legGeo = new THREE.CylinderGeometry(0.075, 0.038, len, 28);
  const capGeo = new THREE.CylinderGeometry(0.042, 0.046, 0.04, 24);
  const mountGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 32);
  const feet = [];
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const mount = add(mountGeo, brass, sx * (W / 2 - 0.5), LEG_H - 0.01, sz * (D / 2 - 0.38));
    const shaft = new THREE.Group();
    shaft.rotation.set(-sz * SPLAY_Z, 0, sx * SPLAY_X);
    const leg = new THREE.Mesh(legGeo, brass);
    leg.position.y = -len / 2;
    const cap = new THREE.Mesh(capGeo, brass);
    cap.position.y = -len;
    shaft.add(leg, cap);
    mount.add(shaft);
    feet.push(cap);
  });

  // ---------- props: two book stacks and a mushroom lamp ----------
  const pages = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.9 });
  const bookMats = Array.from({ length: 5 }, () => new THREE.MeshStandardMaterial({ roughness: 0.62 }));

  const shelfY = LEG_H + SLAB;
  const stackA = new THREE.Group();
  [
    [1.05, 0.15, 0.72, 0, 0.03],
    [0.95, 0.12, 0.66, 1, -0.05],
    [0.86, 0.14, 0.6, 2, 0.04],
  ].reduce((y, [w, h, d, mi, rot]) => {
    const b = book(w, h, d, bookMats[mi], pages);
    b.position.y = y + h / 2;
    b.rotation.y = rot;
    stackA.add(b);
    return y + h;
  }, 0);
  stackA.scale.setScalar(1.2);
  stackA.position.set(-1.1, shelfY, 0.25);
  group.add(stackA);

  const stackB = new THREE.Group();
  [
    [0.82, 0.13, 0.62, 3, -0.06],
    [0.72, 0.11, 0.56, 4, 0.05],
  ].reduce((y, [w, h, d, mi, rot]) => {
    const b = book(w, h, d, bookMats[mi], pages);
    b.position.y = y + h / 2;
    b.rotation.y = rot;
    stackB.add(b);
    return y + h;
  }, 0);
  stackB.position.set(W / 2 - 0.62, STAND_TOP, 0.35);
  group.add(stackB);

  const lamp = new THREE.Group();
  const shade = new THREE.MeshPhysicalMaterial({
    color: '#f4ead8',
    roughness: 0.35,
    clearcoat: 0.6,
    emissive: '#ffd9a8',
    emissiveIntensity: 0.55,
  });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 36), brass);
  lampBase.position.y = 0.02;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 20), brass);
  stem.position.y = 0.19;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), shade);
  dome.scale.y = 0.62;
  dome.position.y = 0.33;
  const rim = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), shade);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.33;
  lamp.add(lampBase, stem, dome, rim);
  lamp.scale.setScalar(1.35);
  lamp.position.set(1.05, shelfY, 0.2);
  group.add(lamp);

  const glow = new THREE.PointLight('#ffd6a0', 2.2, 3.2, 2);
  glow.position.set(1.05, shelfY + 0.25, 0.5);
  group.add(glow);

  group.updateMatrixWorld(true);
  const footprints = feet.map((f) => {
    const p = f.getWorldPosition(new THREE.Vector3());
    return { x: p.x, z: p.z };
  });

  return {
    group,
    feet: footprints,
    size: { w: W, d: D, top: STAND_TOP },
    // Recolourable per channel.
    materials: { books: bookMats, shade },
    lampLight: glow,
  };
}
