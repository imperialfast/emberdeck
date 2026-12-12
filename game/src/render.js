// Rendering: one function per screen, all drawn from the state object.
// No DOM, no assets: every sprite is a shape, so the game ships as static
// files and the screenshots are exactly what the player sees.

import { FIELD, PALETTE as P, FONT, MONO, CARDS } from './config.js';
import { SCREEN } from './state.js';
import { intentOf } from './combat.js';
import { drawFx, drawForecastBar, drawTargeting } from './fx.js';

export function render(ctx, st, t) {
  drawBackdrop(ctx, t);
  if (st.screen === SCREEN.title) { drawTitle(ctx, t); return; }
  if (st.screen === SCREEN.map) { drawMap(ctx, st, t); return; }
  if (st.screen === SCREEN.combat) { drawCombat(ctx, st, t); return; }
  if (st.screen === SCREEN.reward) { drawReward(ctx, st); return; }
  if (st.screen === SCREEN.rest) { drawRest(ctx, st); return; }
  if (st.screen === SCREEN.event) { drawEvent(ctx, st); return; }
  if (st.screen === SCREEN.victory) { drawEnd(ctx, st, true); return; }
  if (st.screen === SCREEN.defeat) { drawEnd(ctx, st, false); return; }
}

function drawBackdrop(ctx, t) {
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // slow drifting embers, deterministic from t
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + t * (0.012 + (i % 5) * 0.004)) % FIELD.width;
    const y = FIELD.height - ((i * 97 + t * (0.02 + (i % 3) * 0.008)) % (FIELD.height + 40));
    const r = 1.2 + (i % 3) * 0.8;
    ctx.globalAlpha = 0.10 + (i % 4) * 0.05;
    ctx.fillStyle = i % 2 ? P.ember : P.emberSoft;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTitle(ctx, t) {
  const cx = FIELD.width / 2;
  const pulse = 0.5 + 0.5 * Math.sin(t / 400);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // a big card standing in the dark, tilted, with the logo on it
  ctx.save();
  ctx.translate(cx, 330);
  ctx.rotate(-0.04);
  drawCardArt(ctx, CARDS.cinder, -80, -110, 160, 220, 1);
  ctx.restore();
  ctx.fillStyle = P.text;
  ctx.font = "800 84px " + FONT;
  ctx.shadowColor = P.ember;
  ctx.shadowBlur = 26 + pulse * 14;
  ctx.fillText("EMBERDECK", cx, 120);
  ctx.shadowBlur = 0;
  ctx.fillStyle = P.muted;
  ctx.font = "20px " + FONT;
  ctx.fillText("a roguelike deckbuilder of fire and ash", cx, 172);
  ctx.font = "15px " + MONO;
  ctx.fillText("keys 1-5 play cards   space ends the turn   click a card, then an enemy", cx, 560);
  ctx.globalAlpha = 0.55 + 0.45 * pulse;
  ctx.fillStyle = P.emberSoft;
  ctx.font = "600 20px " + FONT;
  ctx.fillText("press any key to begin", cx, 610);
  ctx.globalAlpha = 1;
}

