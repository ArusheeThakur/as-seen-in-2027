import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { LINEUP } from './config.js';
import { createBroadcast } from './broadcast.js';
import { createCRTMaterial } from './crt.js';
import { createTuner } from './tuner.js';
import { createStudio } from './studio.js';
import { createTV } from './tv.js';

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

// ---------- camera ----------
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
const target = new THREE.Vector3(0.1, 2.5, 0);
const heroPosition = new THREE.Vector3(-4.8, 3.5, 13.2);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(target);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 6;
controls.maxDistance = 16;
controls.minPolarAngle = 0.95;
controls.maxPolarAngle = 1.52;
controls.minAzimuthAngle = -0.9;
controls.maxAzimuthAngle = 0.9;

// ---------- studio + TV ----------
const params = new URLSearchParams(location.search);
const START_CHANNEL = 2;
const startBg = params.get('bg') ? `#${params.get('bg').replace('#', '')}` : LINEUP[START_CHANNEL].backdrop;
const studio = createStudio(scene, startBg);
const tv = createTV();
scene.add(tv.group);
studio.addContactShadows(tv.feet, { w: tv.dimensions.w, d: tv.dimensions.d });

// ---------- broadcast on the CRT ----------
const broadcast = createBroadcast();
const crt = createCRTMaterial(broadcast.texture, tv.screenUvScale);
tv.screen.material = crt;
const tuner = createTuner({ canvas, camera, controls, tv, crt, broadcast, studio, startChannel: START_CHANNEL });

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

// ---------- resize ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Keep the whole set in frame on portrait screens.
  camera.fov = w / h < 1 ? 28 / Math.max(w / h, 0.5) : 28;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- intro ----------
camera.position.copy(heroPosition).multiplyScalar(1.35);
camera.position.y = heroPosition.y + 1.2;
controls.enabled = false;
gsap
  .timeline({ defaults: { ease: 'power3.out' }, onComplete: () => (controls.enabled = true) })
  .to('#veil', { opacity: 0, duration: 1.2 }, 0)
  .to(camera.position, { x: heroPosition.x, y: heroPosition.y, z: heroPosition.z, duration: 2.6 }, 0)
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
  controls.update();
  renderer.render(scene, camera);
});

// Handy handles for later stages and for trying backdrop colours in the console.
window.studio = { scene, camera, renderer, tv, crt, tuner, setBackdrop: studio.setBackdrop };
