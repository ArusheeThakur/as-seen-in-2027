import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from './config.js';
import { walnutTextures, pageEdgesTexture, glowTexture } from './textures.js';

// Low mid-century walnut console: two rounded drawer cabinets with an open
// shelf between them, on splayed brass legs. The TV sits on top.
const W = 6.6; // overall width
const D = 2.3; // depth
const BODY_H = 0.95; // carcass height
const LEG_H = 0.55; // floor to underside of carcass
const CAB_W = 1.5; // end cabinet width
const SLAB = 0.1; // top / bottom slab thickness
export const STAND_TOP = LEG_H + BODY_H;

const walnut = walnutTextures();

/** Oiled walnut: satin, not lacquered. Pores are rougher than the surface around them. */
function horizontalWood(tint = '#ffffff') {
  return new THREE.MeshPhysicalMaterial({
    map: walnut.map,
    color: tint,
    roughness: 1, // scaled by the roughness map (~0.46 surface, ~0.7 in the pores)
    roughnessMap: walnut.roughness,
    bumpMap: walnut.roughness,
    bumpScale: 0.6,
    clearcoat: 0.3,
    clearcoatRoughness: 0.38,
    sheen: 0.25,
    sheenColor: new THREE.Color('#c58a5a'),
    sheenRoughness: 0.5,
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

/**
 * A hardback lying flat, spine facing the camera: boards that overhang the
 * page block, ruled page edges, and a rounded spine with foil bands and a label.
 */
function book(w, h, d, cover, pages, foil) {
  const g = new THREE.Group();
  const board = 0.016;
  const overhang = 0.018;
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, board, d, 2, 0.006), cover);
  top.position.y = h / 2 - board / 2;
  const bottom = top.clone();
  bottom.position.y = -h / 2 + board / 2;
  const spine = new THREE.Mesh(new RoundedBoxGeometry(w, h + 0.004, 0.045, 3, 0.02), cover);
  spine.position.z = d / 2 - 0.02;
  const block = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * overhang, h - 2 * board, d - 0.03 - overhang), pages);
  block.position.z = -overhang / 2;
  g.add(top, bottom, spine, block);
  // Foil bands near each end of the spine and a small label in the middle.
  [-1, 1].forEach((sx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.014, h * 0.72, 0.004), foil);
    band.position.set(sx * (w / 2 - 0.09), 0, d / 2 + 0.004);
    g.add(band);
  });
  const label = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h * 0.42, 0.004), pages);
  label.position.set(0, 0, d / 2 + 0.004);
  g.add(label);
  return g;
}

/** Stack books with small, uneven offsets so it doesn't look machine-placed. */
function stack(specs, mats, pages, foil, seed) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  const group = new THREE.Group();
  let y = 0;
  specs.forEach(([w, h, d, mi]) => {
    const b = book(w, h, d, mats[mi], pages, foil);
    b.position.set(rand() * 0.09, y + h / 2, rand() * 0.07);
    b.rotation.y = rand() * 0.16;
    group.add(b);
    y += h;
  });
  return group;
}

export function createStand() {
  const group = new THREE.Group();
  group.name = 'stand';
  const wood = horizontalWood('#ffffff');
  const drawerWood = horizontalWood('#d9b9a0'); // drawer fronts a shade deeper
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

  // ---------- props: two book stacks, a mushroom lamp and a glass vase ----------
  // All prop colours are set per channel by room.js from LINEUP[ch].accessories.
  const pageTex = pageEdgesTexture();
  pageTex.repeat.set(1, 6);
  const pages = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.92 });
  const foil = new THREE.MeshStandardMaterial({ color: PALETTE.brass, metalness: 0.9, roughness: 0.3 });
  const bookMats = Array.from({ length: 4 }, () => new THREE.MeshStandardMaterial({ roughness: 0.68 }));
  const shelfY = LEG_H + SLAB;
  const props = []; // footprints for contact shadows on the stand

  // Stack in the open shelf.
  const stackA = stack(
    [
      [1.05, 0.15, 0.72, 0],
      [0.95, 0.12, 0.66, 1],
      [0.88, 0.16, 0.6, 2],
      [0.8, 0.1, 0.56, 3],
    ],
    bookMats,
    pages,
    foil,
    7,
  );
  stackA.scale.setScalar(1.15);
  stackA.position.set(0, shelfY, 0.25);
  group.add(stackA);

  // Stack on top, right of the TV; the lamp stands on it.
  const rightX = W / 2 - 0.45;
  const stackB = stack(
    [
      [0.8, 0.13, 0.6, 1],
      [0.72, 0.11, 0.54, 3],
      [0.66, 0.12, 0.5, 0],
    ],
    bookMats,
    pages,
    foil,
    19,
  );
  const stackZ = 0.2;
  const stackH = 0.13 + 0.11 + 0.12;
  stackB.position.set(rightX, STAND_TOP, stackZ);
  group.add(stackB);
  props.push({ x: rightX, z: stackZ, size: 1.0 });

  // Mushroom lamp on top of the stand, standing on the right-hand book stack.
  const lamp = new THREE.Group();
  const shade = new THREE.MeshPhysicalMaterial({
    roughness: 0.35,
    clearcoat: 0.6,
    emissiveIntensity: 0.6,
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
  lamp.scale.setScalar(1.2);
  const lampZ = stackZ;
  lamp.position.set(rightX, STAND_TOP + stackH, lampZ);
  group.add(lamp);

  // Warm glow: a real light under the shade, plus a soft pool on the walnut.
  const glowLight = new THREE.PointLight('#ffffff', 7, 4, 2);
  glowLight.position.set(rightX, STAND_TOP + stackH + 0.3, lampZ + 0.1);
  group.add(glowLight);
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTexture(),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.9), glowMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(rightX - 0.35, STAND_TOP + 0.004, lampZ + 0.15);
  pool.renderOrder = 2;
  group.add(pool);

  // Sculptural glass vase, left of the TV.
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
  const vaseGeo = new THREE.LatheGeometry(profile, 96);
  // A soft twist in the walls so it reads as sculpted rather than turned.
  const vp = vaseGeo.attributes.position;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const y = vp.getY(i);
    const z = vp.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.07 * Math.sin(3 * a + y * 3.5);
    vp.setXYZ(i, x * k, y, z * k);
  }
  vaseGeo.computeVertexNormals();
  // Tinted clear glass: see-through body, bright reflections on the curves.
  const vaseMat = new THREE.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.38,
    roughness: 0.04,
    metalness: 0,
    ior: 1.48,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vase = new THREE.Mesh(vaseGeo, vaseMat);
  vase.scale.setScalar(1.25);
  vase.renderOrder = 3;
  const vaseX = -(W / 2 - 0.45);
  vase.position.set(vaseX, STAND_TOP, 0.15);
  group.add(vase);
  props.push({ x: vaseX, z: 0.15, size: 0.75 });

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
    props,
    materials: { books: bookMats, shade, glow: glowMat, vase: vaseMat },
    lampLight: glowLight,
  };
}