// ---------- shared card art ----------
export function drawCardArt(ctx, card, x, y, w, h, scale) {
  const kindColor = card.kind === "a" ? P.cardAtk : card.kind === "s" ? P.cardSkill : P.cardPower;
  ctx.save();
  ctx.fillStyle = P.panel;
  roundRect(ctx, x, y, w, h, 10 * scale);
  ctx.fill();
  ctx.strokeStyle = kindColor;
  ctx.lineWidth = 2 * scale;
  roundRect(ctx, x, y, w, h, 10 * scale);
  ctx.stroke();
  // cost badge
  ctx.beginPath();
  ctx.arc(x + 20 * scale, y + 20 * scale, 14 * scale, 0, Math.PI * 2);
  ctx.fillStyle = P.energy;
  ctx.fill();
  ctx.fillStyle = "#3a2a10";
  ctx.font = "700 " + (16 * scale) + "px " + MONO;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(card.cost), x + 20 * scale, y + 21 * scale);
  // name
  ctx.fillStyle = P.text;
  ctx.font = "700 " + (15 * scale) + "px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText(card.name, x + w / 2, y + 52 * scale);
  // kind band
  ctx.fillStyle = kindColor;
  ctx.fillRect(x + 14 * scale, y + 66 * scale, w - 28 * scale, 3 * scale);
  // description, wrapped to the card width
  ctx.fillStyle = P.muted;
  ctx.font = (11.5 * scale) + "px " + FONT;
  wrapText(ctx, card.desc, x + w / 2, y + 88 * scale, w - 24 * scale, 14 * scale, 3);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, cx, y, maxW, lineH, maxLines) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const probe = cur ? cur + " " + w : w;
    if (ctx.measureText(probe).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = probe;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, maxLines || 4);
  ctx.textAlign = "center";
  shown.forEach((ln, i) => ctx.fillText(ln, cx, y + i * lineH));
}
// ---------- map ----------
function drawMap(ctx, st, t) {
  drawPlayerPanel(ctx, st);
  ctx.fillStyle = P.text;
  ctx.font = "700 26px " + FONT;
  ctx.textAlign = "left";
  ctx.fillText("THE ROAD TO THE KILN", 60, 60);
  ctx.font = "15px " + FONT;
  ctx.fillStyle = P.muted;
  ctx.fillText("room " + (st.roomIdx + 1) + " of " + st.map.length, 60, 88);

  // winding path of 12 nodes, 3 per row
  const cols = 3, perRow = 4;
  const x0 = 480, y0 = 150, dx = 240, dy = 130;
  const pulse = 0.5 + 0.5 * Math.sin(t / 350);
  const pts = st.map.map((room) => {
    const row = Math.floor(room.i / cols);
    const c = room.i % cols;
    const zig = row % 2 === 1 ? cols - 1 - c : c;
    return { x: x0 + zig * dx, y: y0 + row * dy, room };
  });
  // path lines
  ctx.strokeStyle = "rgba(169, 141, 111, 0.35)";
  ctx.lineWidth = 3;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (Math.abs(b.x - a.x) > 10) { ctx.quadraticCurveTo(b.x, a.y, b.x, b.y); } else { ctx.lineTo(b.x, b.y); }
    ctx.stroke();
  }
  pts.forEach((pt) => {
    const room = pt.room;
    const isCur = room.i === st.roomIdx;
    const r = isCur ? 34 + pulse * 4 : 28;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fillStyle = room.done ? "rgba(40, 30, 24, 0.9)" : P.panel;
    ctx.fill();
    ctx.strokeStyle = isCur ? P.ember : room.kind === "elite" || room.kind === "boss" ? P.gold : "rgba(169, 141, 111, 0.6)";
    ctx.lineWidth = isCur ? 4 : 2;
    if (isCur) { ctx.shadowColor = P.ember; ctx.shadowBlur = 18 + pulse * 12; }
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (room.done) {
      ctx.strokeStyle = "rgba(169, 141, 111, 0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pt.x - 10, pt.y); ctx.lineTo(pt.x - 2, pt.y + 9); ctx.lineTo(pt.x + 12, pt.y - 8); ctx.stroke();
    } else {
      drawRoomIcon(ctx, room.kind, pt.x, pt.y, isCur ? 1.15 : 1);
    }
  });
  // enter prompt
  ctx.fillStyle = P.emberSoft;
  ctx.globalAlpha = 0.55 + 0.45 * pulse;
  ctx.font = "600 17px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("enter the next room", pts[st.roomIdx] ? pts[st.roomIdx].x : FIELD.width / 2, (pts[st.roomIdx] ? pts[st.roomIdx].y : 400) + 58);
  ctx.globalAlpha = 1;
}

function drawRoomIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = P.text;
  ctx.fillStyle = P.text;
  ctx.lineWidth = 2.5;
  if (kind === "combat") { // crossed swords
    ctx.beginPath(); ctx.moveTo(-11, 11); ctx.lineTo(11, -11); ctx.moveTo(11, 11); ctx.lineTo(-11, -11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-13, 7); ctx.lineTo(-7, 13); ctx.moveTo(13, 7); ctx.lineTo(7, 13); ctx.stroke();
  } else if (kind === "event") { // flask
    ctx.beginPath(); ctx.moveTo(-4, -13); ctx.lineTo(4, -13); ctx.lineTo(6, -4); ctx.lineTo(12, 10); ctx.lineTo(-12, 10); ctx.lineTo(-6, -4); ctx.closePath(); ctx.stroke();
  } else if (kind === "rest") { // heart
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-14, 0, -10, -12, 0, -5); ctx.bezierCurveTo(10, -12, 14, 0, 0, 10); ctx.fill();
  } else if (kind === "elite") { // crown
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-12, -6); ctx.lineTo(-5, 0); ctx.lineTo(0, -10); ctx.lineTo(5, 0); ctx.lineTo(12, -6); ctx.lineTo(12, 8); ctx.closePath(); ctx.stroke();
  } else if (kind === "boss") { // kiln arch with core
    ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI, 0); ctx.lineTo(12, 12); ctx.lineTo(-12, 12); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 6, 5, 0, Math.PI * 2); ctx.fillStyle = P.ember; ctx.fill();
  }
  ctx.restore();
}

