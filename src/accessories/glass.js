import * as THREE from 'three';
import { contactShadow } from './shared.js';

/**
 * Small translucent glass sculpture: two softly squashed bubbles stacked on a
 * clear puck. spec: { tint }
 */
export function createGlassSculpture(spec) {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: spec.tint,
    transparent: true,
    opacity: 0.42,
    roughness: 0.04,
    ior: 1.5,
    specularIntensity: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.6,
    depthWrite: false,
  });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.04, 40), glass);
  puck.position.y = 0.02;
  const low = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), glass);
  low.scale.y = 0.72;
  low.position.y = 0.04 + 0.2 * 0.72;
  const high = new THREE.Mesh(new THREE.SphereGeometry(0.16, 48, 32), glass);
  high.scale.y = 0.78;
  high.position.set(0.015, low.position.y + 0.2 * 0.72 + 0.16 * 0.78 - 0.03, 0);
  [puck, low, high].forEach((m) => {
    m.renderOrder = 3;
    group.add(m);
  });
  group.add(contactShadow(0.6, 0.5));
  return {
    group,
    update(next, { toColor }) {
      toColor(glass.color, next.tint);
    },
    sameShape: () => true,
  };
}
