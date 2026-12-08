import * as THREE from 'three';
import { LINEUP, asset } from './config.js';

/**
 * What the TV is showing. A channel with a `commercial` plays it as a looping
 * video texture; any other channel shows a colour card with its number.
 * show() is called by the tuner at the height of the static, so the picture
 * always changes under cover of the noise.
 *
 * Sound: videos start muted (browsers only allow sound after the viewer has
 * interacted), and unlock() turns sound on from the first click or key press.
 */
export function createBroadcast({ aspect = 4 / 3 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  let crt = null;
  let current = null; // channel on screen
  let unlocked = false;
  let volume = 0.8;
  let powered = true; // the set is on when someone arrives

  // ---------- commercials ----------
  const films = new Map(); // channel -> { video, texture, aspect, failed }
  Object.entries(LINEUP).forEach(([ch, spec]) => {
    if (!spec.commercial) return;
    const video = document.createElement('video');
    video.src = asset(spec.commercial.src);
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto'; // ready before the viewer tunes in
    video.crossOrigin = 'anonymous';
    video.volume = volume;
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    const film = { video, texture: tex, aspect: spec.commercial.aspect ?? 4 / 3, failed: false };
    video.addEventListener('error', () => {
      film.failed = true;
      if (current === Number(ch)) show(current); // fall back to the card
    });
    films.set(Number(ch), film);
  });

  /** uv scale + offset that cover-fits a picture of aspect `a` to the tube (cropping, never stretching). */
  function coverFit(a) {
    return a < aspect
      ? new THREE.Vector4(1, a / aspect, 0, (1 - a / aspect) / 2) // narrower: crop top and bottom
      : new THREE.Vector4(aspect / a, 1, (1 - aspect / a) / 2, 0); // wider: crop the sides
  }

  // ---------- channel cards ----------
  function inkFor(hex) {
    const c = new THREE.Color(hex);
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // linear luminance
    return lum > 0.32 ? '#2a1d17' : '#fff6e8';
  }

  function drawCard(channel) {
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

  function play(film) {
    film.video.muted = !unlocked;
    film.video.volume = volume;
    film.video.play()?.catch(() => {
      // Sound not allowed yet: keep the picture going silently.
      film.video.muted = true;
      film.video.play()?.catch(() => {});
    });
  }

  // ---------- public ----------
  function show(channel) {
    current = channel;
    films.forEach((film, ch) => (ch !== channel || !powered) && film.video.pause()); // only the channel on air plays
    const film = films.get(channel);
    if (film && !film.failed) {
      film.video.currentTime = 0; // each tune-in starts the spot from the top
      if (powered) play(film);
      crt?.uniforms.uPicture && (crt.uniforms.uPicture.value = film.texture);
      crt?.uniforms.uFit.value.copy(coverFit(film.aspect));
      crt && (crt.uniforms.uDecode.value = 1);
    } else {
      drawCard(channel);
      crt?.uniforms.uPicture && (crt.uniforms.uPicture.value = texture);
      crt?.uniforms.uFit.value.set(1, 1, 0, 0);
      crt && (crt.uniforms.uDecode.value = 0);
    }
  }

  /** Point the CRT material at this broadcast. */
  function bind(material) {
    crt = material;
    if (current !== null) show(current);
  }

  /** First user gesture: allow sound from now on. */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    const film = films.get(current);
    if (film && !film.failed && powered) play(film);
  }

  /** Power off pauses the picture and its sound; power on restarts the channel's spot from the top. */
  function setPower(on) {
    powered = on;
    if (current !== null) show(current);
  }

  /** 0..1, for a volume control. */
  function setVolume(v) {
    volume = THREE.MathUtils.clamp(v, 0, 1);
    films.forEach((film) => (film.video.volume = volume));
  }

  return {
    texture,
    show,
    bind,
    unlock,
    setVolume,
    setPower,
    get powered() {
      return powered;
    },
    get film() {
      return films.get(current)?.video ?? null;
    },
  };
}