function drawPlayerPanel(ctx, st) {
  const p = st.player;
  ctx.fillStyle = P.panel;
  roundRect(ctx, 40, 120, 320, 190, 12);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 40, 120, 320, 190, 12);
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = P.text;
  ctx.font = "700 20px " + FONT;
  ctx.fillText("THE BINDER", 60, 152);
  // hp bar
  const bw = 280;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(60, 172, bw, 18);
  ctx.fillStyle = P.hp;
  ctx.fillRect(60, 172, bw * Math.max(0, p.hp) / p.maxHp, 18);
  ctx.fillStyle = P.text;
  ctx.font = "700 13px " + MONO;
  ctx.fillText(p.hp + " / " + p.maxHp, 60 + bw / 2 - 30, 181);
  ctx.font = "14px " + FONT;
  ctx.fillStyle = P.muted;
  ctx.fillText("deck " + p.deck.length + " cards", 60, 222);
  if (p.strength > 0) { ctx.fillStyle = P.emberSoft; ctx.fillText("strength +" + p.strength, 60, 246); }
  if (p.thorns > 0) { ctx.fillStyle = P.cardSkill; ctx.fillText("thorns " + p.thorns, 60, 270); }
  if (p.block > 0) {
    ctx.fillStyle = P.block;
    ctx.beginPath(); ctx.arc(320, 152, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0e2436"; ctx.font = "700 14px " + MONO; ctx.textAlign = "center";
    ctx.fillText(String(p.block), 320, 153);
  }
}
// ---------- combat ----------
export function handLayout(st) {
  const n = st.player.hand.length;
  const out = [];
  const cw = 112, gap = 12;
  const total = n * cw + (n - 1) * gap;
  const x0 = (FIELD.width - total) / 2;
  for (let i = 0; i < n; i += 1) {
    const lift = i === st.hoverIdx || i === st.selectIdx ? 26 : 0;
    out.push({ x: x0 + i * (cw + gap), y: 545 - lift, w: cw, h: 150 });
  }
  return out;
}

