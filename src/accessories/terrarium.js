import * as THREE from 'three';
import { glass, waxedWood } from './lib/materials.js';
import { shellGeometry, turnedGeometry, seeded } from './lib/shapes.js';
import { stoneGeometry, mossMound, mossTufts, fernFrond } from './lib/organic.js';

/** A woodland mushroom: a slender, slightly flared stem and a rounded cap with darker gills underneath. */
export function mushroom({ height = 0.24, cap = 0.08, capColor = '#d39a52', stemColor = '#efe4cc', gills = '#8a6a48', lean = 0 } = {}) {
  const group = new THREE.Group();
  const stem = new THREE.Mesh(
    turnedGeometry([
      [0, 0],
      [cap * 0.32, 0],
      [cap * 0.26, height * 0.12],
      [cap * 0.21, height * 0.5],
      [cap * 0.2, height * 0.92],
      [0, height * 0.95],
    ]),
    new THREE.MeshPhysicalMaterial({ name: 'mushroom-stem', color: stemColor, roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') }),
  );
  group.add(stem);
  const capGroup = new THREE.Group();
  capGroup.position.y = height * 0.9;
  capGroup.add(
    new THREE.Mesh(
      turnedGeometry([
        [0, 0.0],
        [cap * 0.9, 0.0],
        [cap, cap * 0.08],
        [cap * 0.93, cap * 0.38],
        [cap * 0.62, cap * 0.7],
        [cap * 0.25, cap * 0.83],
        [0, cap * 0.85],
      ]),
      new THREE.MeshPhysicalMaterial({ name: 'mushroom-cap', color: capColor, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    ),
  );
  const under = new THREE.Mesh(new THREE.CircleGeometry(cap * 0.92, 32), new THREE.MeshStandardMaterial({ name: 'mushroom-gills', color: gills, roughness: 0.9 }));
  under.rotation.x = Math.PI / 2;
  under.position.y = 0.002;
  capGroup.add(under);
  capGroup.rotation.z = lean * 0.6;
  group.add(capGroup);
  group.rotation.z = lean;
  return group;
}

/**
 * A miniature woodland under a glass bell jar: a turned walnut base, a bed of
 * dark soil, moss mounds (fuzzy instanced tufts), a few small stones, woodland
 * mushrooms and a fern, all inside a thin, clear glass dome with a knob.
 * spec:
 *   height   jar height (default 1.55)     radius  jar radius (default 0.46)
 *   glass    glass settings (see lib/materials glass())
 *   wood     base colour       planter  { color, height }: a terracotta planter instead
 *   jar      false to leave off the glass bell jar
 *   mushrooms [{ x, z, height, cap, capColor, lean }]
 *   fern     { x, z, fronds, length }
 *   moss     greens for the moss mounds
 *   seed
 * Base at y = 0.
 */
// Brighter moss than the default, so the planting reads against dark rooms.
const TERRARIUM_GREENS = ['#3a5420', '#4c6a27', '#5b7a2e', '#6e8a38', '#829a42', '#9aae55'];

export function createTerrarium(spec) {
  const group = new THREE.Group();
  const H = spec.height ?? 1.55;
  const R = spec.radius ?? 0.46;
  const seed = spec.seed ?? 7;
  const rand = seeded(seed);

  // Base: either a shallow terracotta planter (the planting sits at its rim),
  // or a turned walnut plinth with a step the glass sits in.
  const planter = spec.planter ? { color: '#a65a37', height: 0.26, ...spec.planter } : null;
  const BASE_H = planter ? planter.height - 0.08 : 0.14; // planting sits down inside the rim
  if (planter) {
    const P = planter.height;
    group.add(
      new THREE.Mesh(
        turnedGeometry([
          [0, 0],
          [R * 0.7, 0],
          [R * 0.86, 0.02],
          [R * 0.98, P * 0.3],
          [R + 0.05, P * 0.72],
          [R + 0.08, P * 0.94],
          [R + 0.07, P],
          [R + 0.035, P],
          [R + 0.02, P * 0.92],
          [R, BASE_H],
          [0, BASE_H],
        ]),
        new THREE.MeshStandardMaterial({ name: 'terracotta', color: planter.color, roughness: 0.88 }),
      ),
    );
  } else group.add(
    new THREE.Mesh(
      turnedGeometry([
        [0, 0],
        [R + 0.09, 0],
        [R + 0.1, 0.02],
        [R + 0.1, BASE_H * 0.55],
        [R + 0.07, BASE_H * 0.7],
        [R + 0.03, BASE_H * 0.72],
        [R + 0.03, BASE_H],
        [0, BASE_H],
      ]),
      waxedWood({ color: spec.wood ?? '#3a2416', roughness: 0.38, clearcoat: 0.5, name: 'terrarium-base' }),
    ),
  );

  // Soil: a low dark mound inside the glass.
  const soil = new THREE.Mesh(
    turnedGeometry([
      [0, 0.04],
      [R * 0.7, 0.03],
      [R - 0.02, 0.005],
      [R - 0.02, 0],
      [0, 0],
    ]),
    new THREE.MeshStandardMaterial({ name: 'soil', color: '#2b1f15', roughness: 1 }),
  );
  soil.position.y = BASE_H;
  group.add(soil);

  const floor = new THREE.Group();
  floor.position.y = BASE_H + 0.01;
  group.add(floor);

  // Moss mounds carpeting most of the floor.
  const mounds = spec.mounds ?? [
    { x: -0.16, z: 0.06, size: [0.46, 0.17, 0.4] },
    { x: 0.18, z: -0.08, size: [0.44, 0.22, 0.38] },
    { x: 0.05, z: 0.2, size: [0.38, 0.11, 0.26] },
    { x: -0.05, z: -0.22, size: [0.4, 0.14, 0.26] },
  ];
  mounds.forEach((m, i) => {
    const mound = mossMound({ size: m.size, seed: seed + i * 11, count: Math.round(2400 * m.size[0] * m.size[2] / 0.12), tuft: 0.012, colors: spec.moss ?? TERRARIUM_GREENS });
    mound.position.set(m.x, -0.01, m.z);
    mound.rotation.y = rand() * Math.PI;
    floor.add(mound);
  });

  // A few small stones, one with a little moss.
  const stoneMat = new THREE.MeshStandardMaterial({ name: 'terrarium-stone', vertexColors: true, roughness: 0.85 });
  (spec.stones ?? [
    { x: 0.27, z: 0.17, size: [0.14, 0.09, 0.12] },
    { x: -0.3, z: -0.12, size: [0.12, 0.08, 0.1] },
    { x: 0.0, z: 0.3, size: [0.09, 0.05, 0.08] },
  ]).forEach((s, i) => {
    const { geometry, mossPoints } = stoneGeometry({ size: s.size, seed: seed + 40 + i, colors: ['#5a5249', '#9b9184'], moss: i === 0 ? { cover: 0.3 } : null, detail: 3 });
    const stone = new THREE.Mesh(geometry, stoneMat);
    stone.position.set(s.x, 0, s.z);
    stone.rotation.y = rand() * Math.PI;
    if (mossPoints.length) stone.add(mossTufts(mossPoints, { count: 160, size: 0.009, seed: seed + 60 }));
    floor.add(stone);
  });

  // Mushrooms, rising from the moss.
  (spec.mushrooms ?? [
    { x: 0.13, z: 0.1, height: 0.46, cap: 0.12, capColor: '#cf9550', lean: -0.08 },
    { x: 0.25, z: 0.02, height: 0.32, cap: 0.095, capColor: '#e0c497', lean: 0.18 },
    { x: 0.04, z: 0.18, height: 0.22, cap: 0.075, capColor: '#b8783a', lean: -0.22 },
  ]).forEach((m) => {
    const mush = mushroom(m);
    mush.position.set(m.x, 0.1, m.z);
    floor.add(mush);
  });

  // A fern towards the back left: fronds from one crown, arching outward.
  const fern = { x: -0.13, z: -0.08, fronds: 7, length: 0.9, ...spec.fern };
  const crown = new THREE.Group();
  crown.position.set(fern.x, 0.14, fern.z);
  for (let i = 0; i < fern.fronds; i++) {
    const frond = fernFrond({ length: fern.length * (0.66 + rand() * 0.48), pairs: 15, arch: 0.5, colors: ['#4a6e26', '#98b850'], seed: seed + 80 + i });
    frond.rotation.order = 'YXZ';
    frond.rotation.y = (i / fern.fronds) * Math.PI * 2 + rand() * 0.4;
    frond.rotation.x = 0.2 + rand() * 0.25; // lean outward (the frond already arches toward its +z)
    crown.add(frond);
  }
  floor.add(crown);

  if (spec.jar === false) return { group };

  // The bell jar: thin clear glass, open at the bottom, with a knob on top.
  const jarMat = glass({
    color: '#f6fbf3',
    attenuationColor: '#cfe2c6',
    attenuationDistance: 2.5,
    transmission: 1,
    roughness: 0.02,
    thickness: 0.15,
    ...spec.glass,
    name: 'bell-jar',
  });
  const jar = new THREE.Mesh(
    shellGeometry(
      [
        [R, 0],
        [R, H * 0.45],
        [R * 0.985, H * 0.66],
        [R * 0.9, H * 0.8],
        [R * 0.68, H * 0.92],
        [R * 0.36, H * 0.985],
        [0, H],
      ],
      { thickness: 0.012, open: 'bottom', segments: 72 },
    ),
    jarMat,
  );
  jar.position.y = BASE_H - 0.02;
  group.add(jar);
  const knob = new THREE.Group();
  knob.position.y = BASE_H - 0.02 + H;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 24), jarMat);
  neck.position.y = 0.02;
  knob.add(neck);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 20), jarMat);
  ball.position.y = 0.09;
  knob.add(ball);
  group.add(knob);

  return { group };
}
