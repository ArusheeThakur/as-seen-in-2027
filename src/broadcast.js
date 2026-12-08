import * as THREE from 'three';
import { LINEUP } from './config.js';

/**
 * What the TV is showing. For Stage 2 this is a plain colour card with the
 * channel number, drawn to a canvas. Later stages can swap `texture` for a
 * render target without touching the CRT shader.
 */
export function createBroadcast() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  function inkFor(hex) {
    const c = new THREE.Color(hex);
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // linear luminance
    return lum > 0.32 ? '#2a1d17' : '#fff6e8';
  }

  function show(channel) {
    const { card } = LINEUP[channel];
    const ink = inkFor(card);
    const { width: w, height: h } = canvas;
    g.fillStyle = card;
    g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6);
    glow.addColorStop(0, 'rgba(255,255,255,0.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);

    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = "700 64px 'Futura', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif";
    g.fillText('CHANNEL', w / 2, h / 2 - 150);
    g.font = "700 360px 'Futura', 'Avenir Next', 'Helvetica Neue', Arial, sans-serif";
    g.fillText(String(channel), w / 2, h / 2 + 150);
    texture.needsUpdate = true;
  }

  return { texture, show };
}
