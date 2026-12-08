import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { contactShadowTexture } from '../textures.js';

const shadowTex = contactShadowTexture();

/**
 * Soft contact shadow for an accessory: a wide soft spread plus a tight dark
 * core where it touches the surface. Lives in the accessory's own group.
 */
export function contactShadow(size, opacity = 0.7) {
  const g = new THREE.Group();
  [
    [size, opacity],
    [size * 0.5, Math.min(1, opacity * 1.2)],
  ].forEach(([s, o], i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(s, s),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: o, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.003 + i * 0.001;
    m.renderOrder = 1;
    g.add(m);
  });
  return g;
}

export function brassMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: PALETTE.brass,
    metalness: 0.8,
    roughness: 0.2,
    clearcoat: 0.8,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.2,
    emissive: '#5a370c',
    emissiveIntensity: 0.45,
  });
}

/** Seeded random in [-0.5, 0.5) so arrangements are natural but stable. */
export function seededRandom(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
}
