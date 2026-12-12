// Boot: wire canvas, input, and the render loop. Screenshot mode renders
// exactly one deterministic frame and stops.

import { FIELD } from './config.js';
import { newRun } from './state.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Math.abs(parseInt(params.get('seed') || '7', 10)) || 7;

const canvas = document.getElementById('board');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

if (shot) {
  const staged = stageShot(shot, seed);
  staged.st.floaters = staged.st.floaters.map((f) => ({ ...f, age: 300 }));
  render(ctx, staged.st, staged.t);
  document.title = 'shot:' + shot + ':ok';
  if (typeof window.__shotDone === 'function') window.__shotDone();
}
else {
  const ref = { state: newRun(seed) };
  makeInput(canvas, ref);
  let last = 0;
  function frame(t) {
    const s = ref.state;
    s.floaters.forEach((f) => { f.age += t - last; });
    s.floaters = s.floaters.filter((f) => f.age < 700);
    if (s._flash) { s._flash.t -= t - last; if (s._flash.t <= 0) s._flash = null; }
    last = t;
    render(ctx, s, t);
    // flash message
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
