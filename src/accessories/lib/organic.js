import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { petalGeometry, stemGeometry, seeded } from './shapes.js';

// Natural forms for accessories: noise, stones, moss and fern fronds.
// All deterministic (seeded), so a piece looks the same on every load.

// ---------- noise ----------
function hash3(x, y, z, seed) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1] at a 3D point. */
export function noise3(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, seed);
  const lerp = THREE.MathUtils.lerp;
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
}

/** Fractal noise (a few octaves), roughly in [0, 1]. */
export function fbm(x, y, z, seed = 0, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * f, y * f, z * f, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

// ---------- stones ----------
/**
 * An irregular, weathered stone: a sphere pushed about by fractal noise,
 * squashed to `size` and flattened underneath so it sits. Colours vary across
 * it (vertex colours). If `moss` is given, patches where moss grows (mostly on
 * top, with ragged edges) are tinted dark green underneath and returned as
 * surface points for mossTufts().
 *   size   [w, h, d]     seed     variation     lumpy  0-1 (default 0.35)
 *   colors [dark, light] stone tones
 *   moss   { cover 0-1, under (colour beneath the tufts) }
 * Returns { geometry, mossPoints: [{ position, normal, weight }] }.
 */
export function stoneGeometry({ size = [0.4, 0.25, 0.32], seed = 1, lumpy = 0.35, colors = ['#5d554b', '#9a9083'], moss = null, detail = 5 } = {}) {
  let geo = new THREE.IcosahedronGeometry(1, detail);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.4 + seed, v.y * 1.4, v.z * 1.4, seed, 4);
    const r = 1 + lumpy * (n - 0.5) * 1.6 + 0.04 * (noise3(v.x * 7, v.y * 7, v.z * 7, seed + 3) - 0.5);
    v.multiplyScalar(r);
    v.set(v.x * size[0] / 2, v.y * size[1] / 2, v.z * size[2] / 2);
    // Settle: flatten the underside.
    const floor = -size[1] * 0.32;
    if (v.y < floor) v.y = floor + (v.y - floor) * 0.15;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // Sit the flat base at y = 0.
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();

  const n = geo.attributes.normal;
  const dark = new THREE.Color(colors[0]);
  const light = new THREE.Color(colors[1]);
  const under = new THREE.Color(moss?.under ?? '#2f3a1c');
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const mossPoints = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ny = n.getY(i);
    // Mottled stone: broad patches plus fine speckle.
    const t = THREE.MathUtils.clamp(fbm(v.x * 6, v.y * 6, v.z * 6, seed + 9, 3) * 1.3 - 0.15 + 0.08 * ny, 0, 1);
    c.copy(dark).lerp(light, t);
    if (moss) {
      // Moss favours the tops, with ragged noise-driven edges.
      const m = fbm(v.x * 5 + 2, v.y * 5, v.z * 5, seed + 21, 4) + ny * 0.45 + moss.cover * 0.9 - 0.95;
      const w = THREE.MathUtils.smoothstep(m, 0, 0.12);
      if (w > 0) {
        c.lerp(under, w);
        mossPoints.push({ position: v.clone(), normal: new THREE.Vector3(n.getX(i), ny, n.getZ(i)), weight: w });
      }
    }
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return { geometry: geo, mossPoints };
}

// ---------- moss ----------
/**
 * A fuzzy carpet of moss over surface points: many tiny tufts (instanced),
 * each a small rounded cushion leaning along the surface normal, in varied
 * greens with the odd sunlit tip, so it reads as soft texture rather than a
 * smooth green blob.
 *   points  [{ position, normal, weight }] (e.g. from stoneGeometry)
 *   count   tufts (default 900)     size  tuft radius (default 0.022)
 *   colors  greens to pick from     seed
 */
export const MOSS_GREENS = ['#27391a', '#33491d', '#3f5a22', '#4c6a27', '#5b7a2e', '#6e8a38', '#879c4a'];

