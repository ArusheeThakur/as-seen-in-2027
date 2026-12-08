import * as THREE from 'three';
import { brushedMetal, fabric } from './lib/materials.js';
import { turnedGeometry } from './lib/shapes.js';
import { fabricTextures } from './lib/textiles.js';
import { glowTexture } from '../textures.js';

const glowMap = glowTexture();

/**
 * A classic table lamp: a tapered fabric drum shade in a woven check, on a
 * slim brushed-brass stem with a turned knop and a round stepped base. The bulb
 * glows through the cloth (the weave shows brighter where it's lit), the
 * open top shows the warm lining, and a restrained pool of light falls on the
 * surface below.
 * spec:
 *   height   overall height (default 1.55)
 *   shade    { sett, tile (scene units per repeat, default 0.16), bottom, top
 *              (radii), depth, glow (0-1, light through the cloth, default 0.35),
 *              lining (colour), binding (edge tape colour) }
 *   brass    { color, roughness, anisotropy }
 *   light    { color, intensity (1 = default), distance }
 *   pool     { opacity, size } - the light on the surface below (false for none)
 *   halo     { opacity, size } - soft bloom around the shade (default off: daylight rooms)
 * Base at y = 0.
 */
export function createFabricLamp(spec) {
  const group = new THREE.Group();
  const H = spec.height ?? 1.55;
  const sh = { bottom: 0.5, top: 0.33, depth: 0.62, tile: 0.16, glow: 0.35, lining: '#fff0d2', binding: null, ...spec.shade };
  const light = { color: '#ffc27a', intensity: 1, distance: 3, ...spec.light };
  const brass = brushedMetal({ color: '#B89B62', roughness: 0.3, anisotropy: 0.6, ...spec.brass, name: 'lamp-brass' });

  // Base: a round, stepped brass foot.
  group.add(
    new THREE.Mesh(
      turnedGeometry([
        [0.0, 0.0],
        [0.29, 0.0],
        [0.3, 0.02],
        [0.285, 0.045],
        [0.2, 0.065],
        [0.17, 0.09],
        [0.09, 0.11],
        [0.05, 0.125],
        [0.0, 0.128],
      ]),
      brass,
    ),
  );

  // Stem with a turned knop a third of the way up, up into the shade.
  const shadeBottom = H - sh.depth;
  const stemTop = shadeBottom + sh.depth * 0.45;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, stemTop - 0.12, 24), brass);
  stem.position.y = 0.12 + (stemTop - 0.12) / 2;
  group.add(stem);
  const knop = new THREE.Mesh(
    turnedGeometry([
      [0.0, 0.0],
      [0.04, 0.0],
      [0.075, 0.035],
      [0.07, 0.07],
      [0.04, 0.1],
      [0.0, 0.1],
    ]),
    brass,
  );
  knop.position.y = 0.12 + (shadeBottom - 0.12) * 0.36;
  group.add(knop);

  // Harp ring and finial at the top of the shade.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(sh.top * 0.6, 0.008, 8, 40), brass);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = H - 0.02;
  group.add(ring);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), brass);
  finial.position.y = H + 0.012;
  group.add(finial);

  // Shade: an open tapered drum. The cloth is mapped once around and once up,
  // with the check repeated to `tile` units so its scale matches the room.
  const slant = Math.hypot(sh.bottom - sh.top, sh.depth);
  const around = Math.PI * (sh.bottom + sh.top);
  const [map, bumpMap] = fabricTextures({ sett: sh.sett, seed: sh.seed ?? 11 }, { width: around, height: slant, tile: sh.tile });
  const cloth = fabric({
    map,
    bumpMap,
    bumpScale: 0.8,
    roughness: 0.9,
    sheen: 0.5,
    emissive: '#ffffff',
    emissiveMap: map, // the bulb behind the cloth: the weave lights up in its own colours
    emissiveIntensity: sh.glow * light.intensity,
    name: 'shade-cloth',
  });
  const shadeGeo = new THREE.CylinderGeometry(sh.top, sh.bottom, sh.depth, 72, 1, true);
  const shade = new THREE.Mesh(shadeGeo, cloth);
  shade.position.y = shadeBottom + sh.depth / 2;
  group.add(shade);

  // Lining: the inside of the shade, warm and lit by the bulb.
  const lining = new THREE.Mesh(
    new THREE.CylinderGeometry(sh.top - 0.006, sh.bottom - 0.006, sh.depth - 0.002, 72, 1, true),
    new THREE.MeshStandardMaterial({
      name: 'shade-lining',
      color: sh.lining,
      emissive: light.color,
      emissiveIntensity: 0.55 * light.intensity,
      roughness: 1,
      side: THREE.BackSide,
    }),
  );
  lining.position.copy(shade.position);
  group.add(lining);

  // Binding tape around the top and bottom edges.
  const tape = new THREE.MeshPhysicalMaterial({ name: 'shade-binding', color: sh.binding ?? sh.sett[0][0], roughness: 0.7, sheen: 0.4 });
  [
    [sh.bottom, shadeBottom],
    [sh.top, H],
  ].forEach(([r, y]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, 0.011, 8, 72), tape);
    t.rotation.x = Math.PI / 2;
    t.position.y = y;
    group.add(t);
  });

  // Bulb and its light: restrained, since these are daylit rooms.
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 20, 14),
    new THREE.MeshStandardMaterial({ name: 'bulb', color: '#000000', emissive: light.color, emissiveIntensity: 2 * light.intensity }),
  );
  bulb.position.y = stemTop + 0.08;
  group.add(bulb);
  const point = new THREE.PointLight(light.color, 6 * light.intensity, light.distance, 2);
  point.position.y = shadeBottom - 0.05; // below the cloth, so it lights the surface rather than the shade's outside
  group.add(point);

  if (spec.pool !== false) {
    const p = { opacity: 0.3, size: 1.3, ...spec.pool };
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size, p.size),
      new THREE.MeshBasicMaterial({
        name: 'glow',
        map: glowMap,
        color: light.color,
        transparent: true,
        opacity: p.opacity * Math.min(1.5, light.intensity),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.004;
    pool.renderOrder = 2;
    group.add(pool);
  }

  if (spec.halo) {
    const h = { opacity: 0.35, size: 1.6, ...spec.halo };
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        name: 'halo',
        map: glowMap,
        color: light.color,
        transparent: true,
        opacity: h.opacity * Math.min(1.5, light.intensity),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    halo.scale.setScalar(h.size);
    halo.position.y = shadeBottom + sh.depth * 0.5;
    halo.renderOrder = 3;
    group.add(halo);
  }

  return { group };
}
