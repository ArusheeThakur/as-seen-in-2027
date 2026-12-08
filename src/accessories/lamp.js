import * as THREE from 'three';
import { glowTexture } from '../textures.js';
import { brassMaterial, contactShadow } from './shared.js';

const poolTex = glowTexture();

/**
 * Mushroom table lamp with a warm, soft glow: an emissive shade, a real point
 * light under it, and a soft light pool on the surface it stands on.
 * spec: { shade, glow, scale? }
 */
export function createLamp(spec) {
  const group = new THREE.Group();
  const brass = brassMaterial();
  const shade = new THREE.MeshPhysicalMaterial({
    color: spec.shade,
    roughness: 0.38,
    clearcoat: 0.5,
    emissive: spec.glow,
    emissiveIntensity: 0.55,
  });
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 36), brass);
  base.position.y = 0.02;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 20), brass);
  stem.position.y = 0.19;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), shade);
  dome.scale.y = 0.62;
  dome.position.y = 0.33;
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), shade);
  under.rotation.x = Math.PI / 2;
  under.position.y = 0.33;
  lamp.add(base, stem, dome, under);
  const s = spec.scale ?? 1.5;
  lamp.scale.setScalar(s);
  group.add(lamp);

  // Warm light just under the shade, kept soft (short range, gentle falloff).
  const light = new THREE.PointLight(spec.glow, 6, 3.2, 2);
  light.position.set(0, 0.28 * s, 0.12);
  group.add(light);

  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    color: spec.glow,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-0.1, 0.005, 0.1);
  pool.renderOrder = 2;
  group.add(pool);
  group.add(contactShadow(0.75, 0.7));

  return {
    group,
    update(next, { toColor }) {
      toColor(shade.color, next.shade);
      toColor(shade.emissive, next.glow);
      toColor(light.color, next.glow);
      toColor(poolMat.color, next.glow);
    },
    sameShape: (next) => (next.scale ?? 1.5) === s,
  };
}
