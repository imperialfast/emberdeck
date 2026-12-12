// fx.js — emberdeck's feedback layer, written from scratch for the v3 pass.
// Purely cosmetic: a pooled particle system, floating damage numbers, an
// enemy intent forecast strip and a targeting overlay. It only READS the run
// state (plus the _fx/_fy pixel anchors render.js leaves on each enemy) and
// keeps its own bookkeeping in st._fxBk, so the game logic never changes.
//
//   main.js   -> stepFx(st, dt)   every frame: advance pools, diff-detect hits
//   render.js -> drawForecastBar(ctx, st, t), drawTargeting(ctx, st, t), drawFx(ctx)

import { FIELD, PALETTE as P, FONT, MONO } from "./config.js";

// ---------- 1 · particle pool: 300 slots, recycled, gravity + fade ----------
const POOL_CAP = 300;
const GRAVITY = 500; // px/s^2
const pool = [];
for (let i = 0; i < POOL_CAP; i++) pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 2, color: P.ember, grav: 1 });
let cursor = 0;

function emit(x, y, o) {
  const p = pool[cursor];
  cursor = (cursor + 1) % POOL_CAP;
  const ang = Math.random() * Math.PI * 2;
  const spd = (o.speed || 160) * (0.3 + Math.random() * 0.9);
  p.active = true;
  p.x = x + (Math.random() - 0.5) * (o.spread || 16);
  p.y = y + (Math.random() - 0.5) * (o.spread || 16);
  p.vx = Math.cos(ang) * spd;
  p.vy = Math.sin(ang) * spd * 0.75 - (o.up || 70);
  p.age = 0;
  p.life = (o.life || 480) * (0.55 + Math.random() * 0.9);
  p.size = (o.size || 3) * (0.5 + Math.random() * 0.9);
  p.color = o.color || P.ember;
  p.grav = o.grav === undefined ? 1 : o.grav;
}

export function burst(x, y, color, count, o) {
  const opts = o || {};
  for (let i = 0; i < count; i++) emit(x, y, Object.assign({ color: color }, opts));
}

function stepParticles(dt) {
  const s = Math.min(dt, 60) / 1000;
  const drag = Math.pow(0.9, s * 60);
  for (const p of pool) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.life) { p.active = false; continue; }
    p.vy += GRAVITY * p.grav * s;
    p.vx *= drag;
    p.x += p.vx * s;
    p.y += p.vy * s;
  }
}

function drawParticles(ctx) {
  ctx.save();
  for (const p of pool) {
    if (!p.active) continue;
    const k = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, k);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.size * (0.45 + 0.55 * k)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- 2 · damage preview numbers: rise + fade, crit big, heal green ----------
const HEAL_GREEN = "#7ddb6a";
const numbers = [];

export function spawnNumber(x, y, text, o) {
  const n = o || {};
  numbers.push({ text: text, x: x + (Math.random() - 0.5) * 18, y: y, age: 0, life: n.life || 950, size: n.crit ? 42 : n.size || 28, color: n.color || P.gold, crit: !!n.crit });
  if (numbers.length > 24) numbers.splice(0, numbers.length - 24);
}

function stepNumbers(dt) {
  for (let i = numbers.length - 1; i >= 0; i--) { numbers[i].age += dt; if (numbers[i].age >= numbers[i].life) numbers.splice(i, 1); }
}

function drawNumbers(ctx) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const n of numbers) {
    const k = n.age / n.life;
    const rise = n.crit ? 54 : 34;
    const y = n.y - 10 - rise * (0.25 + 0.75 * k);
    ctx.globalAlpha = Math.max(0, k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35);
    if (n.crit) { ctx.shadowColor = P.ember; ctx.shadowBlur = 14; }
    ctx.font = "800 " + n.size + "px " + MONO;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(18, 12, 10, 0.85)";
    ctx.strokeText(n.text, n.x, y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, y);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// ---------- 3 · diff detector: watch hp/block changes, fire the fx ----------
const PLAYER_PT = { x: 190, y: 505 };

function ensureBook(st) {
  if (!st._fxBk) st._fxBk = { plHp: st.player.hp, foes: new Map() };
  if (st.combat) for (const e of st.combat.enemies) if (!st._fxBk.foes.has(e)) st._fxBk.foes.set(e, { hp: e.hp, block: e.block });
  return st._fxBk;
}

function diffTick(st) {
  const bk = ensureBook(st);
  const pl = st.player;
  if (pl.hp > bk.plHp) {
    burst(PLAYER_PT.x, PLAYER_PT.y, HEAL_GREEN, 10, { speed: 110, grav: -0.3, life: 420, size: 2.5 });
    spawnNumber(PLAYER_PT.x, PLAYER_PT.y - 24, "+" + Math.min(pl.hp - bk.plHp, 40), { color: HEAL_GREEN, life: 1100 });
  } else if (pl.hp < bk.plHp) {
    burst(PLAYER_PT.x, PLAYER_PT.y, P.hp, 12, { speed: 150, life: 460 });
  }
  bk.plHp = pl.hp;
  if (!st.combat) return;
  for (const e of st.combat.enemies) {
    const prev = bk.foes.get(e);
    if (!prev) continue;
    if (typeof e._fx !== "number") { prev.hp = e.hp; prev.block = e.block; continue; } // anchor not set yet
    if (e.hp <= 0 && prev.hp > 0) {
      burst(e._fx, e._fy, e.color, 26, { speed: 240, life: 700, size: 4 });
      burst(e._fx, e._fy, P.ember, 14, { speed: 170, life: 600 });
    } else if (e.hp < prev.hp) {
      const dmg = prev.hp - e.hp;
      burst(e._fx, e._fy, P.ember, 10 + Math.min(dmg, 22), { speed: 190, life: 520, size: 3.2 });
      if (dmg >= 12) spawnNumber(e._fx, e._fy - 46, String(dmg), { crit: true }); // small hits keep the base floater
    }
    if (e.block > prev.block) burst(e._fx, e._fy, P.block, 8, { speed: 90, grav: -0.4, life: 380, size: 2.4 });
    prev.hp = e.hp;
    prev.block = e.block;
  }
}

// ---------- 4 · incoming forecast bar: the next pattern steps, at a glance ----------
const AHEAD = 3;

function intentColor(k) { return k === "a" ? P.intentAtk : k === "b" ? P.intentBlock : P.intentBuff; }

export function drawForecastBar(ctx, st, t) {
  if (!st.combat) return;
  ctx.save();
  for (const e of st.combat.enemies) {
    if (e.hp <= 0 || typeof e._fx !== "number") continue;
    const s = e.boss ? 1.5 : e.elite ? 1.25 : 1;
    const cy = e._fy + 66 * s + 34;
    const x0 = e._fx - (AHEAD - 1) * 15;
    ctx.strokeStyle = "rgba(169, 141, 111, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x0 + (AHEAD - 1) * 30, cy); ctx.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(t / 300);
    for (let i = 0; i < AHEAD; i++) {
      const it = e.pattern[(e.intentIdx + i) % e.pattern.length];
      const x = x0 + i * 30;
      const now = i === 0;
      ctx.beginPath(); ctx.arc(x, cy, now ? 13 : 11, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(18, 12, 10, 0.9)"; ctx.fill();
      if (now) { ctx.shadowColor = intentColor(it.k); ctx.shadowBlur = 8 * pulse; }
      ctx.strokeStyle = intentColor(it.k);
      ctx.lineWidth = now ? 2.5 : 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = intentColor(it.k);
      ctx.font = "800 11px " + MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(it.n), x, cy + 1);
    }
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = P.muted;
    ctx.font = "600 10px " + FONT;
    ctx.textAlign = "center";
    ctx.fillText("next turns", e._fx, cy + 24);
  }
  ctx.restore();
}

// ---------- 5 · targeting highlight: dashed rings + hover tooltip ----------
function hitRadius(e) { return e.boss ? 90 : e.elite ? 74 : 66; } // mirrors input.js

export function targetAt(st, x, y) {
  if (!st.combat) return null;
  let best = null, bestD = Infinity;
  for (const e of st.combat.enemies) {
    if (e.hp <= 0 || typeof e._fx !== "number") continue;
    const dx = x - e._fx, dy = y - e._fy, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= hitRadius(e) && d < bestD) { best = e; bestD = d; }
  }
  return best;
}

