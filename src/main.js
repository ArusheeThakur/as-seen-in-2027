import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { LINEUP } from './config.js';
import { createBroadcast } from './broadcast.js';
import { createCRTMaterial } from './crt.js';
import { createTuner } from './tuner.js';
import { createStudio } from './studio.js';
import { createTV } from './tv.js';
import { createStand } from './stand.js';
import { createRoom } from './room.js';

const canvas = document.getElementById('stage');

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
// No shadow map: grounding comes from soft contact shadows only (see studio.js).

const scene = new THREE.Scene();

// Soft studio reflections for the gloss, chrome and brass.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

// ---------- camera: front-on, locked to the room's floor line ----------
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const CAM = {
  height: 2.6, // eye height above the floor
  distance: 14.5, // resting distance from the TV
  fov: 30,
  floorLineZ: -4, // the 3D floor line (where the cyc starts to curve up) pinned to the image's
};
const cam = { z: CAM.distance };
// Interaction gate: false during the intro and while the knob is being dragged.
const controls = { enabled: false };

// ---------- studio + TV ----------
const params = new URLSearchParams(location.search);
const START_CHANNEL = 2;
const startBg = params.get('bg') ? `#${params.get('bg').replace('#', '')}` : LINEUP[START_CHANNEL].backdrop;
const studio = createStudio(scene, startBg);
const stand = createStand();
scene.add(stand.group);
const tv = createTV();
tv.group.position.y += stand.size.top; // the TV stands on the console
scene.add(tv.group);
tv.group.updateMatrixWorld(true);

// Soft contact shadows only: under the stand on the floor, and under the TV on the stand.
studio.addContactShadows({ feet: stand.feet, pool: { w: stand.size.w * 1.2, d: stand.size.d * 1.6 }, poolOpacity: 0.6, footOpacity: 0.85 });
studio.addContactShadows({
  feet: tv.feet,
  pool: { w: tv.dimensions.w * 1.05, d: stand.size.d * 0.95 },
  y: stand.size.top,
  poolOpacity: 0.3,
  footSize: 0.45,
});

// ---------- broadcast on the CRT ----------
const broadcast = createBroadcast();
const crt = createCRTMaterial(broadcast.texture, tv.screenUvScale);
tv.screen.material = crt;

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

const rim = new THREE.DirectionalLight('#ffffff', 1.4);
rim.position.set(4, 7, -8);
scene.add(rim);

// ---------- room + tuner ----------
const room = createRoom({ scene, renderer, studio, lights: { hemi, key, softbox, fill, rim }, stand });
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
function frame() {
  camera.position.set(0, CAM.height, cam.z);
  const phi = Math.atan2(CAM.height, cam.z - CAM.floorLineZ); // floor line, below the horizon
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
  const pitch = phi + Math.atan(room.floorLineNdc(camera.aspect) * Math.tan(halfFov));
  camera.rotation.set(-pitch, 0, 0);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Keep the whole set in frame on portrait screens.
  camera.fov = w / h < 1 ? CAM.fov / Math.max(w / h, 0.5) : CAM.fov;
  camera.updateProjectionMatrix();
  room.setAspect(camera.aspect);
  frame();
}
window.addEventListener('resize', resize);
resize();

// ---------- intro ----------
cam.z = CAM.distance * 1.4;
gsap
  .timeline({ defaults: { ease: 'power3.out' }, onComplete: () => (controls.enabled = true) })
  .to('#veil', { opacity: 0, duration: 1.2 }, 0)
  .to(cam, { z: CAM.distance, duration: 2.6 }, 0)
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
  frame();
  renderer.render(scene, camera);
});

// Handy handles for later stages and for trying backdrop colours in the console.
window.studio = { scene, camera, renderer, tv, stand, room, crt, tuner, setBackdrop: studio.setBackdrop };
