import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../config.js';
import { pageEdgesTexture } from '../textures.js';
import { contactShadow, seededRandom } from './shared.js';

/** Subtle serif title for a spine, on a transparent canvas. */
function titleTexture(text, ink) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "italic 500 76px Georgia, 'Times New Roman', serif";
  g.fillStyle = ink;
  g.globalAlpha = 0.88;
  g.fillText(text, 512, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const pageTex = pageEdgesTexture();
pageTex.repeat.set(1, 6);

/**
 * A stack of hardbacks lying flat, spines to camera, with serif titles.
 * spec: { books: [{ cover, title, ink? }] }
 */
export function createBooks(spec) {
  const group = new THREE.Group();
  const pages = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.92 });
  const foil = new THREE.MeshStandardMaterial({ color: PALETTE.brass, metalness: 0.9, roughness: 0.3 });
  const rand = seededRandom(11);
  const sizes = [
    [1.05, 0.16, 0.74],
    [0.96, 0.13, 0.68],
    [0.88, 0.15, 0.62],
    [0.82, 0.11, 0.58],
  ];
  const items = [];
  let y = 0;
  spec.books.forEach((b, i) => {
    const [w, h, d] = sizes[i % sizes.length];
    const cover = new THREE.MeshStandardMaterial({ color: b.cover, roughness: 0.66 });
    const book = new THREE.Group();
    const board = 0.016;
    const overhang = 0.018;
    const top = new THREE.Mesh(new RoundedBoxGeometry(w, board, d, 2, 0.006), cover);
    top.position.y = h / 2 - board / 2;
    const bottom = top.clone();
    bottom.position.y = -h / 2 + board / 2;
    const spine = new THREE.Mesh(new RoundedBoxGeometry(w, h + 0.004, 0.045, 3, 0.02), cover);
    spine.position.z = d / 2 - 0.02;
    const block = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * overhang, h - 2 * board, d - 0.03 - overhang), pages);
    block.position.z = -overhang / 2;
    book.add(top, bottom, spine, block);
    [-1, 1].forEach((sx) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.7, 0.004), foil);
      band.position.set(sx * (w / 2 - 0.08), 0, d / 2 + 0.004);
      book.add(band);
    });
    const titleMat = new THREE.MeshBasicMaterial({
      map: titleTexture(b.title ?? '', b.ink ?? '#f1e4c4'),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const title = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, w * 0.72 * (128 / 1024)), titleMat);
    title.position.set(0, 0, d / 2 + 0.005);
    book.add(title);

    book.position.set(rand() * 0.1, y + h / 2, rand() * 0.07);
    book.rotation.y = rand() * 0.14;
    group.add(book);
    items.push({ cover, titleMat, title: b.title, ink: b.ink });
    y += h;
  });
  group.add(contactShadow(1.5, 0.75));

  return {
    group,
    // Recolour covers smoothly; titles are redrawn only if their text/ink changes.
    update(next, { toColor }) {
      next.books.forEach((b, i) => {
        const it = items[i];
        if (!it) return;
        toColor(it.cover.color, b.cover);
        if (b.title !== it.title || b.ink !== it.ink) {
          it.titleMat.map.dispose();
          it.titleMat.map = titleTexture(b.title ?? '', b.ink ?? '#f1e4c4');
          it.title = b.title;
          it.ink = b.ink;
        }
      });
    },
    sameShape: (next) => next.books.length === spec.books.length,
  };
}
