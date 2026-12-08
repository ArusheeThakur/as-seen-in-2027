import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from './config.js';
import { walnutTextures } from './textures.js';

// Low mid-century walnut console: two rounded drawer cabinets with an open
// shelf between them, on splayed brass legs. The TV sits on top.
const W = 7.8; // overall width (~18% wider than the first pass, same height and depth)
const D = 2.3; // depth
const BODY_H = 0.95; // carcass height
const LEG_H = 0.55; // floor to underside of carcass
const CAB_W = 1.75; // end cabinet width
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

  group.updateMatrixWorld(true);
  const footprints = feet.map((f) => {
    const p = f.getWorldPosition(new THREE.Vector3());
    return { x: p.x, z: p.z };
  });

  return {
    group,
    feet: footprints,
    size: { w: W, d: D, top: STAND_TOP },
    // Named places for channel accessories (stand-local; the stand sits at the
    // origin, x right, y up, z toward the camera). Each is the centre of a free
    // patch of surface; an accessory's position is an offset from it.
    //   top-*    on the cabinet tops either side of the TV: ~1.5 wide, ~2.0 deep.
    //            The TV body overhangs the inner ~0.2, so nudge tall pieces
    //            outboard (x away from the TV) to keep them off its silhouette.
    //   shelf-*  on the open shelf: ~1.4 wide each, ~2.0 deep, 0.75 clear height.
    slots: {
      'top-left': new THREE.Vector3(-(W / 2 - CAB_W / 2), STAND_TOP, 0.1),
      'top-right': new THREE.Vector3(W / 2 - CAB_W / 2, STAND_TOP, 0.1),
      'shelf-left': new THREE.Vector3(-(midW / 2 - 0.95), LEG_H + SLAB, 0.2),
      'shelf-center': new THREE.Vector3(0, LEG_H + SLAB, 0.2),
      'shelf-right': new THREE.Vector3(midW / 2 - 0.95, LEG_H + SLAB, 0.2),
    },
    shelfHeight: BODY_H - 2 * SLAB,
    // Materials by role, for per-channel finishes (see finish.js).
    materials: { wood, drawerWood, metal: brass },
  };
}