function drawCombat(ctx, st, t) {
  const p = st.player;
  const c = st.combat;
  // top strip: turn + room
  ctx.textAlign = "left";
  ctx.fillStyle = P.muted;
  ctx.font = "600 16px " + FONT;
  const room = st.map[st.roomIdx];
  const roomName = room.kind === "boss" ? "THE KILN" : room.kind === "elite" ? "ASH GOLEM" : "ROOM " + (st.roomIdx + 1);
  ctx.fillText("TURN " + st.stats.turnsPlayed + "   " + roomName, 40, 44);
  // enemies
  const alive = c.enemies.map((e, i) => ({ e, i })).filter((o) => o.e.hp > 0);
  const ex = alive.length === 1 ? [820] : alive.length === 2 ? [700, 980] : [820];
  alive.forEach((o, k) => {
    o.e._fx = ex[k]; o.e._fy = 250;
    drawEnemy(ctx, o.e, ex[k], 250, t, st.selectIdx !== null);
  });
  // player bar (bottom left)
  ctx.fillStyle = P.panel;
  roundRect(ctx, 40, 470, 300, 110, 10);
  ctx.fill();
  ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, 40, 470, 300, 110, 10); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(60, 488, 240, 16);
  ctx.fillStyle = P.hp; ctx.fillRect(60, 488, 240 * Math.max(0, p.hp) / p.maxHp, 16);
  ctx.fillStyle = P.text; ctx.font = "700 12px " + MONO; ctx.textAlign = "center";
  ctx.fillText(p.hp + " / " + p.maxHp, 180, 497);
  ctx.textAlign = "left"; ctx.font = "15px " + FONT; ctx.fillStyle = P.muted;
  ctx.fillText("THE BINDER", 60, 530);
  if (p.block > 0) { ctx.fillStyle = P.block; ctx.fillText("block " + p.block, 150, 530); }
  if (p.strength > 0) { ctx.fillStyle = P.emberSoft; ctx.fillText("str +" + p.strength, p.block > 0 ? 230 : 150, 530); }
  if (p.thorns > 0) { ctx.fillStyle = P.cardSkill; ctx.fillText("thorns " + p.thorns, 250, 555); }
  // energy orb
  ctx.beginPath(); ctx.arc(300, 545, 26, 0, Math.PI * 2);
  ctx.fillStyle = P.energy; ctx.fill();
  ctx.fillStyle = "#3a2a10"; ctx.font = "800 24px " + MONO; ctx.textAlign = "center";
  ctx.fillText(String(p.energy), 300, 546);
  ctx.font = "11px " + FONT; ctx.fillStyle = P.muted;
  ctx.fillText("energy", 300, 582);
  // end turn button
  const bt = { x: FIELD.width - 200, y: FIELD.height - 74, w: 150, h: 44 };
  st._endBtn = bt;
  const hov = st.hoverBtn === "end";
  ctx.fillStyle = hov ? P.ember : P.panel;
  roundRect(ctx, bt.x, bt.y, bt.w, bt.h, 8); ctx.fill();
  ctx.strokeStyle = P.ember; ctx.lineWidth = 2;
  roundRect(ctx, bt.x, bt.y, bt.w, bt.h, 8); ctx.stroke();
  ctx.fillStyle = hov ? "#1c0f08" : P.text;
  ctx.font = "700 17px " + FONT;
  ctx.fillText("END TURN", bt.x + bt.w / 2, bt.y + bt.h / 2 + 1);
  // hand
  const lay = handLayout(st);
  lay.forEach((r, i) => {
    const id = p.hand[i];
    const card = CARDS[id];
    const playable = p.energy >= card.cost;
    ctx.save();
    if (!playable) ctx.globalAlpha = 0.55;
    drawCardArt(ctx, card, r.x, r.y, r.w, r.h, 1);
    if (i === st.selectIdx) {
      ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
      ctx.shadowColor = P.gold; ctx.shadowBlur = 16;
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (i === st.hoverIdx) {
      ctx.strokeStyle = "rgba(255, 209, 102, 0.5)"; ctx.lineWidth = 2;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11); ctx.stroke();
    }
    ctx.restore();
    // key hint
    ctx.fillStyle = P.muted; ctx.font = "12px " + MONO; ctx.textAlign = "center";
    ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h + 14);
  });
  if (st.selectIdx !== null) {
    ctx.fillStyle = P.gold; ctx.font = "600 15px " + FONT; ctx.textAlign = "center";
    ctx.fillText("click an enemy to strike", FIELD.width / 2, 512);
  }
  // floaters
  st.floaters.forEach((f) => {
    const a = Math.max(0, 1 - f.age / 700);
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = "800 30px " + MONO;
    ctx.textAlign = "center";
    ctx.fillText(f.text, f.x, f.y - f.age / 18);
    ctx.globalAlpha = 1;
  });
  // fx layer: intent forecast, targeting overlay, particles + damage numbers
  drawForecastBar(ctx, st, t);
  drawTargeting(ctx, st, t);
  drawFx(ctx);
}

function drawEnemy(ctx, e, x, y, t, targeting) {
  const s = e.boss ? 1.5 : e.elite ? 1.25 : 1;
  const pulse = 0.5 + 0.5 * Math.sin(t / 300 + x);
  // body
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = e.color;
  if (e.id === "kiln") {
    ctx.beginPath(); ctx.arc(0, 10, 52 * s, Math.PI, 0); ctx.lineTo(52 * s, 52 * s); ctx.lineTo(-52 * s, 52 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 18, 18 * s, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 122, 47, " + (0.55 + 0.4 * pulse) + ")"; ctx.fill();
  } else if (e.id === "golem") {
    roundRect(ctx, -44 * s, -44 * s, 88 * s, 96 * s, 10); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20 * s, -44 * s); ctx.lineTo(-8 * s, 0); ctx.lineTo(-24 * s, 44 * s); ctx.stroke();
  } else if (e.id === "wolf") {
    ctx.beginPath(); ctx.moveTo(-50 * s, 30 * s); ctx.lineTo(0, -44 * s); ctx.lineTo(50 * s, 30 * s); ctx.lineTo(20 * s, 44 * s); ctx.lineTo(-20 * s, 44 * s); ctx.closePath(); ctx.fill();
  } else if (e.id === "spore") {
    ctx.beginPath(); ctx.arc(0, 0, 44 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 30 * s, 0, Math.PI * 2); ctx.stroke();
  } else { // grub / twin: round lump
    ctx.beginPath(); ctx.arc(0, 6 * s, 40 * s, 0, Math.PI * 2); ctx.fill();
  }
  // eyes
  ctx.fillStyle = "#120c0a";
  const er = 5 * s;
  ctx.beginPath(); ctx.arc(-14 * s, -12 * s, er, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14 * s, -12 * s, er, 0, Math.PI * 2); ctx.fill();
  if (targeting) {
    ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
    ctx.shadowColor = P.gold; ctx.shadowBlur = 14 + pulse * 10;
    ctx.beginPath(); ctx.arc(0, 0, 66 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  // name + hp
  ctx.textAlign = "center";
  ctx.fillStyle = P.text; ctx.font = "700 17px " + FONT;
  ctx.fillText(e.name, x, y - 84 * s - 18);
  const bw2 = 150 * s;
  ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x - bw2 / 2, y - 84 * s - 10, bw2, 12);
  ctx.fillStyle = P.hp; ctx.fillRect(x - bw2 / 2, y - 84 * s - 10, bw2 * Math.max(0, e.hp) / e.maxHp, 12);
  ctx.fillStyle = P.text; ctx.font = "700 11px " + MONO;
  ctx.fillText(e.hp + " / " + e.maxHp, x, y - 84 * s + 18);
  // badges
  let bx = x - 40;
  if (e.block > 0) { badge(ctx, bx, y + 66 * s, P.block, String(e.block)); bx += 40; }
  if (e.strength > 0) { badge(ctx, bx, y + 66 * s, P.emberSoft, "+" + e.strength); }
  // intent
  drawIntent(ctx, e, x, y - 84 * s - 44);
}

