import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LINEUP, asset } from './config.js';

/**
 * Per-channel room dressing: an optional full-screen backdrop image (cover-fit,
 * crossfaded in during the static), the studio colour, a light tint, and the
 * colours of the books and lamp.
 */
export function createRoom({ scene, renderer, studio, lights, accessories }) {
  // ---------- tinted environment reflections ----------
  // The studio reflection environment with its light panels and walls pulled
  // toward the channel's reflection colour, so glossy cream, walnut and metals
  // pick up a hint of the room. One PMREM per channel, cached.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = new Map();
  function envFor(ch) {
    if (envCache.has(ch)) return envCache.get(ch);
    const { color, strength } = LINEUP[ch].reflections;
    const tint = new THREE.Color('#ffffff').lerp(new THREE.Color(color), strength);
    const room = new RoomEnvironment();
    room.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.color.multiply(tint);
      }
    });
    const tex = pmrem.fromScene(room, 0.04).texture;
    room.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
    envCache.set(ch, tex);
    return tex;
  }

  // ---------- full-screen backdrop image ----------
  const imageAspect = 1672 / 941;
  // Where the wall meets the floor in the image, as a fraction from the top.
  const IMAGE_FLOOR_LINE = 745 / 941;

  const uniforms = {
    uMap: { value: null },
    uOpacity: { value: 0 },
    uScreenAspect: { value: 1 },
    uImageAspect: { value: imageAspect },
    uCropY: { value: 0 }, // bottom of the visible slice of the image (wide screens)
  };
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      // Opaque pass (so it draws before the TV), but still alpha-blended for the crossfade.
      transparent: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOpacity;
        uniform float uScreenAspect;
        uniform float uImageAspect;
        uniform float uCropY;
        varying vec2 vUv;
        void main() {
          // object-fit: cover. On wide screens the vertical crop slides so the
          // floor line sits where it does on a standard screen (see cropFor()).
          vec2 uv = vUv;
          if (uScreenAspect > uImageAspect) uv.y = uCropY + uv.y * (uImageAspect / uScreenAspect);
          else uv.x = 0.5 + (uv.x - 0.5) * (uScreenAspect / uImageAspect);
          gl_FragColor = vec4(texture2D(uMap, uv).rgb, uOpacity);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1; // after the cyc (-2), before everything else
  backdrop.visible = false;
  scene.add(backdrop);
  studio.group.traverse((o) => {
    if (o.name === 'backdrop') o.renderOrder = -2;
  });

  const images = {};
  const loader = new THREE.TextureLoader();
  function imageFor(path) {
    if (!images[path]) {
      images[path] = loader.load(asset(path));
      images[path].colorSpace = THREE.SRGBColorSpace;
      images[path].anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    return images[path];
  }
  // Preload every room so the crossfade never waits on the network.
  Object.values(LINEUP).forEach((c) => c.room && imageFor(c.room));

  /** NDC y of the image's floor line for the current screen aspect (cover-fit). */
  const FLOOR_V = 1 - IMAGE_FLOOR_LINE; // floor line in image uv (bottom = 0)

  /** Vertical crop for wide screens: keep the floor line at its natural height. */
  function cropFor(aspect) {
    if (aspect <= imageAspect) return { k: 1, o: 0 };
    const k = imageAspect / aspect; // visible fraction of the image height
    const o = THREE.MathUtils.clamp(FLOOR_V - FLOOR_V * k, 0, 1 - k);
    return { k, o };
  }

  /** NDC y of the image's floor line for the current screen aspect. */
  function floorLineNdc(aspect) {
    const { k, o } = cropFor(aspect);
    return 2 * ((FLOOR_V - o) / k) - 1;
  }

  function setAspect(aspect) {
    uniforms.uScreenAspect.value = aspect;
    uniforms.uCropY.value = cropFor(aspect).o;
  }

  // ---------- channel lighting ----------
  // Ambient and rim lights take the channel's colours; key and fill stay mostly
  // neutral (a touch of ambient) so the product colours still read true.
  const keyBase = lights.key.color.clone();
  const fillBase = lights.fill.color.clone();
  const softBase = lights.softbox.color.clone();

  let tweens = [];
  function apply(ch, { instant = false } = {}) {
    tweens.forEach((t) => t.kill());
    tweens = [];
    const c = LINEUP[ch];
    const dur = instant ? 0 : 1;
    const to = (target, vars) => tweens.push(gsap.to(target, { duration: dur, ease: 'power2.inOut', ...vars }));
    const toColor = (color, value) => {
      const t = new THREE.Color(value);
      to(color, { r: t.r, g: t.g, b: t.b });
    };

    // Backdrop image crossfades in/out under cover of the static burst.
    if (c.room) {
      uniforms.uMap.value = imageFor(c.room);
      backdrop.visible = true;
    }
    to(uniforms.uOpacity, {
      value: c.room ? 1 : 0,
      duration: instant ? 0 : 0.5,
      delay: instant ? 0 : 0.04,
      ease: 'power1.inOut',
      onComplete: () => (backdrop.visible = uniforms.uOpacity.value > 0),
    });

    // Studio colour (only seen when there's no image).
    const bg = new THREE.Color(c.backdrop);
    const cur = studio.material.color.clone();
    to(cur, { r: bg.r, g: bg.g, b: bg.b, duration: instant ? 0 : 1.1, onUpdate: () => studio.setBackdrop(cur) });
    if (instant) studio.setBackdrop(bg);

    const ambient = new THREE.Color(c.ambient);
    const rim = new THREE.Color(c.rim);
    toColor(lights.hemi.color, ambient);
    toColor(lights.hemi.groundColor, ambient.clone().multiplyScalar(0.45));
    toColor(lights.key.color, keyBase.clone().lerp(ambient, 0.12));
    toColor(lights.softbox.color, softBase.clone().lerp(ambient, 0.1));
    toColor(lights.fill.color, fillBase.clone().lerp(ambient, 0.35));
    lights.rims.forEach((r) => toColor(r.color, rim));

    // Reflections swap under cover of the static burst.
    scene.environment = envFor(ch);

    // Accessories: same pieces recolour smoothly; different pieces are swapped in.
    accessories.apply(c.accessories, { toColor });
  }

  return { apply, floorLineNdc, setAspect };
}
