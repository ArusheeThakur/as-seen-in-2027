import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { brushedMetal, waxedWood, enamel } from './lib/materials.js';
import { turnedGeometry } from './lib/shapes.js';

/** A ball's painted finish: its colour with a pale band around the middle. */
function ballTexture(color, band) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = band;
  g.fillRect(0, 56, 256, 16); // the band
  g.fillRect(0, 46, 256, 3); // pinstripes either side
  g.fillRect(0, 79, 256, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * A miniature croquet set as a sporting ornament: a polished wooden plinth,
 * one mallet laid at a diagonal (its head on the plinth, its shaft resting in a
 * turned wooden cradle), and three painted balls in brass cups.
 * spec:
 *   length   overall length, mallet included (default 1.15); everything scales from it
 *   angle    mallet shaft's rise in degrees (default 30)
 *   turn     mallet and cradle's turn about the head, degrees (default -25)
 *   wood     { base, mallet, handle } colours
 *   bands    painted band colours on the mallet head, from the end inward
 *   grip     colour of the wrapped grip
 *   balls    [colour, ...] (default tomato red, teal, mustard)
 *   ballBand colour of the band round each ball
 *   brass    { color, roughness }
 * Base at y = 0, mallet rising to the right (+x).
 */
export function createCroquetSet(spec) {
  const group = new THREE.Group();
  const k = (spec.length ?? 1.15) / 1.15;
  const wood = { base: '#5b3320', mallet: '#b9824c', handle: '#c99560', ...spec.wood };
  const bands = spec.bands ?? ['#c53d30', '#e2a93a', '#1f6b63'];
  const ballColors = spec.balls ?? ['#c53d30', '#1f6b63', '#e2a93a'];
  const brass = brushedMetal({ color: '#B89B62', roughness: 0.3, anisotropy: 0.4, ...spec.brass, name: 'croquet-brass' });
  const baseWood = waxedWood({ color: wood.base, roughness: 0.4, clearcoat: 0.6, name: 'plinth-wood' });
  const malletWood = waxedWood({ color: wood.mallet, name: 'mallet-wood' });
  const handleWood = waxedWood({ color: wood.handle, roughness: 0.4, name: 'handle-wood' });

  // Plinth: a low, softly rounded block with a thin bevelled top.
  const PL = { w: 1.0 * k, h: 0.07 * k, d: 0.44 * k };
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(PL.w, PL.h, PL.d, 4, 0.018 * k), baseWood);
  plinth.position.y = PL.h / 2;
  group.add(plinth);
  const top = new THREE.Mesh(new RoundedBoxGeometry(PL.w - 0.05 * k, 0.02 * k, PL.d - 0.05 * k, 3, 0.008 * k), baseWood);
  top.position.y = PL.h + 0.01 * k;
  group.add(top);
  const Y0 = PL.h + 0.02 * k; // display surface

  // Brass plaque on the front edge.
  const plaque = new THREE.Mesh(new RoundedBoxGeometry(0.18 * k, 0.035 * k, 0.008 * k, 2, 0.004 * k), brass);
  plaque.position.set(0, PL.h * 0.5, PL.d / 2 + 0.003 * k);
  group.add(plaque);

  // Mallet, built along its shaft (+y) from the centre of its head (axis along z).
  const mallet = new THREE.Group();
  const HEAD = { r: 0.068 * k, len: 0.34 * k };
  const head = new THREE.Mesh(new THREE.CylinderGeometry(HEAD.r, HEAD.r, HEAD.len, 40), malletWood);
  head.rotation.x = Math.PI / 2;
  mallet.add(head);
  // Painted bands at each end, and brass rims on the striking faces.
  [-1, 1].forEach((s) => {
    bands.forEach((color, i) => {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(HEAD.r + 0.0025 * k, HEAD.r + 0.0025 * k, 0.022 * k, 40),
        enamel({ color, roughness: 0.35, clearcoat: 0.6, name: `band-${i}` }),
      );
      band.rotation.x = Math.PI / 2;
      band.position.z = s * (HEAD.len / 2 - 0.045 * k - i * 0.03 * k);
      mallet.add(band);
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(HEAD.r - 0.002 * k, 0.006 * k, 8, 40), brass);
    rim.position.z = s * (HEAD.len / 2 - 0.004 * k);
    mallet.add(rim);
  });
  const SHAFT = 1.0 * k;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * k, 0.022 * k, SHAFT, 20), handleWood);
  shaft.position.y = SHAFT / 2;
  mallet.add(shaft);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * k, 0.025 * k, 0.2 * k, 20), new THREE.MeshPhysicalMaterial({ name: 'grip', color: spec.grip ?? '#1c2645', roughness: 0.6, sheen: 0.5 }));
  grip.position.y = SHAFT - 0.13 * k;
  mallet.add(grip);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026 * k, 16, 12), brass);
  knob.position.y = SHAFT - 0.01 * k;
  mallet.add(knob);

  // Lay it: head on the plinth at the left, shaft rising to the right. The
  // mallet and its cradle turn together about the head (turn), so the head's
  // painted side shows rather than its end.
  const rise = THREE.MathUtils.degToRad(spec.angle ?? 30);
  const arm = new THREE.Group();
  arm.position.set(-PL.w / 2 + 0.17 * k, 0, -0.04 * k);
  arm.rotation.y = THREE.MathUtils.degToRad(spec.turn ?? -25);
  group.add(arm);
  mallet.position.y = Y0 + HEAD.r;
  mallet.rotation.z = -(Math.PI / 2 - rise);
  arm.add(mallet);

  // Cradle: a turned post with a shallow fork where the shaft rests.
  const reach = 0.66 * k;
  const cradleX = reach * Math.cos(rise);
  const cradleTopY = Y0 + HEAD.r + reach * Math.sin(rise) - 0.024 * k;
  const post = new THREE.Mesh(
    turnedGeometry([
      [0.0, 0.0],
      [0.05, 0.0],
      [0.052, 0.02],
      [0.03, 0.04],
      [0.02, 0.1],
      [0.022, 0.6],
      [0.03, 0.97],
      [0.0, 1.0],
    ]),
    baseWood,
  );
  post.scale.set(k, cradleTopY - Y0, k);
  post.position.set(cradleX, Y0, 0);
  arm.add(post);
  const fork = new THREE.Mesh(new THREE.TorusGeometry(0.032 * k, 0.008 * k, 8, 24, Math.PI), brass);
  fork.rotation.set(0, Math.PI / 2, Math.PI);
  fork.position.set(cradleX, cradleTopY + 0.03 * k, 0);
  arm.add(fork);

  // Balls: three in a row in front of the mallet, each in a small brass cup.
  const BALL = 0.075 * k;
  ballColors.forEach((color, i) => {
    const x = -0.1 * k + i * 0.18 * k;
    const cup = new THREE.Mesh(new THREE.TorusGeometry(BALL * 0.55, 0.007 * k, 8, 28), brass);
    cup.rotation.x = Math.PI / 2;
    cup.position.set(x, Y0 + 0.005 * k, 0.12 * k);
    group.add(cup);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL, 40, 28),
      new THREE.MeshPhysicalMaterial({ name: `ball-${i}`, map: ballTexture(color, spec.ballBand ?? '#f1e6cb'), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
    );
    ball.position.set(x, Y0 + BALL * 0.88, 0.12 * k);
    ball.rotation.set(0.25 - i * 0.2, i * 1.3, 0.2 + i * 0.25); // bands at slightly different angles
    group.add(ball);
  });

  return { group };
}
