// Boot: wire the canvas, the input and the render loop. In screenshot mode
// (?shot=scene&seed=N) exactly one deterministic frame is painted and the
// page signals completion; otherwise the game runs on requestAnimationFrame.

import { FIELD } from './config.js';
import { newRun } from './state.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(globalThis.location.search);
const shotScene = params.get('shot') || null;
const seedRaw = parseInt(params.get('seed') || '7', 10);
const seed = Math.abs(seedRaw) || 7;

const canvas = document.querySelector('#board');
Object.assign(canvas, { width: FIELD.width, height: FIELD.height });
const ctx = canvas.getContext('2d', { alpha: false }); // the backdrop fills every frame

if (shotScene) {
  const staged = stageShot(shotScene, seed);
  staged.st.floaters = staged.st.floaters.map((f) => Object.assign({}, f, { age: 300 }));
  render(ctx, staged.st, staged.t);
  document.title = 'shot:' + shotScene + ':ok';
  if (typeof window.__shotDone === 'function') window.__shotDone();
} else {
  const world = { state: newRun(seed) };
  makeInput(canvas, world);
  let last = 0;
  function frame(t) {
    const s = world.state;
    const dt = t - last;
    s.floaters.forEach((f) => { f.age += dt; });
    s.floaters = s.floaters.filter((f) => f.age < 700);
    if (s._flash) { s._flash.t -= dt; if (s._flash.t <= 0) s._flash = null; }
    last = t;
    render(ctx, s, t);
    if (s._flash) {
      ctx.fillStyle = 'rgba(224, 72, 62, 0.9)';
      ctx.font = '600 16px ' + 'ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s._flash.msg, FIELD.width / 2, FIELD.height - 96);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { last = t; frame(t); });
}
