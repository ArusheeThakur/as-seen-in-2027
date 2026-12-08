import * as THREE from 'three';
import { enamel, polishedMetal, brushedMetal } from './lib/materials.js';
import { smoothProfile } from './lib/shapes.js';

/** The printed dial: ivory face, minute track and bold vintage numerals. */
function faceTexture({ face, ink, accent }) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const C = S / 2;
  g.fillStyle = face;
  g.fillRect(0, 0, S, S);
  // A faint radial shading, like a slightly domed printed dial.
  const shade = g.createRadialGradient(C, C * 0.85, S * 0.05, C, C, S * 0.5);
  shade.addColorStop(0, 'rgba(255,255,255,0.18)');
  shade.addColorStop(1, 'rgba(120,90,40,0.12)');
  g.fillStyle = shade;
  g.fillRect(0, 0, S, S);

  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(C, C, S * 0.47, 0, Math.PI * 2);
  g.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const hour = i % 5 === 0;
    const r0 = S * (hour ? 0.38 : 0.415);
    const r1 = S * 0.44;
    g.strokeStyle = ink;
    g.lineWidth = hour ? 7 : 2.5;
    g.beginPath();
    g.moveTo(C + Math.sin(a) * r0, C - Math.cos(a) * r0);
    g.lineTo(C + Math.sin(a) * r1, C - Math.cos(a) * r1);
    g.stroke();
  }

  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 66px "Futura", "Avenir Next", "Century Gothic", "Helvetica Neue", Arial, sans-serif';
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const r = S * 0.3;
    g.fillText(String(h), C + Math.sin(a) * r, C - Math.cos(a) * r + 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A clock hand: a slim tapered blade pointing up from its pivot (+y), with a short tail. */
function handGeometry(length, width, tail = 0.15) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, -length * tail);
  s.lineTo(width * 0.5, -length * tail);
  s.lineTo(width * 0.32, length * 0.92);
  s.lineTo(0, length);
  s.lineTo(-width * 0.32, length * 0.92);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
}

/**
 * A 1960s twin-bell alarm clock: a rounded enamel drum on two splayed brass
 * feet, a brass bezel, an ivory face under a domed glass, and two brass bells
 * with a striker on top. The hands show the viewer's local time, and the
 * second hand ticks.
 * spec:
 *   radius   case radius (default 0.21); the whole clock is ~2.5x this tall
 *   case     enamel colour (default deep teal)
 *   face     { face, ink, accent } dial colours
 *   hands    colour of the hour and minute hands; second: second-hand colour
 *   brass    { color, roughness }
 *   bells    false to leave them off
 *   ticking  false for a still clock (default true)
 * Base at y = 0, face toward +z.
 */
