import * as THREE from 'three';
import gsap from 'gsap';
import { LINEUP, asset } from './config.js';

/**
 * Per-channel room dressing: an optional full-screen backdrop image (cover-fit,
 * crossfaded in during the static), the studio colour, a light tint, and the
 * colours of the books and lamp.
 */
export function createRoom({ scene, renderer, studio, lights, stand }) {
  // ---------- full-screen backdrop image ----------
  const imageAspect = 1672 / 941;
  // Where the wall meets the floor in the image, as a fraction from the top.
  const IMAGE_FLOOR_LINE = 745 / 941;

  const uniforms = {
    uMap: { value: null },
    uOpacity: { value: 0 },
    uScreenAspect: { value: 1 },
    uImageAspect: { value: imageAspect },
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
        varying vec2 vUv;
        void main() {
          // object-fit: cover. On wide screens the crop comes off the top,
          // so the floor (and the stand's feet) always stay in view.
          vec2 uv = vUv;
          if (uScreenAspect > uImageAspect) uv.y = uv.y * (uImageAspect / uScreenAspect);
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
  function floorLineNdc(aspect) {
    const v = 1 - IMAGE_FLOOR_LINE; // uv space, bottom = 0
    const screenV = aspect > imageAspect ? v / (imageAspect / aspect) : v; // matches the shader's crop
    return 2 * screenV - 1;
  }

  function setAspect(aspect) {
    uniforms.uScreenAspect.value = aspect;
  }

  // ---------- lighting tint ----------
  // Each light keeps its base colour and moves part of the way to the channel tint.
  const tintable = [
    { color: lights.hemi.color, amount: 0.45 },
    { color: lights.hemi.groundColor, amount: 0.35 },
    { color: lights.key.color, amount: 0.25 },
    { color: lights.softbox.color, amount: 0.2 },
    { color: lights.fill.color, amount: 0.5 },
    { color: lights.rim.color, amount: 0.6 },
  ].map((t) => ({ ...t, base: t.color.clone() }));

  // ---------- per-channel prop colours ----------
  function lookFor(ch) {
    const c = LINEUP[ch];
    const card = new THREE.Color(c.card);
    const hsl = card.getHSL({});
    const tone = (l, s = hsl.s) => new THREE.Color().setHSL(hsl.h, Math.min(s, 0.75), l);
    return {
      books: (c.books ?? [tone(0.3), tone(0.55), '#efe6d2', tone(0.42, hsl.s * 0.6), tone(0.68)]).map(
        (b) => new THREE.Color(b),
      ),
      shade: new THREE.Color(c.lamp ?? new THREE.Color('#f4ead8').lerp(card, 0.12)),
      light: new THREE.Color(c.light ?? c.card),
    };
  }

  let tweens = [];
  function apply(ch, { instant = false } = {}) {
    tweens.forEach((t) => t.kill());
    tweens = [];
    const c = LINEUP[ch];
    const look = lookFor(ch);
    const dur = instant ? 0 : 1;
    const to = (target, vars) => tweens.push(gsap.to(target, { duration: dur, ease: 'power2.inOut', ...vars }));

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

    tintable.forEach((t) => {
      const target = t.base.clone().lerp(look.light, t.amount);
      to(t.color, { r: target.r, g: target.g, b: target.b });
    });

    stand.materials.books.forEach((m, i) => {
      const target = look.books[i % look.books.length];
      to(m.color, { r: target.r, g: target.g, b: target.b });
    });
    const s = look.shade;
    to(stand.materials.shade.color, { r: s.r, g: s.g, b: s.b });
    const glow = new THREE.Color('#ffd6a0').lerp(look.light, 0.2);
    to(stand.lampLight.color, { r: glow.r, g: glow.g, b: glow.b });
  }

  return { apply, floorLineNdc, setAspect };
}
