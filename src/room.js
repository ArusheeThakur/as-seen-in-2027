import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LINEUP, ROOM_FORMAT, asset, lightingFor, finishFor } from './config.js';
import { setShadowStrength, shadowStrength } from './shadows.js';

/**
 * Per-channel room: a full-screen room image behind the 3D set (crossfaded
 * under cover of the static), the studio colour, the lighting rig, contact
 * shadow strength, reflection tint, the TV and console finish and the
 * channel's accessories.
 */
export function createRoom({ scene, renderer, studio, lights, accessories, finishes }) {
  // ---------- tinted environment reflections ----------
  // The studio reflection environment with its light panels and walls pulled
  // toward the channel's reflection colour, so glossy cream, walnut and metals
  // pick up a hint of the room. One PMREM per channel, cached.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = new Map();
  function envFor(ch) {
    if (envCache.has(ch)) return envCache.get(ch);
    const { color, strength } = lightingFor(ch).reflections;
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

  // ---------- full-screen room image ----------
  // Two layers (from -> to) so one room can crossfade into the next. Each layer
  // is fitted to its own image (see fitFor), so nothing is ever stretched.
  const FLOOR_V = 1 - ROOM_FORMAT.floorLine; // floor line in image uv (bottom = 0)
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  blank.needsUpdate = true;

  const uniforms = {
    uMapA: { value: blank },
    uMapB: { value: blank },
    uAlphaA: { value: 0 }, // 0 = no room on this layer (the studio shows through)
    uAlphaB: { value: 0 },
    uFitA: { value: new THREE.Vector4(1, 1, 0, 0) }, // uv scale (xy) + offset (zw)
    uFitB: { value: new THREE.Vector4(1, 1, 0, 0) },
    uMix: { value: 1 },
  };
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      // Opaque pass (so it draws before the TV), but still alpha-blended over the studio.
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
        uniform sampler2D uMapA;
        uniform sampler2D uMapB;
        uniform float uAlphaA;
        uniform float uAlphaB;
        uniform vec4 uFitA;
        uniform vec4 uFitB;
        uniform float uMix;
        varying vec2 vUv;
        void main() {
          vec3 a = texture2D(uMapA, vUv * uFitA.xy + uFitA.zw).rgb;
          vec3 b = texture2D(uMapB, vUv * uFitB.xy + uFitB.zw).rgb;
          // Premultiplied mix, so fading to or from "no room" reveals the studio.
          float alpha = mix(uAlphaA, uAlphaB, uMix);
          vec3 rgb = mix(a * uAlphaA, b * uAlphaB, uMix) / max(alpha, 1e-4);
          gl_FragColor = vec4(rgb, alpha);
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

  /** A channel's room as { image, floorLine, wallZ } (a bare path uses ROOM_FORMAT). */
  const roomSpec = (room) =>
    !room ? null : typeof room === 'string' ? { ...ROOM_FORMAT, image: room } : { ...ROOM_FORMAT, ...room };

  /** NDC y of the format floor line on the current screen (the camera pins the 3D floor at wallZ to it). */
  function floorLineNdc(aspect) {
    if (aspect <= ROOM_FORMAT.aspect) return 2 * FLOOR_V - 1;
    const k = ROOM_FORMAT.aspect / aspect;
    const o = THREE.MathUtils.clamp(FLOOR_V - FLOOR_V * k, 0, 1 - k);
    return 2 * ((FLOOR_V - o) / k) - 1;
  }

  /**
   * Fit one room image to the screen: cover (never stretched), then slide it
   * vertically, zooming in only as much as needed, so the image's own floor
   * line lands where the 3D floor is at the room's wallZ. The camera and set
   * never move; rooms just say where their wall meets their floor.
   */
  let screenAspect = 1;
  let wallNdc = () => 2 * FLOOR_V - 1; // set by main.js from the resting camera
  function fitFor(tex, spec, out) {
    const imageAspect = tex?.image ? tex.image.width / tex.image.height : ROOM_FORMAT.aspect;
    let kx = 1;
    let ky = 1;
    if (screenAspect > imageAspect) ky = imageAspect / screenAspect; // crop top/bottom
    else kx = screenAspect / imageAspect; // crop the sides
    if (!spec) return out.set(kx, ky, 0.5 - kx / 2, 0);
    const vImg = 1 - spec.floorLine; // image floor line, from the bottom
    const vScr = THREE.MathUtils.clamp((wallNdc(spec.wallZ) + 1) / 2, 0.01, 0.99); // where it must land
    const fit = Math.min(ky, vImg / vScr, (1 - vImg) / (1 - vScr));
    kx *= fit / ky;
    return out.set(kx, fit, 0.5 - kx / 2, vImg - vScr * fit);
  }

  const images = {};
  const loader = new THREE.TextureLoader();
  function imageFor(path) {
    if (!images[path]) {
      images[path] = loader.load(asset(path), (tex) => {
        const a = tex.image.width / tex.image.height;
        if (Math.abs(a / ROOM_FORMAT.aspect - 1) > 0.02) {
          console.warn(`Room ${path} is ${a.toFixed(3)}:1; rooms should be ${ROOM_FORMAT.aspect.toFixed(3)}:1 (ROOM_FORMAT).`);
        }
        refit();
      });
      images[path].colorSpace = THREE.SRGBColorSpace;
      images[path].anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    return images[path];
  }
  // Preload every room so the crossfade never waits on the network.
  Object.values(LINEUP).forEach((c) => c.room && imageFor(roomSpec(c.room).image));

  // What each layer shows (the uniforms hold the textures).
  const layers = { A: null, B: null };
  function refit() {
    fitFor(layers.A && images[layers.A.image], layers.A, uniforms.uFitA.value);
    fitFor(layers.B && images[layers.B.image], layers.B, uniforms.uFitB.value);
  }

  /** Called on resize with the screen aspect and NDC y of the floor at a given depth (resting camera). */
  function setAspect(aspect, ndcOfFloorAt) {
    screenAspect = aspect;
    if (ndcOfFloorAt) {
      // Measure every room's wall depth now, while the camera is at rest.
      const at = new Map();
      Object.values(LINEUP).forEach((c) => {
        const spec = roomSpec(c.room);
        if (spec && !at.has(spec.wallZ)) at.set(spec.wallZ, ndcOfFloorAt(spec.wallZ));
      });
      wallNdc = (z) => at.get(z);
    }
    refit();
  }

  let fade = null;
  /** Crossfade to a room (or to none), timed to sit under the static burst. */
  function showRoom(room, instant) {
    fade?.kill();
    // Whatever is mostly on screen right now becomes the "from" layer.
    if (uniforms.uMix.value >= 0.5) {
      uniforms.uMapA.value = uniforms.uMapB.value;
      uniforms.uAlphaA.value = uniforms.uAlphaB.value;
      layers.A = layers.B;
    }
    const spec = roomSpec(room);
    layers.B = spec;
    uniforms.uMapB.value = spec ? imageFor(spec.image) : blank;
    uniforms.uAlphaB.value = spec ? 1 : 0;
    refit();
    uniforms.uMix.value = 0;
    backdrop.visible = uniforms.uAlphaA.value > 0 || uniforms.uAlphaB.value > 0;
    const done = () => (backdrop.visible = uniforms.uAlphaB.value > 0);
    if (instant) {
      uniforms.uMix.value = 1;
      done();
    } else {
      // The static peaks ~0.06 s after the click and clears by ~0.6 s.
      fade = gsap.to(uniforms.uMix, { value: 1, duration: 0.5, delay: 0.04, ease: 'power1.inOut', onComplete: done });
    }
  }

  // ---------- channel lighting ----------
  // Every light's tuned intensity is its base; channels scale it (lightingFor()).
  const base = {
    hemi: lights.hemi.intensity,
    key: lights.key.intensity,
    softbox: lights.softbox.intensity,
    fill: lights.fill.intensity,
    rims: lights.rims.map((r) => r.intensity),
  };

  let tweens = [];
  function apply(ch, { instant = false } = {}) {
    tweens.forEach((t) => t.kill());
    tweens = [];
    const c = LINEUP[ch];
    const l = lightingFor(ch);
    const dur = instant ? 0 : 1;
    const to = (target, vars) => tweens.push(gsap.to(target, { duration: dur, ease: 'power2.inOut', ...vars }));
    const toColor = (color, value) => {
      const t = new THREE.Color(value);
      to(color, { r: t.r, g: t.g, b: t.b });
    };

    showRoom(c.room, instant);

    // Studio colour (only seen when there's no room image).
    const bg = new THREE.Color(c.backdrop);
    const cur = studio.material.color.clone();
    to(cur, { r: bg.r, g: bg.g, b: bg.b, duration: instant ? 0 : 1.1, onUpdate: () => studio.setBackdrop(cur) });
    if (instant) studio.setBackdrop(bg);

    const ambient = new THREE.Color(l.ambient.color);
    toColor(lights.hemi.color, ambient);
    toColor(lights.hemi.groundColor, ambient.clone().multiplyScalar(0.45));
    to(lights.hemi, { intensity: base.hemi * l.ambient.intensity });
    toColor(lights.key.color, l.key.color);
    toColor(lights.softbox.color, l.key.color);
    to(lights.key, { intensity: base.key * l.key.intensity });
    to(lights.softbox, { intensity: base.softbox * l.key.intensity });
    toColor(lights.fill.color, l.fill.color);
    to(lights.fill, { intensity: base.fill * l.fill.intensity });
    lights.rims.forEach((r, i) => {
      toColor(r.color, l.rim.color);
      to(r, { intensity: base.rims[i] * l.rim.intensity });
    });

    const shadows = { k: shadowStrength() };
    to(shadows, { k: l.shadows, onUpdate: () => setShadowStrength(shadows.k) });
    if (instant) setShadowStrength(l.shadows);

    // The TV and console colourway.
    finishes.apply(finishFor(ch), { toColor, to, instant });

    // Reflections and accessories swap under cover of the static burst.
    scene.environment = envFor(ch);
    accessories.apply(ch);
  }

  return { apply, floorLineNdc, setAspect };
}
