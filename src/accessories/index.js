import { createBooks } from './books.js';
import { createLamp } from './lamp.js';
import { createVase } from './vase.js';
import { createGlassSculpture } from './glass.js';

/**
 * Accessory types. To add one for a new trend, write a factory that returns
 * { group, update(spec, { toColor }), sameShape(spec) } and register it here.
 * Channels pick accessories and their colours in LINEUP[ch].accessories.
 */
export const ACCESSORY_TYPES = {
  books: createBooks,
  lamp: createLamp,
  vase: createVase,
  glass: createGlassSculpture,
};

/**
 * Places accessories in the stand's named slots ('top-left', 'top-right',
 * 'shelf-left', 'shelf-right') and keeps them in step with the channel:
 * same type and shape in a slot -> colours tween; anything else -> rebuilt.
 */
export function createAccessories(stand) {
  const mounted = new Map(); // slot -> { type, item }

  function build(spec) {
    const factory = ACCESSORY_TYPES[spec.type];
    if (!factory) throw new Error(`Unknown accessory type "${spec.type}"`);
    const slot = stand.slots[spec.slot];
    if (!slot) throw new Error(`Unknown accessory slot "${spec.slot}"`);
    const item = factory(spec);
    item.group.position.copy(slot).add({ x: spec.offset?.[0] ?? 0, y: 0, z: spec.offset?.[1] ?? 0 });
    item.group.name = `${spec.type}@${spec.slot}`;
    stand.group.add(item.group);
    return item;
  }

  function remove(slot) {
    const m = mounted.get(slot);
    if (!m) return;
    stand.group.remove(m.item.group);
    m.item.group.traverse((o) => {
      o.geometry?.dispose();
      [].concat(o.material ?? []).forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      });
    });
    mounted.delete(slot);
  }

  function apply(specs, { toColor }) {
    const wanted = new Set(specs.map((s) => s.slot));
    [...mounted.keys()].filter((slot) => !wanted.has(slot)).forEach(remove);
    specs.forEach((spec) => {
      const m = mounted.get(spec.slot);
      if (m && m.type === spec.type && m.item.sameShape(spec)) {
        m.item.update(spec, { toColor });
      } else {
        remove(spec.slot);
        mounted.set(spec.slot, { type: spec.type, item: build(spec) });
      }
    });
  }

  return { apply, mounted };
}
