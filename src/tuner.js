import * as THREE from 'three';
import gsap from 'gsap';
import { LINEUP } from './config.js';

const STEP = (Math.PI * 2) / 12; // one channel detent

/** Short mechanical detent click, synthesised with Web Audio (no audio files). */
function createClicker() {
  let ctx = null;
  let noise = null;

  return function click() {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!noise) {
      const len = Math.floor(ctx.sampleRate * 0.04);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.12));
    }
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(ctx.destination);

    // Sharp snap of the detent spring.
    const snap = ctx.createBufferSource();
    snap.buffer = noise;
    snap.playbackRate.value = 0.9 + Math.random() * 0.2;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2600 + Math.random() * 600;
    band.Q.value = 1.4;
    snap.connect(band).connect(out);
    snap.start(t);

    // Low knock of the knob body.
    const knock = ctx.createOscillator();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(190, t);
    knock.frequency.exponentialRampToValueAtTime(80, t + 0.05);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.5, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    knock.connect(kg).connect(out);
    knock.start(t);
    knock.stop(t + 0.08);
  };
}

/**
 * The channel knob: click to go up one channel, or grab and turn it.
 * Every detent clicks, bursts static on the screen and swaps the card; the
 * backdrop then fades to that channel's colour.
 */
export function createTuner({ canvas, camera, controls, tv, crt, broadcast, studio, startChannel = 2 }) {
  const channels = tv.channels;
  const knob = tv.knobs.channel;
  const click = createClicker();

  let step = channels.indexOf(startChannel); // continuous detent count (can exceed 11)
  let channel = startChannel;
  let staticTl = null;
  let snapTween = null;

  const backdrop = new THREE.Color(LINEUP[startChannel].backdrop);
  let backdropTween = null;

  broadcast.show(startChannel);

  const channelAt = (s) => channels[((s % 12) + 12) % 12];

  function tuneTo(next) {
    if (next === channel) return;
    channel = next;
    click();

    // Static burst: snow + RGB split rise fast, the new card is swapped in under
    // cover of the noise, then the picture settles.
    staticTl?.kill();
    staticTl = gsap
      .timeline()
      .to(crt.uniforms.uStatic, { value: 1, duration: 0.06, ease: 'power1.in' })
      .add(() => broadcast.show(next))
      .to(crt.uniforms.uStatic, { value: 0, duration: 0.45, ease: 'power2.out' }, '+=0.12');

    const target = new THREE.Color(LINEUP[next].backdrop);
    backdropTween?.kill();
    backdropTween = gsap.to(backdrop, {
      r: target.r,
      g: target.g,
      b: target.b,
      duration: 1.1,
      ease: 'power2.inOut',
      onUpdate: () => studio.setBackdrop(backdrop),
    });
  }

  function snapTo(s, ease = 'back.out(3)') {
    step = s;
    snapTween?.kill();
    snapTween = gsap.to(knob.rotation, { z: -s * STEP, duration: 0.32, ease });
    tuneTo(channelAt(s));
  }

  // ---------- pointer interaction ----------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const center = new THREE.Vector3();

  function hitsKnob(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(tv.channelDial, true).length > 0;
  }

  function knobScreenCenter() {
    knob.getWorldPosition(center).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((center.x + 1) / 2) * r.width, y: r.top + ((1 - center.y) / 2) * r.height };
  }

  let drag = null;

  // Capture phase so a knob grab never starts an orbit.
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!controls.enabled && !drag) return; // still in the intro
      if (!hitsKnob(e)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      snapTween?.kill();
      const c = knobScreenCenter();
      drag = {
        id: e.pointerId,
        c,
        startX: e.clientX,
        startY: e.clientY,
        lastAngle: Math.atan2(e.clientY - c.y, e.clientX - c.x),
        moved: false,
      };
      controls.enabled = false;
    },
    { capture: true },
  );

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      canvas.style.cursor = controls.enabled && hitsKnob(e) ? 'pointer' : '';
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
    drag.moved = true;
    canvas.style.cursor = 'grabbing';

    // Turn the knob by how far the pointer has swept around its centre.
    const a = Math.atan2(e.clientY - drag.c.y, e.clientX - drag.c.x);
    let d = a - drag.lastAngle;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    drag.lastAngle = a;
    knob.rotation.z -= d; // screen-clockwise sweep = clockwise knob turn

    // Click through each detent as it passes.
    const s = Math.round(-knob.rotation.z / STEP);
    if (s !== step) {
      step = s;
      tuneTo(channelAt(s));
    }
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    canvas.releasePointerCapture(e.pointerId);
    if (drag.moved) snapTo(Math.round(-knob.rotation.z / STEP), 'power3.out');
    else snapTo(step + 1); // a plain click goes up one channel
    drag = null;
    controls.enabled = true;
    canvas.style.cursor = 'pointer';
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // Keyboard: arrow keys turn the dial too.
  window.addEventListener('keydown', (e) => {
    if (!controls.enabled) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') snapTo(step + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') snapTo(step - 1);
  });

  return {
    get channel() {
      return channel;
    },
    next: () => snapTo(step + 1),
    prev: () => snapTo(step - 1),
  };
}
