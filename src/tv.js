import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from './config.js';
import { woodTexture, grilleTextures, dialTexture, noiseTexture, nameplateTexture } from './textures.js';

// Overall proportions (world units ≈ feet; this is a deliberately oversized set).
// The front face is laid out from the screen outward: glass -> bezel -> chrome trim,
// then the wood panel beside it, then an even cream margin to the rounded edges.
const SCREEN_W = 2.86;
const SCREEN_H = 2.0;
const BEZEL = 0.1; // bezel border width around the glass
const TRIM = BEZEL + 0.04; // chrome ring offset from the glass edge
const PANEL = { w: 0.7, gap: 0.08 };
const MARGIN = 0.1; // flat cream between the trim/panel and where the edge starts to round
const RADIUS = 0.3;
const FLAT = { x: (SCREEN_W + 2 * TRIM + PANEL.gap + PANEL.w) / 2, y: SCREEN_H / 2 + TRIM }; // usable half-extents
const BODY = { w: 2 * (FLAT.x + RADIUS + MARGIN), h: 2 * (FLAT.y + RADIUS + MARGIN), d: 2.5, r: RADIUS };
const LEG_H = 0.5;
const LEG_X = 1.63; // fixed leg placement, independent of body width
const SCREEN = { w: SCREEN_W, h: SCREEN_H, x: -FLAT.x + TRIM + SCREEN_W / 2, y: 0, bulge: 0.17, n: 4.2 };
// The glass is cut a little larger than the bezel opening so its edge tucks under it.
const TUCK = 0.06;

// Channels 1-12, printed clockwise from the top of the dial in equal 30° steps.
// Later stages map each commercial to one of these.
export const CHANNELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const VOLUME_STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Knob rotation (radians, about the dial's axis) that points at position i of n. */
const detentAngle = (i, n) => -(i / n) * Math.PI * 2;

/** Point on a superellipse (rounded-rect CRT outline) at angle t. */
function squirclePoint(t, w, h, n) {
  const c = Math.cos(t);
  const s = Math.sin(t);
  return new THREE.Vector2(
    Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * (w / 2),
    Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * (h / 2),
  );
}

function squircleShape(w, h, n, segments = 96, clockwise = false) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2 * (clockwise ? -1 : 1);
    pts.push(squirclePoint(t, w, h, n));
  }
  return pts;
}

/**
 * The CRT glass: a dense grid squashed into a superellipse and bulged forward.
 * UVs are planar (straight from x/y) and normals come from the bulge formula,
 * so neither the picture nor the shading creases along the grid's diagonals.
 */