function badge(ctx, x, y, color, text) {
  ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.fillStyle = "#120c0a"; ctx.font = "700 13px " + MONO; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.textBaseline = "alphabetic";
}

function drawIntent(ctx, e, x, y) {
  const it = intentOf(e);
  const color = it.k === "a" ? P.intentAtk : it.k === "b" ? P.intentBlock : P.intentBuff;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(18, 12, 10, 0.85)"; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5;
  if (it.k === "a") { ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(8, -8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(8, 8); ctx.lineTo(4, 8); ctx.stroke(); }
  else if (it.k === "b") { ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8, -4); ctx.lineTo(8, 3); ctx.lineTo(0, 10); ctx.lineTo(-8, 3); ctx.lineTo(-8, -4); ctx.closePath(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -9); ctx.moveTo(-6, -3); ctx.lineTo(0, -9); ctx.lineTo(6, -3); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = color; ctx.font = "800 17px " + MONO; ctx.textAlign = "left";
  ctx.fillText(String(it.n), x + 26, y + 6);
}
// ---------- between-combat screens ----------
function drawReward(ctx, st) {
  ctx.textAlign = "center";
  ctx.fillStyle = P.gold;
  ctx.font = "800 44px " + FONT;
  ctx.fillText("ROOM CLEARED", FIELD.width / 2, 110);
  ctx.fillStyle = P.muted;
  ctx.font = "18px " + FONT;
  ctx.fillText("choose a card to add to your deck", FIELD.width / 2, 150);
  st._rewardBtns = st.rewardChoices.map((id, i) => {
    const w = 170, h = 240;
    const x = FIELD.width / 2 + (i - 1) * (w + 30) - w / 2;
    const y = 220 + (i === st.hoverBtn ? -18 : 0);
    drawCardArt(ctx, CARDS[id], x, y, w, h, 1);
    return { x: x - 6, y: y - 6, w: w + 12, h: h + 12, id };
  });
  const sk = { x: FIELD.width / 2 - 70, y: 560, w: 140, h: 44 };
  st._rewardSkip = sk;
  ctx.fillStyle = P.panel;
  roundRect(ctx, sk.x, sk.y, sk.w, sk.h, 8); ctx.fill();
  ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, sk.x, sk.y, sk.w, sk.h, 8); ctx.stroke();
  ctx.fillStyle = P.muted; ctx.font = "700 16px " + FONT;
  ctx.fillText("SKIP", FIELD.width / 2, sk.y + 28);
}

