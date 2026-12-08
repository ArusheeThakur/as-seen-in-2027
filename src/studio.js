import * as THREE from 'three';
import { contactShadowTexture } from './textures.js';

/**
 * Seamless cyclorama: a floor that sweeps up into a back wall with no seam.
 * The backdrop colour lives in one material + scene background + fog, and
 * setBackdrop() keeps all three (and the CSS page colour) in step.
 */
export function createStudio(scene, color) {
  const group = new THREE.Group();
  group.name = 'studio';

  const width = 90;
  const floorFront = 30; // how far the floor runs toward the camera
  const wallZ = -7; // where the sweep finishes and the wall begins
  const sweep = 5; // radius of the cove
  const wallHeight = 40;

  // Profile in (z, y), from the front of the floor, around the cove, up the wall.
  const profile = [];
  const floorSteps = 24;
  for (let i = 0; i <= floorSteps; i++) {
    profile.push([floorFront - (floorFront - (wallZ + sweep)) * (i / floorSteps), 0]);
  }
  const coveSteps = 32;
  for (let i = 1; i <= coveSteps; i++) {
    const a = (i / coveSteps) * (Math.PI / 2);
    profile.push([wallZ + sweep - Math.sin(a) * sweep, sweep - Math.cos(a) * sweep]);
  }
  const wallSteps = 16;
  for (let i = 1; i <= wallSteps; i++) {
    profile.push([wallZ, sweep + (wallHeight - sweep) * (i / wallSteps)]);
  }

  const xSteps = 2;
  const positions = [];
  const uvs = [];
  const indices = [];
  profile.forEach(([z, y], i) => {
    for (let j = 0; j <= xSteps; j++) {
      positions.push(-width / 2 + (width * j) / xSteps, y, z);
      uvs.push(j / xSteps, i / (profile.length - 1));
    }
  });
  const row = xSteps + 1;
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < xSteps; j++) {
      const a = i * row + j;
      const b = a + row;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 });
  const cyc = new THREE.Mesh(geometry, material);
  cyc.name = 'backdrop';
  cyc.receiveShadow = true;
  group.add(cyc);

  // Soft contact shadow to ground the TV where the shadow map is too blurry.
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.4),
    new THREE.MeshBasicMaterial({
      map: contactShadowTexture(),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.003;
  contact.renderOrder = 1;
  group.add(contact);

  scene.add(group);

  scene.fog = new THREE.Fog(color, 22, 60);

  function setBackdrop(value) {
    const c = new THREE.Color(value);
    material.color.copy(c);
    scene.fog.color.copy(c);
    // Background sits slightly darker than the raw colour so it matches the
    // lit cyc where they meet at the far edges.
    scene.background = c.clone().multiplyScalar(0.78);
    document.documentElement.style.setProperty('--backdrop', `#${scene.background.getHexString()}`);
  }
  setBackdrop(color);

  return { group, setBackdrop, material };
}