function screenGeometry({ w, h, n, bulge }, seg = 96) {
  const g = new THREE.PlaneGeometry(2, 2, seg, seg);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const nrm = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    const r = Math.max(Math.abs(x), Math.abs(y));
    if (r > 0) {
      const k = r / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n, 1 / n);
      x *= k;
      y *= k;
    }
    const z = bulge * (1 - 0.5 * (x * x + y * y));
    p.setXYZ(i, (x * w) / 2, (y * h) / 2, z);
    uv.setXY(i, x * 0.5 + 0.5, y * 0.5 + 0.5);
    // dz/dX = -bulge * x * 2/w, dz/dY = -bulge * y * 2/h
    v.set((bulge * x * 2) / w, (bulge * y * 2) / h, 1).normalize();
    nrm.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export function createTV() {
  const tv = new THREE.Group();
  tv.name = 'tv';

  // ---------- materials ----------
  const noise = noiseTexture();
  const cream = new THREE.MeshPhysicalMaterial({
    color: PALETTE.cream,
    roughness: 0.32,
    roughnessMap: noise,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    sheen: 0.2,
    sheenColor: new THREE.Color('#fff4dc'),
  });
  const bezel = new THREE.MeshPhysicalMaterial({
    color: PALETTE.bezel,
    side: THREE.DoubleSide,
    roughness: 0.42,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
  });
  const wood = new THREE.MeshPhysicalMaterial({
    map: woodTexture(),
    roughness: 0.5,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: PALETTE.chrome, metalness: 1, roughness: 0.16 });
  const brushed = new THREE.MeshStandardMaterial({ color: '#c4c3bf', metalness: 1, roughness: 0.32 });
  const brass = new THREE.MeshPhysicalMaterial({
    color: PALETTE.brass,
    metalness: 0.8,
    roughness: 0.2,
    clearcoat: 0.8,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.2,
    // The legs sit in the body's shade, so a touch of warm glow keeps them reading as polished brass.
    emissive: '#5a370c',
    emissiveIntensity: 0.45,
  });

  const shadowed = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // ---------- body ----------
  const body = shadowed(new THREE.Mesh(new RoundedBoxGeometry(BODY.w, BODY.h, BODY.d, 10, BODY.r), cream));
  body.name = 'body';
  tv.add(body);
  const front = BODY.d / 2;

  // ---------- screen surround: deep dark tunnel + chrome trim ----------
  const frameDepth = 0.24;
  const outer = new THREE.Shape(squircleShape(SCREEN.w + 2 * BEZEL, SCREEN.h + 2 * BEZEL, SCREEN.n));
  outer.holes.push(new THREE.Path(squircleShape(SCREEN.w, SCREEN.h, SCREEN.n, 96, true)));
  const frameGeo = new THREE.ExtrudeGeometry(outer, {
    depth: frameDepth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 5,
    curveSegments: 96,
  });
  const frame = shadowed(new THREE.Mesh(frameGeo, bezel));
  frame.name = 'bezel';
  frame.position.set(SCREEN.x, SCREEN.y, front - 0.08);
  tv.add(frame);

  const trimPts = squircleShape(SCREEN.w + 2 * TRIM, SCREEN.h + 2 * TRIM, SCREEN.n, 160).map(
    (v) => new THREE.Vector3(v.x, v.y, 0),
  );
  const trim = shadowed(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts, true), 320, 0.022, 10, true), chrome),
  );
  trim.position.set(SCREEN.x, SCREEN.y, front + 0.005);
  tv.add(trim);

  // Small brass "Channel 27" nameplate, centred under the screen.
  const plateFace = new THREE.MeshStandardMaterial({
    map: nameplateTexture('Channel 27'),
    metalness: 0.75,
    roughness: 0.28,
    envMapIntensity: 1.6,
  });
  plateFace.userData.text = 'Channel 27';
  const plateEdge = new THREE.MeshStandardMaterial({ color: PALETTE.brass, metalness: 1, roughness: 0.22 });
  const nameplate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.115, 0.02), [
    plateEdge,
    plateEdge,
    plateEdge,
    plateEdge,
    plateFace,
    plateEdge,
  ]);
  nameplate.name = 'nameplate';
  nameplate.position.set(SCREEN.x, -FLAT.y - 0.1, front + 0.012);
  tv.add(nameplate);

  // ---------- the screen (separate mesh, ready for a render target) ----------
  const screenMaterial = new THREE.MeshPhysicalMaterial({
    color: '#1d2421',
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    emissive: '#0b100e',
  });
  const screen = new THREE.Mesh(
    screenGeometry({ ...SCREEN, w: SCREEN.w + 2 * TUCK, h: SCREEN.h + 2 * TUCK }),
    screenMaterial,
  );
  screen.name = 'screen';
  screen.receiveShadow = true;
  screen.position.set(SCREEN.x, SCREEN.y, front + 0.005); // corners clear the body face, centre stays behind the bezel lip
  tv.add(screen);

  // Glass: same curved shape just in front of the picture. Additive black means it only
  // contributes reflections, kept soft and dim so they never wash out the broadcast.
  const glass = new THREE.Mesh(
    screen.geometry,
    new THREE.MeshPhysicalMaterial({
      color: '#000000',
      roughness: 0.32,
      metalness: 0,
      specularIntensity: 0.6,
      envMapIntensity: 0.35,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glass.name = 'screen-glass';
  glass.position.copy(screen.position);
  glass.position.z += 0.004;
  glass.renderOrder = 2;
  tv.add(glass);

  // Black backing inside the tube so nothing behind the glass can show through.
  const backing = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(squircleShape(SCREEN.w + 2 * BEZEL, SCREEN.h + 2 * BEZEL, SCREEN.n))),
    new THREE.MeshBasicMaterial({ color: '#050505' }),
  );
  backing.position.set(SCREEN.x, SCREEN.y, front - 0.075);
  tv.add(backing);

  // ---------- right-hand control panel ----------
  const panelW = PANEL.w;
  const panelH = 2 * FLAT.y;
  const panelX = FLAT.x - PANEL.w / 2;
  const panel = shadowed(
    new THREE.Mesh(new RoundedBoxGeometry(panelW, panelH, 0.12, 4, 0.04), wood),
  );
  panel.position.set(panelX, 0, front - 0.03);
  tv.add(panel);
  const panelFront = front + 0.03;

  // Knobs: printed dial plate + chrome knob with knurled skirt and pointer.
  const knobProfile = [
    [0, 0],
    [0.17, 0],
    [0.175, 0.02],
    [0.17, 0.1],
    [0.14, 0.13],
    [0.135, 0.17],
    [0.12, 0.19],
    [0, 0.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const knobGeo = new THREE.LatheGeometry(knobProfile, 64);
  const knurlGeo = new THREE.BoxGeometry(0.012, 0.07, 0.012);

  const dials = []; // dial faces, re-printed in each finish's colours
  const pointers = [];
  function makeKnob(y, labels, index) {
    const g = new THREE.Group();
    g.position.set(panelX, y, panelFront);

    const dialFace = new THREE.MeshStandardMaterial({ map: dialTexture(labels), roughness: 0.35 });
    dialFace.userData.labels = labels;
    dials.push(dialFace);
    const plate = shadowed(
      new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 64), [brushed, dialFace, brushed]),
    );
    plate.rotation.x = Math.PI / 2;
    plate.rotation.y = Math.PI / 2;
    plate.position.z = 0.01;
    g.add(plate);

    const knob = new THREE.Group();
    knob.position.z = 0.02;
    knob.scale.set(0.99, 0.99, 0.9); // ~60% larger cap; numerals sit outside its radius
    const cap = shadowed(new THREE.Mesh(knobGeo, chrome));
    cap.rotation.x = Math.PI / 2;
    knob.add(cap);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const k = new THREE.Mesh(knurlGeo, brushed);
      k.position.set(Math.cos(a) * 0.172, Math.sin(a) * 0.172, 0.055);
      k.rotation.z = a;
      k.rotation.x = Math.PI / 2;
      knob.add(k);
    }
    // Cream pointer line on the cap plus a notch on the skirt, both aimed at the selected number.
    const pointerMat = new THREE.MeshStandardMaterial({ color: PALETTE.cream, roughness: 0.4 });
    pointers.push(pointerMat);
    const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.1, 0.012), pointerMat);
    pointer.position.set(0, 0.06, 0.2);
    knob.add(pointer);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.08), pointerMat);
    notch.position.set(0, 0.176, 0.07);
    knob.add(notch);
    knob.rotation.z = detentAngle(index, labels.length);
    g.add(knob);
    g.userData.knob = knob;
    tv.add(g);
    return g;
  }

  const channelKnob = makeKnob(0.68, CHANNELS.map(String), 0);
  const volumeKnob = makeKnob(-0.02, VOLUME_STEPS.map(String), 4);

  // Speaker grille: slotted face with a dark cavity behind it.
  const { alpha, bump } = grilleTextures();
  const grille = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.68),
    new THREE.MeshStandardMaterial({ map: alpha, transparent: true, bumpMap: bump, bumpScale: 2, roughness: 0.6 }),
  );
  grille.position.set(panelX, -0.74, panelFront + 0.002);
  grille.receiveShadow = true;
  tv.add(grille);

  // ---------- antennas ----------
  const top = BODY.h / 2;
  const antennaBase = new THREE.Group();
  antennaBase.position.set(0.15, top - 0.02, -0.25);
  const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), chrome));
  dome.scale.y = 0.6;
  antennaBase.add(dome);
  const collar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 48), brushed));
  antennaBase.add(collar);

  const antennaTips = [];
  function makeRod(tilt, lean) {
    const rod = new THREE.Group();
    const segments = [
      [0.02, 0.62],
      [0.015, 0.6],
      [0.011, 0.58],
    ];
    let y = 0;
    segments.forEach(([r, len]) => {
      const s = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), chrome));
      s.position.y = y + len / 2;
      rod.add(s);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.025, 16), chrome);
      ring.position.y = y + len;
      rod.add(ring);
      y += len - 0.02;
    });
    const tip = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 12), chrome));
    tip.position.y = y + 0.02;
    rod.add(tip);
    antennaTips.push(tip);
    rod.position.y = 0.08;
    rod.rotation.set(lean, 0, tilt);
    antennaBase.add(rod);
    return rod;
  }
  makeRod(0.55, -0.12);
  makeRod(-0.62, -0.18);
  tv.add(antennaBase);

  // ---------- short brass legs ----------
  const SPLAY = 0.12;
  const LEG_LEN = LEG_H / Math.cos(SPLAY); // long enough that the foot rests on the floor
  const legGeo = new THREE.CylinderGeometry(0.085, 0.05, LEG_LEN, 32);
  const footGeo = new THREE.CylinderGeometry(0.058, 0.064, 0.04, 32);
  const plateGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40);
  const feet = [];
  const bottom = -BODY.h / 2;
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const leg = new THREE.Group();
    leg.position.set(sx * LEG_X, bottom + 0.02, sz * (BODY.d / 2 - 0.5));
    const mount = shadowed(new THREE.Mesh(plateGeo, brass));
    leg.add(mount);
    const shaft = new THREE.Group();
    shaft.rotation.set(sz * SPLAY, 0, -sx * SPLAY);
    const s = shadowed(new THREE.Mesh(legGeo, brass));
    s.position.y = -LEG_LEN / 2;
    shaft.add(s);
    const foot = shadowed(new THREE.Mesh(footGeo, brass));
    foot.position.y = -LEG_LEN;
    shaft.add(foot);
    leg.add(shaft);
    tv.add(leg);
    feet.push(foot);
  });

  // Sit the whole set on the floor (y = 0).
  tv.position.y = BODY.h / 2 + LEG_H;
  tv.updateMatrixWorld(true);
  const footprints = feet.map((f) => {
    const p = f.getWorldPosition(new THREE.Vector3());
    return { x: p.x, z: p.z };
  });

  return {
    group: tv,
    screen,
    glass,
    antennaTips, // used to keep the antennas in frame
    // The glass is cut larger than the bezel opening; this maps picture UVs to the visible part.
    screenAspect: SCREEN.w / SCREEN.h, // the visible tube, about 1.43:1
    screenUvScale: new THREE.Vector2((SCREEN.w + 2 * TUCK) / SCREEN.w, (SCREEN.h + 2 * TUCK) / SCREEN.h),
    feet: footprints,
    knobs: { channel: channelKnob.userData.knob, volume: volumeKnob.userData.knob },
    channelDial: channelKnob, // knob + dial plate, used as the click/drag target
    channels: CHANNELS,
    // Materials by role, for per-channel finishes (see finish.js). Geometry never changes.
    materials: { body: cream, bezel, panelWood: wood, chrome, brushed, legs: brass, badgeFace: plateFace, badgeEdge: plateEdge, dials, pointers },
    /** Rotation that points the channel knob at channel `ch` (1..12). */
    channelAngle: (ch) => detentAngle(CHANNELS.indexOf(ch), CHANNELS.length),
    dimensions: { ...BODY, legHeight: LEG_H, screen: SCREEN },
  };
}
