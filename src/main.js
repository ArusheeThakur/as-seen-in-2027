import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { LINEUP, ROOM_FORMAT } from './config.js';
import { createBroadcast } from './broadcast.js';
import { createCRTMaterial } from './crt.js';
import { createTuner } from './tuner.js';
import { createStudio } from './studio.js';
import { createTV } from './tv.js';
import { createStand } from './stand.js';
import { createRoom } from './room.js';
import { createAccessories } from './accessories/index.js';
import { createFinishes } from './finish.js';

const canvas = document.getElementById('stage');

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
// Glass refraction is rendered at half resolution: barely visible on thick or frosted
// glass, and it roughly halves the cost of the extra pass.
renderer.transmissionResolutionScale = 0.5;
// No shadow map: grounding comes from soft contact shadows only (see studio.js).

const scene = new THREE.Scene();

// Soft studio reflections for the gloss, chrome and brass.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

// ---------- camera: front-on, locked to the room's floor line ----------
// The rooms are flat images, so the camera never orbits, pans or zooms: it
// stays front-on at a fixed height. The only move is the intro dolly, straight
// along its own axis, while the page fades in.
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const CAM = {
  height: 2.6, // eye height above the floor
  distance: 14.5, // resting distance from the TV
  fov: 30,
  floorLineZ: ROOM_FORMAT.wallZ, // the 3D floor line (where the cyc starts to curve up) pinned to the image's
};
const cam = { rest: CAM.distance, k: 1 }; // k > 1 during the intro dolly
// Interaction gate: false during the intro and while the knob is being dragged.
const controls = { enabled: false };

// ---------- studio + TV ----------
const params = new URLSearchParams(location.search);
const START_CHANNEL = 1;
const startBg = params.get('bg') ? `#${params.get('bg').replace('#', '')}` : LINEUP[START_CHANNEL].backdrop;
const studio = createStudio(scene, startBg);
const stand = createStand();
scene.add(stand.group);
const tv = createTV();
tv.group.position.y += stand.size.top; // the TV stands on the console
scene.add(tv.group);
tv.group.updateMatrixWorld(true);

// Soft contact shadows only: under the stand on the floor, and under the TV on the stand.
studio.addContactShadows({
  feet: stand.feet,
  pool: { w: stand.size.w * 1.15, d: stand.size.d * 1.5 },
  poolOpacity: 0.8,
  footSize: 0.6,
  footOpacity: 1,
});
studio.addContactShadows({
  feet: tv.feet,
  pool: { w: tv.dimensions.w * 1.02, d: stand.size.d * 0.92 },
  y: stand.size.top,
  poolOpacity: 0.55,
  footSize: 0.5,
  footOpacity: 1,
});

