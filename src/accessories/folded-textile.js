import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fabric } from './lib/materials.js';
import { wovenCheck } from './lib/textiles.js';
import { seeded } from './lib/shapes.js';

/**
 * Re-maps a geometry's UVs by planar projection in scene units (top faces from
 * above, sides from the front or side), so a woven check keeps the same scale
 * on every face instead of being squeezed onto the thin folded edges.
 */
function projectUVs(geo, tile, offset = [0, 0]) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    let u;
    let v;
    if (ay >= ax && ay >= az) [u, v] = [x, -z];
    else if (az >= ax) [u, v] = [x, y - 0.5 * z];
    else [u, v] = [z, y];
    uv.setXY(i, u / tile + offset[0], v / tile + offset[1]);
  }
  uv.needsUpdate = true;
}

/**
 * A neatly folded throw or scarf: soft layers of woven cloth stacked a little
 * unevenly, each with rounded folded edges, a slight puff across the top and a
 * gentle outward bow at the front, so it reads as cloth rather than a stack of
 * boards.
 * spec:
 *   size     [width, depth] of the folded piece (default [0.9, 0.62])
 *   layers   number of folds seen (default 5)
 *   fold     thickness of one layer (default 0.048)
 *   sett     the check (see lib/textiles.js); tile = scene units per repeat (default 0.34)
 *   fringe   { length, count, color } short hem fringe on one end (false for none)
 *   sheen    sheen colour (default warm tan)
 * Base at y = 0.
 */
export function createFoldedTextile(spec) {
  const group = new THREE.Group();
  const [W, D] = spec.size ?? [0.9, 0.62];
  const layers = spec.layers ?? 5;
  const T = spec.fold ?? 0.048;
  const tile = spec.tile ?? 0.34;
  const rand = seeded(spec.seed ?? 5);
  const { map, bump } = wovenCheck({ sett: spec.sett, seed: spec.seed ?? 5 });
  const cloth = fabric({ map, bumpMap: bump, bumpScale: 1, roughness: 0.9, sheen: 0.3, sheenColor: spec.sheen ?? '#d9b48a', name: 'textile' }); // low sheen: seen edge-on, more washes the colour out

  let y = 0;
  const fringeLayer = Math.min(1, layers - 1);
  for (let i = 0; i < layers; i++) {
    const top = i === layers - 1;
    const w = W - rand() * 0.05 - (top ? 0.02 : 0);
    const d = D - rand() * 0.05;
    const t = T * (0.9 + rand() * 0.2);
    const geo = new RoundedBoxGeometry(w, t, d, 6, t * 0.49);
    const p = geo.attributes.position;
    const hw = w / 2;
    const hd = d / 2;
    const wob = rand() * 10;
    for (let j = 0; j < p.count; j++) {
      let px = p.getX(j);
      let py = p.getY(j);
      let pz = p.getZ(j);
      const sx = Math.max(0, 1 - Math.pow(px / hw, 2));
      const sz = Math.max(0, 1 - Math.pow(pz / hd, 2));
      // Each fold is a soft roll: full along the folded front and back edges,
      // pressed thinner toward the open ends, so it reads as cloth, not boards.
      py *= 0.55 + 0.45 * Math.pow(sx, 0.4);
      // Front edge bows out a little; edges wander softly.
      if (pz > 0) pz += 0.02 * sx + 0.005 * Math.sin(px * 13 + wob);
      if (Math.abs(px) > hw * 0.85) px += Math.sign(px) * 0.006 * Math.sin(pz * 11 + wob);
      // The top fold puffs up in the middle.
      if (top && py > 0) py += 0.02 * sx * sz;
      p.setXYZ(j, px, py, pz);
    }
    geo.computeVertexNormals();
    projectUVs(geo, tile, [rand() * 0.05, i * 0.11]);
    const mesh = new THREE.Mesh(geo, cloth);
    const ox = (rand() - 0.5) * 0.05;
    mesh.position.set(ox, y + t / 2, (rand() - 0.5) * 0.035);
    mesh.rotation.y = (rand() - 0.5) * 0.04;
    group.add(mesh);

    // Short fringe at one end of a lower fold, as a throw's hem.
    if (spec.fringe !== false && i === fringeLayer) {
      const f = { length: 0.05, count: 46, color: spec.sett[0][0], ...spec.fringe };
      const strand = new THREE.CylinderGeometry(0.004, 0.003, f.length, 5);
      strand.translate(0, -f.length / 2, 0);
      const strands = new THREE.InstancedMesh(strand, new THREE.MeshStandardMaterial({ name: 'fringe', color: f.color, roughness: 0.95 }), f.count);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      for (let k = 0; k < f.count; k++) {
        const z = -hd + 0.03 + (k / (f.count - 1)) * (d - 0.06);
        e.set(rand() * 0.3 - 0.15, 0, -(Math.PI / 2 - 0.5 - rand() * 0.5)); // out past the left end, drooping
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(ox - hw + 0.004, y + t * 0.5, z), q, new THREE.Vector3(1, 0.7 + rand() * 0.5, 1));
        strands.setMatrixAt(k, m);
      }
      group.add(strands);
    }
    y += t * 0.86; // the folds press into each other
  }

  return { group };
}
