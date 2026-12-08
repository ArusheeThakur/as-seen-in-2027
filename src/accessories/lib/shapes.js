import * as THREE from 'three';

// Reusable procedural shapes for accessories: turned (lathe) solids with real
// wall thickness, organic petals and leaves, stems and soft fruit forms.

const v2 = ([x, y]) => new THREE.Vector2(x, y);

/** A smooth curve through [radius, height] points, sampled evenly. */
export function smoothProfile(points, samples = 64) {
  return new THREE.SplineCurve(points.map(v2)).getSpacedPoints(samples);
}

/**
 * A turned hollow form with real wall thickness, from its outer silhouette.
 * outer: [radius, height] points, ordered bottom to top.
 *   open: 'top'    a vessel (vase): closed base of baseThickness, open mouth with a rounded lip
 *   open: 'bottom' a dome (lamp shade): open rim at the bottom with a rounded edge
 */
export function shellGeometry(outer, { thickness = 0.03, baseThickness = thickness * 2, open = 'top', samples = 48, segments = 56 } = {}) {
  const pts = smoothProfile(outer, samples);
  // Outward normal of each point (the silhouette runs upward, so outward is to its right).
  const normals = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    return new THREE.Vector2(t.y, -t.x);
  });
  const inner = pts.map((p, i) => p.clone().sub(normals[i].clone().multiplyScalar(thickness)));

  // A rounded lip joining the outer and inner walls at point i.
  const lip = (i, from, to) => {
    const c = pts[i].clone().sub(normals[i].clone().multiplyScalar(thickness / 2));
    const n = normals[i];
    const a0 = Math.atan2(n.y, n.x);
    const out = [];
    for (let k = 1; k < 8; k++) {
      const a = a0 + (from + (to - from) * (k / 8)) * Math.PI;
      out.push(new THREE.Vector2(c.x + Math.cos(a) * (thickness / 2), c.y + Math.sin(a) * (thickness / 2)));
    }
    return out;
  };

  let profile;
  if (open === 'top') {
    // Base centre -> outer wall up -> lip over the top -> inner wall down -> inner floor.
    const top = pts.length - 1;
    const innerWall = inner.filter((p) => p.y > baseThickness).reverse();
    profile = [
      new THREE.Vector2(0, pts[0].y),
      ...pts,
      ...lip(top, 0, 1),
      ...innerWall,
      new THREE.Vector2(0, baseThickness),
    ];
  } else {
    // Inner apex -> inner wall down -> rounded rim -> outer wall up to the apex.
    profile = [...inner.slice().reverse(), ...lip(0, 1, 2), ...pts];
  }
  profile.forEach((p) => (p.x = Math.max(p.x, 0)));
  const geo = new THREE.LatheGeometry(profile, segments);
  geo.computeVertexNormals();
  return geo;
}

/** A solid turned form (bases, trays, knobs) from [radius, height] points, bottom to top. */
export function turnedGeometry(points, { samples = 48, segments = 64 } = {}) {
  const geo = new THREE.LatheGeometry(smoothProfile(points, samples), segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * An organic petal or leaf, growing along +y from its base at the origin, its
 * face toward +z. Rounded tip, narrow claw at the base, cupped across and
 * curled along its length; optional ruffled edge. Colours blend base -> edge.
 */
export function petalGeometry({
  length = 0.2,
  width = 0.08,
  cup = 0.3, // edges lift toward +z
  curl = 0.25, // tip bends toward +z (negative: away)
  ruffle = 0, // wavy edge
  pointed = 0, // 0 = round tip, 1 = more pointed (leaves)
  colors = ['#ffffff', '#ffffff'],
  seed = 0,
} = {}) {
  const geo = new THREE.PlaneGeometry(1, 1, 10, 18);
  const p = geo.attributes.position;
  const base = new THREE.Color(colors[0]);
  const edge = new THREE.Color(colors[1]);
  const mid = colors[2] ? new THREE.Color(colors[2]) : base.clone().lerp(edge, 0.5);
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const v = p.getX(i) * 2; // -1..1 across
    const u = p.getY(i) + 0.5; // 0..1 along
    const tip = 1 - Math.pow(u, 3 + pointed * 6);
    const w = width * 1.25 * Math.pow(u, 0.5) * Math.sqrt(Math.max(0, tip)) * (1 - pointed * 0.35 * u);
    const x = v * w;
    const y = length * u;
    let z = curl * length * u * u; // bends along its length
    z += cup * w * v * v; // edges lift forward: a shallow scoop
    if (ruffle) z += ruffle * width * Math.sin(v * 7 + u * 9 + seed) * u * u * Math.abs(v);
    p.setXYZ(i, x, y, z);
    // Colour: deeper at the throat and along the centre, lighter toward the edges.
    const t = THREE.MathUtils.clamp(u * 0.75 + Math.abs(v) * 0.35, 0, 1);
    if (t < 0.5) c.copy(base).lerp(mid, t * 2);
    else c.copy(mid).lerp(edge, (t - 0.5) * 2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** A smooth tube along points (stems, wire). */
export function stemGeometry(points, radius = 0.012, { taper = 0.35, segments = 48 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, segments, radius, 8, false);
  // Taper toward the end of the curve.
  if (taper) {
    const p = geo.attributes.position;
    const ring = 9; // radial segments + 1
    for (let s = 0; s <= segments; s++) {
      const k = 1 - taper * (s / segments);
      const centre = curve.getPointAt(s / segments);
      for (let r = 0; r < ring; r++) {
        const i = s * ring + r;
        p.setXYZ(i, centre.x + (p.getX(i) - centre.x) * k, centre.y + (p.getY(i) - centre.y) * k, centre.z + (p.getZ(i) - centre.z) * k);
      }
    }
    geo.computeVertexNormals();
  }
  return { geo, curve };
}

/**
 * A soft fruit-like sphere: slightly squat, with a dimple where the stem goes
 * in (top) and a smaller one underneath, plus a faint seam down one side.
 */
export function fruitGeometry(radius, { squash = 0.92, dimple = 0.22, seam = 0.025, segments = 36 } = {}) {
  const geo = new THREE.SphereGeometry(radius, segments, segments * 0.75);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const top = Math.acos(THREE.MathUtils.clamp(v.y, -1, 1)); // 0 at the top pole
    const bottom = Math.PI - top;
    let r = 1;
    r -= dimple * Math.exp(-(top * top) / 0.09);
    r -= dimple * 0.3 * Math.exp(-(bottom * bottom) / 0.05);
    r -= seam * Math.exp(-(v.x * v.x) / 0.004) * Math.max(0, v.z); // shallow crease on the front
    r *= 1 + 0.03 * Math.sin(top * 2); // fuller shoulders
    p.setXYZ(i, v.x * r * radius, v.y * r * radius * squash, v.z * r * radius);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Deterministic pseudo-random in [0, 1) for stable, natural variation. */
export function seeded(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
