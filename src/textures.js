import * as THREE from 'three';

// Small procedural canvas textures so the piece ships without image assets.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Average colour of a canvas (linear), so finishes can retint a texture to a target tone. */
function meanColor(c) {
  const small = document.createElement('canvas');
  small.width = small.height = 16;
  const g = small.getContext('2d');
  g.drawImage(c, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data;
  let r = 0;
  let gg = 0;
  let b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    gg += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
}

function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Walnut veneer: vertical grain with soft figure. */
export function woodTexture() {
  const [c, g] = canvas(512, 1024);
  const rand = seeded(7);
  g.fillStyle = '#5e331d';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 260; i++) {
    const x = rand() * c.width;
    const wobble = 6 + rand() * 18;
    const light = rand() > 0.5;
    g.strokeStyle = light
      ? `rgba(160, 98, 58, ${0.08 + rand() * 0.18})`
      : `rgba(30, 14, 6, ${0.1 + rand() * 0.25})`;
    g.lineWidth = 0.6 + rand() * 2.4;
    g.beginPath();
    for (let y = 0; y <= c.height; y += 16) {
      const dx = Math.sin(y * 0.006 + i) * wobble + Math.sin(y * 0.021 + i * 3) * 2;
      y === 0 ? g.moveTo(x + dx, y) : g.lineTo(x + dx, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.mean = meanColor(c);
  return tex;
}

/** Speaker grille: vertical slots cut into the wood panel (colour + bump). */
export function grilleTextures() {
  const [c, g] = canvas(256, 256);
  const [b, bg] = canvas(256, 256);
  const slots = 15;
  const pitch = c.width / slots;
  bg.fillStyle = '#fff';
  bg.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(0,0,0,0)';
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < slots; i++) {
    const x = i * pitch + pitch * 0.3;
    const w = pitch * 0.42;
    g.fillStyle = 'rgba(12, 6, 3, 0.92)';
    g.beginPath();
    g.roundRect(x, 6, w, 244, w / 2);
    g.fill();
    bg.fillStyle = '#000';
    bg.beginPath();
    bg.roundRect(x, 6, w, 244, w / 2);
    bg.fill();
  }
  const color = new THREE.CanvasTexture(c);
  color.colorSpace = THREE.SRGBColorSpace;
  return { alpha: color, bump: new THREE.CanvasTexture(b) };
}

/** Channel dial face: dark ring with light numerals and ticks (colours set by the TV finish). */
export function dialTexture(labels, { face = '#141110', ink = '#e8dcc2' } = {}) {
  const [c, g] = canvas(512, 512);
  const cx = 256;
  const inkColor = new THREE.Color(ink);
  const [ir, ig, ib] = [inkColor.r, inkColor.g, inkColor.b].map((v) => Math.round(v * 255));
  g.fillStyle = face;
  g.beginPath();
  g.arc(cx, cx, 254, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = `rgba(${ir}, ${ig}, ${ib}, 0.35)`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cx, 246, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = ink;
  // Lining (not old-style) numerals so every digit shares one height and baseline.
  g.font = "700 54px 'Futura', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  labels.forEach((label, i) => {
    // Equal steps, clockwise from 12 o'clock; label i sits exactly on detent i.
    const a = (i / labels.length) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * 192;
    const y = cx + Math.sin(a) * 192;
    // Centre on the glyphs' real ink box, and squeeze two-digit numbers to the same width.
    const m = g.measureText(label);
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const maxW = 54;
    g.save();
    g.translate(x, y + inkH / 2 - m.actualBoundingBoxDescent);
    if (m.width > maxW) g.scale(maxW / m.width, 1);
    g.fillText(label, 0, 0);
    g.restore();
    // Detent tick directly outside each number.
    g.save();
    g.translate(cx + Math.cos(a) * 238, cx + Math.sin(a) * 238);
    g.rotate(a);
    g.fillRect(-6, -2, 12, 4);
    g.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Soft radial blob used as a contact shadow under the set. */
export function contactShadowTexture() {
  const [c, g] = canvas(256, 256);
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.85)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Very fine noise used as a roughness break-up on plastics. */
export function noiseTexture(size = 256) {
  const [c, g] = canvas(size, size);
  const img = g.createImageData(size, size);
  const rand = seeded(3);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + rand() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Brushed metal nameplate with engraved script lettering. With no metal colour
 * it's the original polished brass; otherwise the plate is shaded from that colour.
 */
export function nameplateTexture(text, metal = null) {
  const [c, g] = canvas(1024, 128);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  const stops = metal
    ? (() => {
        const m = new THREE.Color(metal);
        const hex = (col) => `#${col.getHexString()}`;
        return [hex(m.clone().lerp(new THREE.Color('#ffffff'), 0.35)), hex(m), hex(m.clone().multiplyScalar(0.72))];
      })()
    : ['#f6d58c', '#d9a94e', '#a87a2c'];
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.45, stops[1]);
  grad.addColorStop(1, stops[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 128);
  const rand = seeded(11);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(255,255,255,${rand() * 0.06})`;
    g.fillRect(0, rand() * 128, 1024, 1);
  }
  g.strokeStyle = 'rgba(80, 50, 10, 0.55)';
  g.lineWidth = 4;
  g.strokeRect(10, 10, 1004, 108);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "italic 700 74px Georgia, 'Times New Roman', serif";
  g.fillStyle = 'rgba(255, 240, 200, 0.6)'; // engraving highlight
  g.fillText(text, 513, 68);
  g.fillStyle = metal ? `#${new THREE.Color(metal).multiplyScalar(0.28).getHexString()}` : '#3b2608';
  g.fillText(text, 512, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Rich walnut veneer with grain running along U (for long horizontal panels):
 * deep chocolate base, amber figure, dark pore streaks, plus a matching
 * roughness map (open pores are rougher than the oiled surface).
 */
export function walnutTextures() {
  const W = 2048;
  const H = 512;
  const [c, g] = canvas(W, H);
  const [r, rg] = canvas(W, H);
  const rand = seeded(23);

  const base = g.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#4a2616');
  base.addColorStop(0.35, '#5a301b');
  base.addColorStop(0.6, '#43210f');
  base.addColorStop(1, '#552c18');
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(118,118,118)'; // ~0.46 roughness for the oiled surface
  rg.fillRect(0, 0, W, H);

  // Broad amber figure (cathedral-ish bands that wander along the length).
  for (let i = 0; i < 26; i++) {
    const y0 = rand() * H;
    const amp = 10 + rand() * 40;
    const freq = 0.0015 + rand() * 0.003;
    const ph = rand() * 10;
    g.strokeStyle = rand() > 0.45 ? `rgba(150, 86, 44, ${0.12 + rand() * 0.18})` : `rgba(28, 12, 5, ${0.15 + rand() * 0.2})`;
    g.lineWidth = 6 + rand() * 22;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph) * amp * 0.2;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }

  // Fine grain and pores.
  for (let i = 0; i < 900; i++) {
    const y0 = rand() * H;
    const len = 80 + rand() * 600;
    const x0 = rand() * W;
    const drift = (rand() - 0.5) * 6;
    const dark = rand() > 0.35;
    g.strokeStyle = dark ? `rgba(20, 8, 3, ${0.15 + rand() * 0.3})` : `rgba(176, 108, 60, ${0.08 + rand() * 0.14})`;
    g.lineWidth = 0.6 + rand() * 1.6;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(x0 + len / 2, y0 + drift * 2, x0 + len, y0 + drift);
    g.stroke();
    if (dark) {
      rg.strokeStyle = `rgba(190,190,190,${0.4 + rand() * 0.4})`;
      rg.lineWidth = g.lineWidth;
      rg.beginPath();
      rg.moveTo(x0, y0);
      rg.quadraticCurveTo(x0 + len / 2, y0 + drift * 2, x0 + len, y0 + drift);
      rg.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.userData.mean = meanColor(c);
  const roughness = new THREE.CanvasTexture(r);
  roughness.anisotropy = 8;
  return { map, roughness };
}

/** Soft radial light pool (white; tinted by the material colour). Handy for lamp glows on the console. */
export function glowTexture() {
  const [c, g] = canvas(256, 256);
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