function drawRest(ctx, st) {
  ctx.textAlign = "center";
  ctx.fillStyle = P.text;
  ctx.font = "800 44px " + FONT;
  ctx.fillText("EMBER CAMP", FIELD.width / 2, 130);
  ctx.fillStyle = P.muted;
  ctx.font = "18px " + FONT;
  ctx.fillText("the fire is low, but warm", FIELD.width / 2, 168);
  // a drawn campfire
  ctx.save();
  ctx.translate(FIELD.width / 2, 330);
  ctx.strokeStyle = "#4a3627"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-30, 20); ctx.lineTo(30, 20); ctx.moveTo(28, 26); ctx.lineTo(-28, 26); ctx.stroke();
  const fl = [[0, -34, 26, P.ember], [-14, -20, 15, P.energy], [14, -20, 15, P.energy]];
  fl.forEach((f) => { ctx.fillStyle = f[3]; ctx.beginPath(); ctx.moveTo(f[0], f[1] + 22); ctx.quadraticCurveTo(f[0] + f[2], f[1] - 6, f[0], f[1] - 26); ctx.quadraticCurveTo(f[0] - f[2], f[1] - 6, f[0], f[1] + 22); ctx.fill(); });
  ctx.restore();
  const opts = [
    { x: FIELD.width / 2 - 220, label: "REST", sub: "heal 30% of max health", act: "heal" },
    { x: FIELD.width / 2 + 20, label: "SMITH", sub: "remove one random card", act: "smith" },
  ];
  st._restBtns = opts.map((o) => {
    const w = 200, h = 92;
    ctx.fillStyle = P.panel;
    roundRect(ctx, o.x, 460, w, h, 10); ctx.fill();
    ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, o.x, 460, w, h, 10); ctx.stroke();
    ctx.fillStyle = P.text; ctx.font = "800 22px " + FONT;
    ctx.fillText(o.label, o.x + w / 2, 498);
    ctx.fillStyle = P.muted; ctx.font = "14px " + FONT;
    ctx.fillText(o.sub, o.x + w / 2, 526);
    return { x: o.x, y: 460, w, h, act: o.act };
  });
}

function drawEvent(ctx, st) {
  const ev = st.event;
  ctx.textAlign = "center";
  ctx.fillStyle = P.text;
  ctx.font = "800 40px " + FONT;
  ctx.fillText(ev.title, FIELD.width / 2, 140);
  ctx.fillStyle = P.muted;
  ctx.font = "18px " + FONT;
  wrapText(ctx, ev.text, FIELD.width / 2, 200, 760, 28, 4);
  const opts = [
    { x: FIELD.width / 2 - 220, label: ev.a.label },
    { x: FIELD.width / 2 + 20, label: ev.b.label },
  ];
  st._eventBtns = opts.map((o, i) => {
    const w = 200, h = 64;
    ctx.fillStyle = P.panel;
    roundRect(ctx, o.x, 380, w, h, 10); ctx.fill();
    ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, o.x, 380, w, h, 10); ctx.stroke();
    ctx.fillStyle = P.text; ctx.font = "700 18px " + FONT;
    ctx.fillText(o.label, o.x + w / 2, 418);
    return { x: o.x, y: 380, w, h, act: i === 0 ? "a" : "b" };
  });
}

function drawEnd(ctx, st, won) {
  ctx.textAlign = "center";
  ctx.fillStyle = won ? P.gold : P.hp;
  ctx.font = "800 54px " + FONT;
  if (won) { ctx.shadowColor = P.ember; ctx.shadowBlur = 30; }
  ctx.fillText(won ? "THE RUN IS COMPLETE" : "YOU FELL AT ROOM " + (st.roomIdx + 1), FIELD.width / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = P.muted;
  ctx.font = "18px " + FONT;
  ctx.fillText(won ? "the kiln has seen your fire" : "the road keeps its secrets", FIELD.width / 2, 170);
  const s = st.stats;
  const rows = [
    ["rooms cleared", String(st.map.filter((r) => r.done).length)],
    ["combats fought", String(s.combats)],
    ["cards played", String(s.cardsPlayed)],
    ["damage dealt", String(s.damageDealt)],
    ["final deck", String(st.player.deck.length) + " cards"],
  ];
  rows.forEach((r, i) => {
    const y = 250 + i * 56;
    ctx.fillStyle = P.panel;
    roundRect(ctx, FIELD.width / 2 - 260, y - 26, 520, 44, 8); ctx.fill();
    ctx.fillStyle = P.muted; ctx.font = "16px " + FONT; ctx.textAlign = "left";
    ctx.fillText(r[0], FIELD.width / 2 - 230, y + 2);
    ctx.fillStyle = P.text; ctx.font = "700 20px " + MONO; ctx.textAlign = "right";
    ctx.fillText(r[1], FIELD.width / 2 + 230, y + 3);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = P.emberSoft;
  ctx.font = "600 17px " + FONT;
  ctx.fillText("press any key to run it back", FIELD.width / 2, 590);
}
