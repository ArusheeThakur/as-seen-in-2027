import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { asset } from '../config.js';

const loader = new GLTFLoader();
const files = new Map(); // src -> Promise<gltf>, so a model used twice loads once

/**
 * A modelled accessory from a glTF/GLB file in /public.
 *   { type: 'model', src: 'accessories/ceramic-vase.glb', clip?: 'Sway' }
 * Model it in metres-ish scene units with its base at y = 0 (it stands on the
 * slot's surface). Materials are cloned per use, so channel overrides
 * (spec.materials) never leak between channels. If the file carries an
 * animation, name it in `clip` to loop it.
 */
export function createModel(spec) {
  const group = new THREE.Group();
  let mixer = null;

  if (!files.has(spec.src)) files.set(spec.src, loader.loadAsync(asset(spec.src)));
  const ready = files.get(spec.src).then((gltf) => {
    const model = gltf.scene.clone(true);
    model.traverse((o) => {
      if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    });
    group.add(model);
    const clip = spec.clip && THREE.AnimationClip.findByName(gltf.animations, spec.clip);
    if (clip) {
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(clip).play();
    }
  });

  return {
    group,
    ready,
    tick: (t, dt) => mixer?.update(dt),
  };
}
