import * as THREE from 'three';
import { contactShadowTexture } from './textures.js';

// Soft contact shadows (there is no shadow map). Every shadow decal in the
// scene, under the stand, the TV and the accessories, is made here so one
// per-channel strength (LINEUP[ch].lighting.shadows) can scale them all.

const texture = contactShadowTexture();
const materials = new Set();
let strength = 1;

/** A shadow decal material; its opacity follows the channel's shadow strength. */
export function shadowMaterial(opacity) {
  const m = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  m.userData.baseOpacity = opacity;
  m.opacity = Math.min(1, opacity * strength);
  materials.add(m);
  m.addEventListener('dispose', () => materials.delete(m));
  return m;
}

/** A flat soft decal of size w x d, lying on the surface at height y. */
export function shadowDecal(w, d, opacity, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMaterial(opacity));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.renderOrder = 1;
  return m;
}

/**
 * Contact shadow for an object standing on a surface: a wide soft spread plus
 * a tight dark core where it touches. w and d are the footprint size.
 */
export function contactShadow(w, d = w, opacity = 0.7) {
  const g = new THREE.Group();
  g.name = 'contact-shadow';
  g.add(shadowDecal(w, d, opacity, 0.003));
  g.add(shadowDecal(w * 0.5, d * 0.5, Math.min(1, opacity * 1.2), 0.004));
  return g;
}

/** Scale every contact shadow (1 = as authored). Called by the room per channel. */
export function setShadowStrength(k) {
  strength = k;
  materials.forEach((m) => (m.opacity = Math.min(1, m.userData.baseOpacity * k)));
}

export const shadowStrength = () => strength;