export function mossTufts(points, { count = 900, size = 0.022, colors = MOSS_GREENS, seed = 4, name = 'moss' } = {}) {
  const rand = seeded(seed);
  // A sprig: a slim five-sided cone, so the carpet reads as fine upright fronds, not beads.
  const tuft = new THREE.ConeGeometry(0.55, 1.8, 5, 1);
  tuft.translate(0, 0.8, 0);
  const mat = new THREE.MeshPhysicalMaterial({ name, color: '#ffffff', roughness: 0.92, sheen: 0.35, sheenColor: new THREE.Color('#a9c26a'), sheenRoughness: 0.6, envMapIntensity: 0.35 });
  const mesh = new THREE.InstancedMesh(tuft, mat, Math.max(1, count));
  const palette = colors.map((h) => new THREE.Color(h));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const usable = points.filter((pt) => pt.weight > 0.25);
  let made = 0;
  for (let k = 0; k < count && usable.length; k++) {
    const pt = usable[Math.floor(rand() * usable.length)];
    const nrm = pt.normal.clone().normalize();
    // Lean a little off the normal, and shrink toward patch edges.
    nrm.x += (rand() - 0.5) * 0.8;
    nrm.z += (rand() - 0.5) * 0.8;
    nrm.normalize();
    q.setFromUnitVectors(up, nrm);
    const r = size * (0.55 + rand() * 0.75) * (0.5 + 0.5 * pt.weight);
    s.set(r, r * (0.6 + rand() * 1.1), r);
    const pos = pt.position.clone().addScaledVector(pt.normal, -r * 0.25).add(new THREE.Vector3((rand() - 0.5) * size, (rand() - 0.5) * size * 0.5, (rand() - 0.5) * size));
    m.compose(pos, q, s);
    mesh.setMatrixAt(made, m);
    c.copy(palette[Math.floor(rand() * palette.length)]).multiplyScalar(0.8 + rand() * 0.35);
    mesh.setColorAt(made, c);
    made++;
  }
  mesh.count = made;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/** A low mound of moss: a soft, flattened stone entirely carpeted, for terrarium floors. */
export function mossMound({ size = [0.3, 0.12, 0.26], seed = 1, count = 1600, tuft = 0.012, colors } = {}) {
  const group = new THREE.Group();
  const { geometry, mossPoints } = stoneGeometry({ size, seed, lumpy: 0.25, colors: ['#22301a', '#2f4019'], moss: { cover: 1.6, under: '#26351a' }, detail: 4 });
  group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'moss-bed', vertexColors: true, roughness: 1 })));
  group.add(mossTufts(mossPoints, { count, size: tuft, seed: seed + 50, colors }));
  return group;
}

// ---------- ferns ----------
/**
 * A fern frond: a curved rachis with paired leaflets that shorten toward the
 * tip. Built along +y, arching toward +z; rotate the group to place it.
 *   length  (default 0.5)   pairs  leaflets per side (default 14)
 *   arch    how far the tip bows (default 0.35)
 *   colors  [base, tip] greens
 */
export function fernFrond({ length = 0.5, pairs = 14, arch = 0.35, colors = ['#3d5e22', '#7fa043'], seed = 3, material } = {}) {
  const group = new THREE.Group();
  const rand = seeded(seed);
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector3(0, length * t, arch * length * t * t));
  }
  const { geo, curve } = stemGeometry(pts, length * 0.012, { taper: 0.7, segments: 32 });
  const leafMat = material ?? new THREE.MeshPhysicalMaterial({ name: 'fern', vertexColors: true, roughness: 0.65, sheen: 0.3, sheenColor: new THREE.Color('#d6e8a0'), side: THREE.DoubleSide });
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ name: 'fern-stem', color: colors[0], roughness: 0.7 })));
  for (let i = 0; i < pairs; i++) {
    const t = 0.12 + (i / pairs) * 0.86;
    const at = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const len = length * 0.2 * Math.sin(Math.PI * Math.min(1, (1 - t) * 1.2 + 0.15)) * (0.9 + rand() * 0.2);
    [-1, 1].forEach((side) => {
      const leaf = new THREE.Mesh(
        petalGeometry({ length: len, width: len * 0.28, cup: 0.15, curl: -0.15, pointed: 0.8, colors: [colors[0], colors[1]], seed: i * 2 + side }),
        leafMat,
      );
      leaf.position.copy(at);
      // Leaflets point outward along x, tilted forward along the rachis and drooping slightly.
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(side, 0.35, 0).normalize());
      const bend = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      leaf.quaternion.copy(bend).multiply(q);
      leaf.rotateY(side * 0.2);
      group.add(leaf);
    });
  }
  return group;
}