// ---------- broadcast on the CRT ----------
const broadcast = createBroadcast({ aspect: tv.screenAspect });
const crt = createCRTMaterial(broadcast.texture, tv.screenUvScale);
broadcast.bind(crt);
tv.screen.material = crt;
// Browsers allow a film's sound only after the viewer interacts: the first click or key turns it on.
['pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, () => broadcast.unlock(), { once: true, capture: true }));

// ---------- lighting: softbox key, fill, rim ----------
RectAreaLightUniformsLib.init();

const hemi = new THREE.HemisphereLight('#fff6ee', '#8f6f66', 0.22);
scene.add(hemi);

// Key: directional for the soft shadow, plus a big softbox for the gloss streak.
const key = new THREE.DirectionalLight('#fff3e4', 3.2);
key.position.set(-6, 9, 7);
key.target.position.set(0, 1, 0);
scene.add(key, key.target);

const softbox = new THREE.RectAreaLight('#fff1e2', 4.5, 5, 3.5);
softbox.position.set(-5, 5.5, 6);
softbox.lookAt(0, 1.5, 0);
scene.add(softbox);

const fill = new THREE.DirectionalLight('#ffe9e0', 0.25);
fill.position.set(7, 3, 6);
scene.add(fill);

// Base rig. Each channel recolours and scales these (LINEUP[ch].lighting, see config.js).
hemi.intensity = 0.6;
const rim = new THREE.DirectionalLight('#ffffff', 2.4);
rim.position.set(5, 7, -8);
const rimLeft = new THREE.DirectionalLight('#ffffff', 1.8);
rimLeft.position.set(-6, 5, -7);
scene.add(rim, rimLeft);

// ---------- room + tuner ----------
const accessories = createAccessories(stand);
accessories.preload(); // every channel's pieces start loading now
if (params.has('slots')) accessories.showSlots(true); // authoring aid: mark the accessory slots
const finishes = createFinishes({ tv, stand });
const room = createRoom({ scene, renderer, studio, lights: { hemi, key, softbox, fill, rims: [rim, rimLeft] }, accessories, finishes });
room.apply(START_CHANNEL, { instant: true });
if (params.get('bg')) studio.setBackdrop(startBg);
const tuner = createTuner({
  canvas,
  camera,
  controls,
  tv,
  crt,
  broadcast,
  startChannel: START_CHANNEL,
  onTune: (ch) => room.apply(ch),
});

// ---------- framing ----------
// Pitch the camera so the 3D floor line lands exactly on the image's floor line
// for the current aspect ratio (the image is cover-fit, so that line moves).
function aim(z) {
  camera.position.set(0, CAM.height, z);
  const phi = Math.atan2(CAM.height, z - CAM.floorLineZ); // floor line, below the horizon
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const pitch = phi + Math.atan(room.floorLineNdc(camera.aspect) * Math.tan(halfFov));
  camera.rotation.set(-pitch, 0, 0);
  camera.updateMatrixWorld();
}

// Points that must stay on screen: the antenna tips (with clear space above)
// and the outer edges of the stand.
const TOP_LIMIT = 0.82; // NDC: antenna tips stay below ~91% of the height
const SIDE_LIMIT = 0.92; // console legs keep a margin from the sides
const keepInFrame = [
  ...tv.antennaTips.map((t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0))),
  ...[-1, 1].flatMap((sx) => [
    new THREE.Vector3(sx * (stand.size.w / 2 + 0.1), stand.size.top, stand.size.d / 2),
    new THREE.Vector3(sx * (stand.size.w / 2 + 0.3), 0, stand.size.d / 2),
  ]),
];
const probe = new THREE.Vector3();
function fits(z) {
  aim(z);
  return keepInFrame.every((p) => {
    probe.copy(p).project(camera);
    return probe.y <= TOP_LIMIT && Math.abs(probe.x) <= SIDE_LIMIT;
  });
}
/** Closest camera distance (never nearer than CAM.distance) at which everything fits. */
function restDistance() {
  if (fits(CAM.distance)) return CAM.distance;
  let lo = CAM.distance;
  let hi = 120;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

function frame() {
  aim(cam.rest * cam.k);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = CAM.fov;
  camera.updateProjectionMatrix();
  cam.rest = restDistance(); // step back just enough to keep antennas and stand in frame
  aim(cam.rest);
  // Each room image is fitted so its wall meets its floor where the 3D floor is at the room's wallZ.
  room.setAspect(camera.aspect, (z) => probe.set(0, 0, z).project(camera).y);
  frame();
}
window.addEventListener('resize', resize);
resize();

// ---------- intro ----------
cam.k = 1.4;
gsap
  .timeline({ defaults: { ease: 'power3.out' }, onComplete: () => (controls.enabled = true) })
  .to('#veil', { opacity: 0, duration: 1.2 }, 0)
  .to(cam, { k: 1, duration: 2.6 }, 0)
  .fromTo(
    tv.knobs.channel.rotation,
    { z: tv.channelAngle(START_CHANNEL) + Math.PI * 2 }, // one full clockwise turn through every channel
    { z: tv.channelAngle(START_CHANNEL), duration: 2.2, ease: 'power2.out' },
    0.6,
  );

const timer = new THREE.Timer();
renderer.setAnimationLoop(() => {
  timer.update();
  crt.uniforms.uTime.value = timer.getElapsed();
  accessories.tick(timer.getElapsed(), timer.getDelta());
  frame();
  renderer.render(scene, camera);
});

// Handy handles for later stages and for trying backdrop colours in the console.
window.studio = { scene, camera, renderer, tv, stand, room, accessories, crt, tuner, broadcast, setBackdrop: studio.setBackdrop };