export function drawTargeting(ctx, st, t) {
  if (!st.combat || st.selectIdx === null || st.selectIdx === undefined) return;
  const mouse = st.mouse || { x: -1e4, y: -1e4 };
  const hovered = targetAt(st, mouse.x, mouse.y);
  const pulse = 0.5 + 0.5 * Math.sin(t / 220);
  ctx.save();
  for (const e of st.combat.enemies) {
    if (e.hp <= 0 || typeof e._fx !== "number") continue;
    const r = hitRadius(e);
    if (e === hovered) {
      ctx.globalAlpha = 0.1 + 0.06 * pulse;
      ctx.fillStyle = P.gold;
      ctx.beginPath(); ctx.arc(e._fx, e._fy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = e === hovered ? 1 : 0.55 + 0.35 * pulse;
    ctx.strokeStyle = e === hovered ? P.ember : P.gold;
    ctx.lineWidth = e === hovered ? 3 : 2;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -t / 40;
    ctx.beginPath(); ctx.arc(e._fx, e._fy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = 1;
  if (hovered) drawTargetTip(ctx, hovered, mouse);
  ctx.restore();
}

function drawTargetTip(ctx, e, mouse) {
  const it = e.pattern[e.intentIdx % e.pattern.length];
  const dmg = it.k === "a" ? Math.max(1, it.n + e.strength) : it.n;
  const l1 = e.name + "  " + e.hp + "/" + e.maxHp + (e.block > 0 ? "  blk " + e.block : "");
  const l2 = it.k === "a" ? "next: strikes for " + dmg : it.k === "b" ? "next: wards +" + it.n : "next: swells +" + it.n;
  ctx.font = "700 13px " + FONT;
  const w1 = ctx.measureText(l1).width;
  ctx.font = "600 12px " + MONO;
  const w2 = ctx.measureText(l2).width;
  const bw = Math.max(w1, w2) + 22, bh = 44;
  let bx = mouse.x + 16, by = mouse.y - bh - 12;
  if (bx + bw > FIELD.width - 8) bx = mouse.x - bw - 16;
  if (by < 8) by = mouse.y + 18;
  ctx.fillStyle = "rgba(18, 12, 10, 0.94)";
  roundRectFx(ctx, bx, by, bw, bh, 7); ctx.fill();
  ctx.strokeStyle = P.gold; ctx.lineWidth = 1.5;
  roundRectFx(ctx, bx, by, bw, bh, 7); ctx.stroke();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = P.text; ctx.font = "700 13px " + FONT;
  ctx.fillText(l1, bx + 11, by + 18);
  ctx.fillStyle = intentColor(it.k); ctx.font = "600 12px " + MONO;
  ctx.fillText(l2, bx + 11, by + 35);
}

function roundRectFx(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------- 6 · frame hooks ----------
export function stepFx(st, dt) {
  diffTick(st);
  stepParticles(dt);
  stepNumbers(dt);
}

export function drawFx(ctx) {
  drawParticles(ctx);
  drawNumbers(ctx);
}
