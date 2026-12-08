import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { BACKDROP } from './config.js';
import { createStudio } from './studio.js';
import { createTV } from './tv.js';

const canvas = document.getElementById('stage');

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

const scene = new THREE.Scene();

// Soft studio reflections for the gloss, chrome and brass.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

// ---------- camera ----------
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
const target = new THREE.Vector3(0.1, 2.05, 0);
const heroPosition = new THREE.Vector3(-4.2, 3.0, 11.2);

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
const startBg = params.get('bg') ? `#${params.get('bg').replace('#', '')}` : BACKDROP;
const studio = createStudio(scene, startBg);
const tv = createTV();
scene.add(tv.group);

// ---------- lighting: softbox key, fill, rim ----------
RectAreaLightUniformsLib.init();

const hemi = new THREE.HemisphereLight('#fff6ee', '#8f6f66', 0.22);
scene.add(hemi);

// Key: directional for the soft shadow, plus a big softbox for the gloss streak.
const key = new THREE.DirectionalLight('#fff3e4', 3.2);
key.position.set(-6, 9, 7);
key.target.position.set(0, 1, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -6;
key.shadow.camera.right = 6;
key.shadow.camera.top = 6;
key.shadow.camera.bottom = -4;
key.shadow.camera.near = 2;
key.shadow.camera.far = 30;
key.shadow.radius = 8;
key.shadow.blurSamples = 24;
key.shadow.bias = -0.002;
key.shadow.normalBias = 0.05;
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
  .from(tv.knobs.channel.rotation, { z: -3, duration: 2.2, ease: 'power2.out' }, 0.6);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

// Handy handles for later stages and for trying backdrop colours in the console.
window.studio = { scene, camera, renderer, tv, setBackdrop: studio.setBackdrop };