export function createAlarmClock(spec) {
  const group = new THREE.Group();
  const R = spec.radius ?? 0.21;
  const D = R * 0.62; // case depth
  const FEET = R * 0.2;
  const brass = polishedMetal({ color: '#B89B62', roughness: 0.22, ...spec.brass, name: 'clock-brass' });
  const brushed = brushedMetal({ color: spec.brass?.color ?? '#B89B62', roughness: 0.32, anisotropy: 0.4, name: 'clock-brass-brushed' });
  const caseMat = enamel({ color: spec.case ?? '#1f6b63', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1, name: 'clock-enamel' });

  const body = new THREE.Group();
  body.position.y = FEET + R;
  group.add(body);

  // Case: a turned drum with a softly rounded back and a rolled front lip.
  const profile = smoothProfile(
    [
      [0.0, 0.0],
      [R * 0.72, 0.004],
      [R * 0.93, D * 0.12],
      [R, D * 0.42],
      [R * 0.995, D * 0.86],
      [R * 0.95, D],
    ],
    40,
  );
  const caseGeo = new THREE.LatheGeometry(profile, 64);
  caseGeo.computeVertexNormals();
  const shell = new THREE.Mesh(caseGeo, caseMat);
  shell.rotation.x = Math.PI / 2; // lathe axis (y) -> facing the camera (z)
  shell.position.z = -D / 2;
  body.add(shell);

  const front = D / 2;
  // Face, bezel and glass.
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.74, 64),
    new THREE.MeshStandardMaterial({ name: 'clock-face', map: faceTexture({ face: '#f4ead2', ink: '#1c2645', accent: '#1f6b63', ...spec.face }), roughness: 0.6 }),
  );
  dial.position.z = front - 0.004;
  body.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(R * 0.77, R * 0.05, 16, 64), brass);
  bezel.position.z = front;
  body.add(bezel);
  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'clock-glass',
    color: '#ffffff',
    transparent: true,
    opacity: 0.12,
    roughness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  const domeR = R * 2.2;
  const domeAngle = Math.asin((R * 0.76) / domeR);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(domeR, 48, 8, 0, Math.PI * 2, 0, domeAngle), glassMat);
  glass.rotation.x = Math.PI / 2;
  glass.position.z = front + 0.012 - domeR * Math.cos(domeAngle);
  glass.renderOrder = 2;
  body.add(glass);

  // Hands.
  const handMat = new THREE.MeshStandardMaterial({ name: 'clock-hands', color: spec.hands ?? '#1c2645', roughness: 0.4, metalness: 0.3 });
  const secMat = new THREE.MeshStandardMaterial({ name: 'clock-second', color: spec.second ?? '#c53d30', roughness: 0.4 });
  const hourHand = new THREE.Mesh(handGeometry(R * 0.42, R * 0.1), handMat);
  const minuteHand = new THREE.Mesh(handGeometry(R * 0.62, R * 0.075), handMat);
  const secondHand = new THREE.Mesh(handGeometry(R * 0.66, R * 0.025, 0.25), secMat);
  [hourHand, minuteHand, secondHand].forEach((h, i) => {
    h.position.z = front + 0.002 + i * 0.005;
    body.add(h);
  });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.05, R * 0.05, 0.012, 20), brass);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = front + 0.018;
  body.add(pin);

  // Feet: two splayed brass legs with ball ends.
  [-1, 1].forEach((s) => {
    const a = s * 0.42; // splay
    const L = FEET + R * 0.3;
    const foot = new THREE.Vector2(s * R * 0.66, R * 0.07); // where the ball end rests
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.03, R * 0.04, L, 12), brushed);
    leg.rotation.z = a; // the axis leans outward toward the foot
    leg.position.set(foot.x - (L / 2) * Math.sin(a), foot.y + (L / 2) * Math.cos(a), 0);
    group.add(leg);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.07, 16, 12), brass);
    ball.position.set(foot.x, foot.y, 0);
    group.add(ball);
  });

  // Twin bells, striker and carrying loop.
  if (spec.bells !== false) {
    const bellGeo = new THREE.SphereGeometry(R * 0.32, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    [-1, 1].forEach((s) => {
      const tilt = s * 0.62;
      const bell = new THREE.Group();
      bell.position.set(Math.sin(tilt) * R * 0.98, Math.cos(tilt) * R * 0.98, 0);
      bell.rotation.z = -tilt;
      const dome = new THREE.Mesh(bellGeo, brass);
      dome.material.side = THREE.DoubleSide;
      dome.position.y = R * 0.06;
      bell.add(dome);
      const stud = new THREE.Mesh(new THREE.SphereGeometry(R * 0.055, 12, 10), brass);
      stud.position.y = R * 0.42;
      bell.add(stud);
      body.add(bell);
    });
    const striker = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.022, R * 0.022, R * 0.32, 10), brushed);
    striker.position.y = R * 1.12;
    body.add(striker);
    const hammer = new THREE.Mesh(new THREE.SphereGeometry(R * 0.06, 12, 10), brass);
    hammer.position.y = R * 1.28;
    body.add(hammer);
  }

  // Time: the viewer's own, ticking once a second.
  let last = -1;
  function tick() {
    if (spec.ticking === false && last >= 0) return;
    const now = new Date();
    const s = now.getSeconds();
    if (s === last) return;
    last = s;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    secondHand.rotation.z = -(s / 60) * Math.PI * 2;
    minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
    hourHand.rotation.z = -(h / 12) * Math.PI * 2;
  }
  tick();

  return { group, tick };
}
