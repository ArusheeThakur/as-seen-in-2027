import * as THREE from 'three';
import { LINEUP } from '../config.js';
import { contactShadow } from '../shadows.js';
import { createModel } from './model.js';
import { createGlassVase } from './glass-vase.js';
import { createMushroomLamp } from './mushroom-lamp.js';
import { createJewelleryBox } from './jewellery-box.js';
import { createCherrySculpture } from './cherry-sculpture.js';
import { createFabricLamp } from './fabric-lamp.js';
import { createCroquetSet } from './croquet-set.js';
import { createFoldedTextile } from './folded-textile.js';
import { createAlarmClock } from './alarm-clock.js';
import { createTerrarium } from './terrarium.js';
import { createCeramicFrog } from './ceramic-frog.js';
import { createMossStones } from './moss-stones.js';

/**
 * Accessory types. A type is a factory (spec) => { group, ready?, tick?(t, dt) }:
 *   group  the object, built around its base at y = 0, facing +z (the camera)
 *   ready  optional promise, for anything loaded asynchronously
 *   tick   optional per-frame update for bespoke animation
 * 'model' loads a glTF/GLB. For a procedural piece, write a factory in this
 * folder and register it here. Placement, scale, rotation, material overrides,
 * contact shadows and simple animations are handled for every type below.
 */
export const ACCESSORY_TYPES = {
  model: createModel,
  'glass-vase': createGlassVase,
  'mushroom-lamp': createMushroomLamp,
  'jewellery-box': createJewelleryBox,
  'cherry-sculpture': createCherrySculpture,
  'fabric-lamp': createFabricLamp,
  'croquet-set': createCroquetSet,
  'folded-textile': createFoldedTextile,
  'alarm-clock': createAlarmClock,
  terrarium: createTerrarium,
  'ceramic-frog': createCeramicFrog,
  'moss-stones': createMossStones,
};

const DEG = Math.PI / 180;
const COLOR_KEYS = new Set(['color', 'emissive', 'sheenColor', 'specularColor', 'attenuationColor']);

/**
 * Simple looping motions for spec.animation, applied around the object's base.
 * amount and speed are optional; defaults are deliberately subtle.
 */
const MOTIONS = {
  sway: (g, t, { amount = 1.5, speed = 0.5 }) => (g.rotation.z = Math.sin(t * speed * Math.PI * 2) * amount * DEG), // degrees
  bob: (g, t, { amount = 0.015, speed = 0.4 }) => (g.position.y = (Math.sin(t * speed * Math.PI * 2) * 0.5 + 0.5) * amount), // units
  spin: (g, t, { speed = 0.05 }) => (g.rotation.y = t * speed * Math.PI * 2), // turns per second
  breathe: (g, t, { amount = 0.012, speed = 0.3 }) => g.scale.setScalar(1 + Math.sin(t * speed * Math.PI * 2) * amount),
};

/**
 * Material overrides: { '*': {...}, MaterialOrMeshName: {...} }, most specific
 * wins. Values are material properties; colours can be hex strings.
 */
function applyMaterials(root, overrides) {
  if (!overrides) return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    [].concat(o.material).forEach((m) => {
      const props = { ...overrides['*'], ...overrides[o.name], ...overrides[m.name] };
      Object.entries(props).forEach(([k, v]) => {
        if (COLOR_KEYS.has(k)) m[k].set(v);
        else m[k] = v;
      });
      if (props.opacity !== undefined && props.opacity < 1) m.transparent = true;
      m.needsUpdate = true;
    });
  });
}

/**
 * Channel accessories. Each channel lists its own pieces in
 * LINEUP[ch].accessories; every channel's set is built once, up front, and
 * shown while that channel is on, so tuning never waits on a download.
 *
 * Spec fields (all but type and slot optional):
 *   type       a key of ACCESSORY_TYPES, e.g. 'model'
 *   slot       'top-left' | 'top-right' | 'shelf-left' | 'shelf-center' | 'shelf-right'
 *   position   [x, y, z] offset from the slot's centre, in scene units
 *   rotation   [x, y, z] in degrees (mostly y, to angle a piece toward the TV)
 *   scale      number or [x, y, z]
 *   materials  material overrides, see applyMaterials()
 *   shadow     false, or { size: [w, d], opacity, offset: [x, z] }. With a size it's
 *              centred under the piece's base (plus offset); without, it's
 *              sized and centred from the piece's bounding box
 *   animation  { type: 'sway' | 'bob' | 'spin' | 'breathe', amount?, speed? }
 *   ...        anything the type itself needs (e.g. src for 'model')
 */
