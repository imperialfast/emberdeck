// v3 pass: main.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· Boot: wire the canvas, the input and the render loop. In screenshot mode
// v3· (?shot=scene&seed=N) exactly one deterministic frame is painted and the
// v3· page signals completion; otherwise the game runs on requestAnimationFrame.

import { FIELD } from "./config.js";  // v3·4
import { newRun } from "./state.js";  // v3·5
import { render } from "./render.js";  // v3·6
import { makeInput } from "./input.js";  // v3·7
import { stageShot } from "./shots.js";  // v3·8
import { stepFx } from "./fx.js";  // v3·8

const params =  new URLSearchParams(globalThis.location.search);  // v3·10
const shotScene =  params.get("shot") || null;  // v3·11
const seedRaw =  parseInt(params.get("seed") || "7", 10);  // v3·12
const seed =  Math.abs(seedRaw) || 7;  // v3·13

const canvas =  document.querySelector("#board");  // v3·15
Object.assign(canvas, { width: FIELD.width, height: FIELD.height });  // v3·16
const ctx =  canvas.getContext("2d", { alpha: false }); // the backdrop fills every frame  // v3·17

if (shotScene) {  // v3·19
  const staged =  stageShot(shotScene, seed);  // v3·20
  staged.st.floaters =  staged.st.floaters.map((f) => Object.assign({}, f, { age: 300 }));  // v3·21
  render(ctx, staged.st, staged.t);  // v3·22
  document.title =  "shot:" + shotScene + ":ok";  // v3·23
  if (typeof window.__shotDone === "function") window.__shotDone();  // v3·24
} else {  // v3·25
  const world =  { state: newRun(seed) };  // v3·26
  makeInput(canvas, world);  // v3·27
  let last =  0;  // v3·28
  function frame(t) {  // v3·29
    const s =  world.state;  // v3·30
    const dt =  t - last;  // v3·31
    s.floaters.forEach((f) => { f.age += dt; });  // v3·32
    s.floaters =  s.floaters.filter((f) => f.age < 700);  // v3·33
    stepFx(s, dt);  // fx layer: pools advance, hit/heal diff fires
    if (s._flash) { s._flash.t -= dt; if (s._flash.t <= 0) s._flash =  null; }  // v3·34
    last =  t;  // v3·35
    render(ctx, s, t);  // v3·36
    if (s._flash) {  // v3·37
      ctx.fillStyle =  "rgba(224, 72, 62, 0.9)";  // v3·38
      ctx.font =  "600 16px " + "ui-monospace, monospace";  // v3·39
      ctx.textAlign =  "center";  // v3·40
      ctx.fillText(s._flash.msg, FIELD.width / 2, FIELD.height - 96);  // v3·41
    }  // v3·42
    requestAnimationFrame(frame);  // v3·43
  }  // v3·44
  requestAnimationFrame((t) => { last =  t; frame(t); });  // v3·45
}  // v3·46
