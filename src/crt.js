import * as THREE from 'three';

/**
 * CRT picture tube: barrel curve, scanlines, grain, vignette, plus a
 * static/RGB-split burst driven by `uStatic` (0 = clean picture, 1 = full snow),
 * and the power-off collapse driven by `uPower` (1 = on; down to 0 the picture
 * squeezes to a bright horizontal line, then a dot, then black).
 */
export function createCRTMaterial(picture, uvScale) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uPicture: { value: picture },
      uUvScale: { value: uvScale },
      uDecode: { value: 0 }, // 1 for video: three uploads video frames as-is, so the sRGB decode happens here
      uFit: { value: new THREE.Vector4(1, 1, 0, 0) }, // picture uv scale (xy) + offset (zw): crops a 4:3 film to the tube
      uTime: { value: 0 },
      uStatic: { value: 0 },
      uPower: { value: 1 },
      uCurve: { value: 0.09 },
      uScanlines: { value: 240 },
      uBrightness: { value: 1.05 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPicture;
      uniform vec2 uUvScale;
      uniform vec4 uFit;
      uniform float uDecode;
      uniform float uTime;
      uniform float uStatic;
      uniform float uPower;
      uniform float uCurve;
      uniform float uScanlines;
      uniform float uBrightness;
      varying vec2 vUv;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Gentle barrel distortion: the picture bows out toward the edges.
      vec2 barrel(vec2 uv) {
        vec2 c = uv * 2.0 - 1.0;
        // Normalised so the corners land exactly on the tube's corners: the picture
        // always fills the opening and never shows black edges.
        c *= (1.0 + uCurve * dot(c, c) * 0.5) / (1.0 + uCurve);
        return c * 0.5 + 0.5;
      }

      vec3 picture(vec2 uv) {
        vec3 c = texture2D(uPicture, uv * uFit.xy + uFit.zw).rgb;
        vec3 lin = mix(pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), c * 0.0773993808, vec3(lessThanEqual(c, vec3(0.04045))));
        return mix(c, lin, uDecode);
      }

      vec3 snow(vec2 uv, float t) {
        vec2 cell = floor(uv * vec2(360.0, 270.0));
        return vec3(
          hash(cell + t * 13.1),
          hash(cell + t * 17.7 + 3.1),
          hash(cell + t * 11.3 + 7.9)
        );
      }

      void main() {
        // Map the oversized glass back to the visible opening, then curve it.
        vec2 uv = (vUv - 0.5) * uUvScale + 0.5;
        uv = barrel(uv);

        // Power: 1 -> 0.45 squeezes the picture vertically into a line, 0.45 -> 0.12
        // pulls the line in to a dot, 0.12 -> 0 lets the dot fade out.
        float squeeze = smoothstep(0.45, 1.0, uPower);
        float shrink = smoothstep(0.12, 0.45, uPower);
        float lit = smoothstep(0.0, 0.12, uPower);
        vec2 tube = uv - 0.5;
        vec2 size = vec2(mix(0.012, 1.0, shrink), mix(0.006, 1.0, squeeze * squeeze));
        uv = 0.5 + tube / size;

        float t = floor(uTime * 30.0); // static refreshes at ~30 fps like a real tube
        float s = uStatic;

        // Interference only exists while switching: at rest (s == 0) every offset
        // below is exactly zero, so type stays crisp.
        float line = floor(uv.y * 120.0);
        uv.x += (hash(vec2(line, t)) - 0.5) * 0.06 * s * s;
        uv.y += (hash(vec2(t, 1.7)) - 0.5) * 0.02 * s;

        // RGB split, only during the burst.
        float split = 0.025 * s;
        vec3 col;
        col.r = picture(uv + vec2(split, 0.0)).r;
        col.g = picture(uv).g;
        col.b = picture(uv - vec2(split, 0.0)).b;

        // Static snow, itself RGB-split so it fringes.
        vec3 n = snow(uv + vec2(split * 2.0, 0.0), t);
        vec3 nn = vec3(n.r, snow(uv, t).g, snow(uv - vec2(split * 2.0, 0.0), t).b);
        float grey = dot(nn, vec3(0.333));
        vec3 staticCol = mix(vec3(grey), nn, 0.35);
        col = mix(col, staticCol, smoothstep(0.0, 1.0, s) * 0.92);

        // Rolling bright bar during the burst.
        float bar = smoothstep(0.0, 0.08, abs(fract(uv.y - uTime * 1.7) - 0.5));
        col *= mix(1.0, 0.75 + 0.25 * bar, s);

        // Scanlines.
        // Fade them out when they get finer than ~2 screen pixels, so they never moiré.
        float lines = uv.y * uScanlines;
        float lineAA = 1.0 - smoothstep(0.25, 0.5, fwidth(lines));
        float scan = 1.0 - 0.14 * lineAA * (0.5 - 0.5 * cos(lines * 6.28318));
        col *= scan;

        // Fine grain: light at rest (20% below the old 0.045), heavier while switching.
        col += (hash(vUv * 900.0 + fract(uTime * 7.0) * 50.0) - 0.5) * mix(0.036, 0.09, s);

        // Soft vignette: just a gentle falloff, so edge detail survives.
        vec2 v = uv * (1.0 - uv);
        float vig = mix(1.0, pow(clamp(v.x * v.y * 16.0, 0.0, 1.0), 0.25), 0.4);
        col *= vig;

        // Anything the curve pushed past the edge of the tube is black.
        vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
        col *= inside.x * inside.y;

        // While collapsing, the beam burns white and glows around the line and dot.
        float white = 1.0 - squeeze;
        col = mix(col, vec3(1.5), white * inside.x * inside.y) * lit;
        vec2 g = tube * vec2(1.4, 1.0) / max(size, vec2(0.02));
        float glow = exp(-dot(g, g) * 0.5) * white * lit;
        col += vec3(0.9, 0.95, 1.0) * glow * 0.35 * (1.0 - shrink * 0.6);

        gl_FragColor = vec4(max(col, 0.0) * uBrightness, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
