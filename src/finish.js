import * as THREE from 'three';
import gsap from 'gsap';
import { PALETTE } from './config.js';
import { dialTexture, nameplateTexture } from './textures.js';

/**
 * Lets a wood material's grain be toned down: grain 1 = the texture as made,
 * 0 = its flat average colour. Keeps the tint (material colour) working as usual.
 */
function installGrain(mat) {
  const mean = mat.map.userData.mean;
  mat.userData.grain = { value: 1 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = mat.userData.grain;
    shader.uniforms.uGrainMean = { value: mean };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uGrain;\nuniform vec3 uGrainMean;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          sampledDiffuseColor.rgb = mix( uGrainMean, sampledDiffuseColor.rgb, uGrain );
          diffuseColor *= sampledDiffuseColor;
        #endif`,
      );
  };
}

/** Colour that retints a wood texture so its average lands on the target tone (null = as made). */
function tintFor(mat, target) {
  if (!target) return new THREE.Color(1, 1, 1);
  const mean = mat.map.userData.mean;
  const t = new THREE.Color(target);
  return new THREE.Color(Math.min(1.6, t.r / mean.r), Math.min(1.6, t.g / mean.g), Math.min(1.6, t.b / mean.b));
}

/**
 * Per-channel TV and console finishes (see CLASSIC_FINISH in config.js).
 * Colours and surface values ease across under the static; printed textures
 * (dial faces, the badge) are re-made in the new colours and cached.
 */
export function createFinishes({ tv, stand }) {
  const t = tv.materials;
  const s = stand.materials;
  [t.panelWood, s.wood, s.drawerWood].forEach(installGrain);
  const drawerBase = s.drawerWood.color.clone(); // drawer fronts stay a shade deeper than the carcass
  const textures = new Map();
  const cached = (key, make) => {
    if (!textures.has(key)) textures.set(key, make());
    return textures.get(key);
  };
  let swap = null;

  function apply(f, { toColor, to, instant = false }) {
    const surface = (mat, o) => {
      if (o.color) toColor(mat.color, o.color);
      ['roughness', 'clearcoat', 'clearcoatRoughness', 'sheen'].forEach((k) => {
        if (o[k] !== undefined && k in mat) to(mat, { [k]: o[k] });
      });
      if (o.sheenColor && mat.sheenColor) toColor(mat.sheenColor, o.sheenColor);
    };
    const metal = (mat, o) => {
      surface(mat, o);
      toColor(mat.emissive, o.emissive ?? '#000000');
      to(mat, { emissiveIntensity: o.glow ?? 0 });
    };

    surface(t.body, f.body);
    surface(t.bezel, f.bezel);
    metal(t.chrome, f.trim);
    metal(t.brushed, f.brushed);
    metal(t.legs, f.legs);
    metal(s.metal, f.consoleMetal);
    toColor(t.badgeEdge.color, f.badge.color ?? PALETTE.brass);
    t.pointers.forEach((m) => toColor(m.color, f.pointer));

    toColor(t.panelWood.color, tintFor(t.panelWood, f.panelWood.color));
    to(t.panelWood.userData.grain, { value: f.panelWood.grain });
    const consoleTint = tintFor(s.wood, f.console.color);
    toColor(s.wood.color, consoleTint);
    toColor(s.drawerWood.color, drawerBase.clone().multiply(consoleTint));
    to(s.wood.userData.grain, { value: f.console.grain });
    to(s.drawerWood.userData.grain, { value: f.console.grain });

    // Printed parts swap mid-transition, while the static is at its height.
    const printed = () => {
      t.badgeFace.map = cached(`badge:${f.badge.color}`, () => nameplateTexture(t.badgeFace.userData.text, f.badge.color));
      t.dials.forEach((m) => {
        const labels = m.userData.labels;
        m.map = cached(`dial:${labels.join(',')}:${f.dial.face}:${f.dial.ink}`, () => dialTexture(labels, f.dial));
      });
    };
    swap?.kill();
    if (instant) printed();
    else swap = gsap.delayedCall(0.12, printed);
  }

  return { apply };
}
