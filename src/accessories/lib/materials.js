import * as THREE from 'three';

// Reusable accessory materials. Each takes plain values (hex colours, numbers)
// so a trend can restyle a piece from its config. Names are set so channel
// configs can also override them by name (see applyMaterials in ../index.js).

/**
 * Thick coloured glass: real transmission (the room and anything inside shows
 * through, tinted), with absorption so thicker parts read deeper.
 */
export function glass({
  color, // tint of the light passing through (keep it fairly light)
  attenuationColor = color, // colour the glass absorbs toward in its thick parts
  transmission = 1,
  roughness = 0.06,
  thickness = 0.35,
  attenuationDistance = 0.4,
  ior = 1.5,
  emissive = '#000000',
  emissiveIntensity = 0,
  name = 'glass',
} = {}) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color,
    transmission,
    roughness,
    thickness,
    ior,
    attenuationColor,
    attenuationDistance,
    specularIntensity: 1,
    clearcoat: 0.6,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    emissive,
    emissiveIntensity,
  });
}

/** Metal with a fine directional grain (anisotropic highlights), e.g. brushed or antique brass. */
export function brushedMetal({ color = '#c9a35e', roughness = 0.32, anisotropy = 0.7, name = 'brass' } = {}) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color,
    metalness: 1,
    roughness,
    anisotropy,
    envMapIntensity: 1.4,
  });
}

/** Polished metal (gold clasps, trims). */
export function polishedMetal({ color = '#d8b06a', roughness = 0.18, name = 'gold' } = {}) {
  return new THREE.MeshPhysicalMaterial({ name, color, metalness: 1, roughness, envMapIntensity: 1.6 });
}

/** Velvet: matte body with a soft sheen that brightens at grazing angles. */
export function velvet({ color, sheenColor, roughness = 0.92, name = 'velvet' } = {}) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color,
    roughness,
    sheen: 1,
    sheenColor: sheenColor ?? new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35),
    sheenRoughness: 0.45,
    envMapIntensity: 0.6,
  });
}

/**
 * Woven cloth (wool, cotton): matte, with a soft sheen at grazing angles and
 * a woven bump. map / bumpMap usually come from lib/textiles.js.
 */
export function fabric({ map = null, bumpMap = null, bumpScale = 0.6, color = '#ffffff', roughness = 0.88, sheen = 0.6, sheenColor = '#fff1dc', name = 'fabric', ...rest } = {}) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color,
    map,
    bumpMap,
    bumpScale,
    roughness,
    sheen,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness: 0.6,
    envMapIntensity: 0.5,
    ...rest,
  });
}

/** Painted or vitreous enamel (appliances, clock cases): saturated colour under a satin clearcoat. */
export function enamel({ color, roughness = 0.3, clearcoat = 0.8, clearcoatRoughness = 0.12, name = 'enamel' } = {}) {
  return new THREE.MeshPhysicalMaterial({ name, color, roughness, clearcoat, clearcoatRoughness, envMapIntensity: 1 });
}

/** Turned and polished wood (handles, mallets, bases); a light clearcoat like a waxed finish. */
export function waxedWood({ color = '#b07a45', roughness = 0.45, clearcoat = 0.35, name = 'wood' } = {}) {
  return new THREE.MeshPhysicalMaterial({ name, color, roughness, clearcoat, clearcoatRoughness: 0.3, envMapIntensity: 0.8 });
}

/** Glazed ceramic: coloured body under a glassy clearcoat. */
export function glazedCeramic({ color, roughness = 0.35, glaze = 1, glazeRoughness = 0.05, name = 'ceramic' } = {}) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color,
    roughness,
    clearcoat: glaze,
    clearcoatRoughness: glazeRoughness,
    envMapIntensity: 1.1,
  });
}

/** Soft organic surface for petals and leaves; vertex colours carry the colour variation. */
export function botanical({ roughness = 0.6, sheen = 0.5, sheenColor = '#ffffff', translucency = 0.08, name = 'petals' } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    name,
    color: '#ffffff',
    vertexColors: true,
    roughness,
    sheen,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness: 0.5,
    emissive: '#ffffff',
    emissiveIntensity: translucency, // a little light coming through the petal...
    side: THREE.DoubleSide,
  });
  // ...in the petal's own colour, not white.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;',
    );
  };
  return m;
}