export function createAccessories(stand) {
  const root = new THREE.Group();
  root.name = 'accessories';
  stand.group.add(root);

  const sets = new Map(); // channel -> { group, items }
  let active = null;

  function buildItem(spec, index) {
    const factory = ACCESSORY_TYPES[spec.type];
    if (!factory) throw new Error(`Unknown accessory type "${spec.type}"`);
    const slot = stand.slots[spec.slot];
    if (!slot) throw new Error(`Unknown accessory slot "${spec.slot}"`);

    // placement: where it stands (+ its shadow)  >  motion: animation  >  the piece
    const placement = new THREE.Group();
    placement.name = spec.name ?? `${spec.type}@${spec.slot}`;
    const [px = 0, py = 0, pz = 0] = spec.position ?? [];
    placement.position.set(slot.x + px, slot.y + py, slot.z + pz);
    const [rx = 0, ry = 0, rz = 0] = spec.rotation ?? [];
    placement.rotation.set(rx * DEG, ry * DEG, rz * DEG);
    if (Array.isArray(spec.scale)) placement.scale.set(...spec.scale);
    else placement.scale.setScalar(spec.scale ?? 1);

    const motion = new THREE.Group();
    placement.add(motion);
    const item = factory(spec);
    motion.add(item.group);

    const ready = Promise.resolve(item.ready).then(() => {
      applyMaterials(item.group, spec.materials);
      if (spec.shadow !== false) placement.add(shadowFor(placement, item.group, spec.shadow ?? {}, py));
    });
    ready.catch((err) => console.error(`Accessory ${placement.name} failed to load`, err));

    return { spec, placement, motion, item, phase: index * 1.7 };
  }

  /** A contact shadow on the slot's surface, sized from the piece's footprint unless given. */
  function shadowFor(placement, object, { size, opacity = 0.7, offset = [0, 0] }, liftY) {
    placement.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(object).applyMatrix4(placement.matrixWorld.clone().invert());
    const [w, d] = size ?? [(box.max.x - box.min.x) * 1.3, (box.max.z - box.min.z) * 1.3];
    const s = contactShadow(w, d, opacity);
    const cx = size ? 0 : (box.min.x + box.max.x) / 2;
    const cz = size ? 0 : (box.min.z + box.max.z) / 2;
    s.position.set(cx + offset[0], -liftY / placement.scale.y, cz + offset[1]);
    return s;
  }

  function buildSet(ch) {
    const group = new THREE.Group();
    group.name = `accessories:${ch}`;
    group.visible = false;
    const items = (LINEUP[ch]?.accessories ?? []).map(buildItem);
    items.forEach((i) => group.add(i.placement));
    root.add(group);
    const set = { group, items };
    sets.set(ch, set);
    return set;
  }

  const setFor = (ch) => sets.get(ch) ?? buildSet(ch);

  /** Show channel ch's accessories (called at the switch, under the static). */
  function apply(ch) {
    if (active) active.group.visible = false;
    active = setFor(ch);
    active.group.visible = true;
  }

  /** Build every channel's set now, so models start loading before they're needed. */
  function preload() {
    Object.keys(LINEUP).forEach((ch) => setFor(Number(ch)));
  }

  function tick(t, dt) {
    active?.items.forEach(({ spec, motion, item, phase }) => {
      if (spec.animation) MOTIONS[spec.animation.type]?.(motion, t + phase, spec.animation);
      item.tick?.(t, dt);
    });
  }

  /** Rebuild one channel's set from the current LINEUP (handy while designing in the console). */
  function reload(ch) {
    const old = sets.get(ch);
    if (old) {
      root.remove(old.group);
      old.group.traverse((o) => {
        o.geometry?.dispose();
        [].concat(o.material ?? []).forEach((m) => m.dispose());
      });
      sets.delete(ch);
    }
    if (active === old) {
      active = null;
      apply(ch);
    }
  }

  // ---------- authoring aid: ?slots in the URL, or accessories.showSlots(true) ----------
  let markers = null;
  function showSlots(on = true) {
    if (!markers) {
      markers = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: '#ff3b6b', depthTest: false, transparent: true, opacity: 0.8 });
      Object.values(stand.slots).forEach((p) => {
        // An upright pin (the camera sees the surfaces almost edge-on).
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), mat);
        pin.position.copy(p).add({ x: 0, y: 0.15, z: 0 });
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat);
        head.position.y = 0.15;
        pin.add(head);
        pin.renderOrder = head.renderOrder = 10;
        markers.add(pin);
      });
      root.add(markers);
    }
    markers.visible = on;
  }

  return { apply, preload, tick, reload, showSlots, sets, types: ACCESSORY_TYPES };
}
