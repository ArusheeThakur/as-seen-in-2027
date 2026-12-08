import * as THREE from 'three';

// Small procedural canvas textures so the piece ships without image assets.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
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

/** Channel dial face: black ring with cream numerals and ticks. */
export function dialTexture(labels) {
  const [c, g] = canvas(512, 512);
  const cx = 256;
  g.fillStyle = '#141110';
  g.beginPath();
  g.arc(cx, cx, 254, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(230, 220, 200, 0.35)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cx, 246, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#e8dcc2';
  g.font = '700 64px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  labels.forEach((label, i) => {
    const a = (i / labels.length) * Math.PI * 2 - Math.PI / 2;
    g.fillText(label, cx + Math.cos(a) * 184, cx + Math.sin(a) * 184);
    g.save();
    g.translate(cx + Math.cos(a + Math.PI / labels.length) * 232, cx + Math.sin(a + Math.PI / labels.length) * 232);
    g.rotate(a + Math.PI / labels.length);
    g.fillRect(-7, -1.5, 14, 3);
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
