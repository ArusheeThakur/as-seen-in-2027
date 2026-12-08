import * as THREE from 'three';
import { glass, brushedMetal } from './lib/materials.js';
import { shellGeometry, turnedGeometry } from './lib/shapes.js';
import { glowTexture } from '../textures.js';

const glowMap = glowTexture();

/**
 * 1960s Italian-style mushroom lamp: a thick, rounded glass dome on a short
 * brushed-brass stem and a round brass foot, lit from inside.
 * spec:
 *   shade  glass settings { color, attenuationColor, transmission, roughness, thickness, attenuationDistance }
 *          plus warmth (how strongly the bulb glows through the glass, default 0.09)
 *   brass  { color, roughness, anisotropy }
 *   light  { color, intensity (1 = default), distance } - the bulb, its point light and the pool on the wood
 *   glow   { opacity, size } - the warm pool of light on the surface below
 *   halo   { opacity, size } - soft glow in the air around the shade (false for none)
 * Base at y = 0; about 1.25 tall and 1.05 across the shade at scale 1.
 */
export function createMushroomLamp(spec) {
  const group = new THREE.Group();
  const light = { color: '#ffae5c', intensity: 1, distance: 3.2, ...spec.light };
  const brass = brushedMetal({ color: '#a8772f', roughness: 0.22, anisotropy: 0.5, ...spec.brass, name: 'lamp-brass' });

  // Foot: a low, softly domed brass disc.
  group.add(
    new THREE.Mesh(
      turnedGeometry([
        [0.0, 0.0],
        [0.3, 0.0],
        [0.325, 0.014],
        [0.322, 0.034],
        [0.27, 0.058],
        [0.12, 0.074],
        [0.07, 0.082],
        [0.0, 0.084],
      ]),
      brass,
    ),
  );
  // Stem: short, gently tapered, with a collar under the shade.
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.66, 32, 1), brass);
  stem.position.y = 0.08 + 0.33;
  group.add(stem);
  const collar = new THREE.Mesh(
    turnedGeometry([
      [0.0, 0.0],
      [0.05, 0.0],
      [0.085, 0.025],
      [0.09, 0.05],
      [0.06, 0.07],
      [0.0, 0.07],
    ]),
    brass,
  );
  collar.position.y = 0.7;
  group.add(collar);

  // Shade: thick purple glass dome, open underneath.
  const { warmth = 0.09, ...shadeGlass } = spec.shade ?? {};
  const shadeMat = glass({
    roughness: 0.28,
    thickness: 0.25,
    transmission: 0.7,
    attenuationDistance: 0.5,
    ...shadeGlass,
    emissive: light.color,
    emissiveIntensity: warmth * light.intensity, // the bulb's warmth glowing through the purple glass
    name: 'shade-glass',
  });
  const shade = new THREE.Mesh(
    shellGeometry(
      [
        [0.52, 0.0],
        [0.538, 0.035],
        [0.515, 0.13],
        [0.44, 0.26],
        [0.31, 0.39],
        [0.16, 0.48],
        [0.0, 0.515],
      ],
      { thickness: 0.04, open: 'bottom' },
    ),
    shadeMat,
  );
  shade.position.y = 0.72;
  group.add(shade);

  // Inside: a warm bulb (seen softly through the glass) and its light.
  const bulbMat = new THREE.MeshStandardMaterial({ name: 'bulb', color: '#000000', emissive: light.color, emissiveIntensity: 2.2 * light.intensity });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), bulbMat);
  bulb.position.y = 0.88;
  group.add(bulb);

  const point = new THREE.PointLight(light.color, 10 * light.intensity, light.distance, 2);
  point.position.y = 0.8;
  group.add(point);

  // Warm pool of light on the surface it stands on.
  const glowCfg = { opacity: 0.45, size: 1.6, ...spec.glow }; // keep it within the surface it stands on
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(glowCfg.size, glowCfg.size),
    new THREE.MeshBasicMaterial({
      name: 'glow',
      map: glowMap,
      color: light.color,
      transparent: true,
      opacity: glowCfg.opacity * Math.min(1.5, light.intensity),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.004;
  pool.renderOrder = 2;
  group.add(pool);

  // Halo: the lit glass blooming softly into the room around the shade.
  if (spec.halo !== false) {
    const haloCfg = { opacity: 0.75, size: 2.4, ...spec.halo };
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        name: 'halo',
        map: glowMap,
        color: light.color,
        transparent: true,
        opacity: haloCfg.opacity * Math.min(1.5, light.intensity),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    halo.scale.setScalar(haloCfg.size);
    halo.position.y = 0.95;
    halo.renderOrder = 3;
    group.add(halo);
  }

  return { group };
}
