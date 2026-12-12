// Input: keyboard + mouse, routed by the current screen.

import { SCREEN, enterFromTitle, startNextRoom, takeReward, restHeal, restSmith, doEvent, newRun } from './state.js';
import { endTurn, playCard, canPlay } from './combat.js';
import { handLayout } from './render.js';
import { FIELD } from './config.js';

const KEYMAP = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8 };

export function makeInput(canvas, stateRef) {
  function st() { return stateRef.state; }

  function reseed() { stateRef.state = newRun((Math.random() * 1e9) | 0); }

  function selectCard(i) {
    const s = st();
    if (s.screen !== SCREEN.combat || i < 0 || i >= s.player.hand.length) return;
    if (!canPlay(s, i)) { s._flash = { msg: "not enough energy", t: 1200 }; return; }
    if (s.selectIdx === i) { s.selectIdx = null; return; }
    s.selectIdx = i;
    const alive = s.combat.enemies.filter((e) => e.hp > 0);
    if (alive.length === 1) { playCard(s, i, s.combat.enemies.indexOf(alive[0])); s.selectIdx = null; }
  }

  function onKey(ev) {
    const s = st();
    if (KEYMAP[ev.code] !== undefined) { selectCard(KEYMAP[ev.code]); ev.preventDefault(); return; }
    if (ev.code === "KeyR") { reseed(); return; }
    const advance = ev.code === "Space" || ev.code === "Enter";
    if (advance) {
      if (s.screen === SCREEN.combat) { endTurn(s); s.selectIdx = null; }
      else if (s.screen === SCREEN.map) startNextRoom(s);
      else if (s.screen === SCREEN.title) enterFromTitle(s);
      else if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();
      ev.preventDefault();
      return;
    }
  }

  function inRect(pt, r) { return r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h; }

  function onMove(ev) {
    const s = st();
    const pt = toLocal(ev);
    s.mouse = pt;
    s.hoverIdx = null;
    s.hoverBtn = null;
    if (s.screen === SCREEN.combat) {
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) s.hoverIdx = i; });
      if (inRect(pt, s._endBtn)) s.hoverBtn = "end";
    } else if (s.screen === SCREEN.reward) {
      (s._rewardBtns || []).forEach((r) => { if (inRect(pt, r)) s.hoverBtn = r.id; });
      if (inRect(pt, s._rewardSkip)) s.hoverBtn = "skip";
    } else if (s.screen === SCREEN.rest) {
      if (inRect(pt, s._restBtns && s._restBtns[0])) s.hoverBtn = "heal";
      if (inRect(pt, s._restBtns && s._restBtns[1])) s.hoverBtn = "smith";
    } else if (s.screen === SCREEN.event) {
      if (inRect(pt, s._eventBtns && s._eventBtns[0])) s.hoverBtn = "a";
      if (inRect(pt, s._eventBtns && s._eventBtns[1])) s.hoverBtn = "b";
    }
  }

  function onClick(ev) {
    const s = st();
    const pt = toLocal(ev);
    if (s.screen === SCREEN.title) { enterFromTitle(s); return; }
    if (s.screen === SCREEN.map) { startNextRoom(s); return; }
    if (s.screen === SCREEN.combat) {
      if (s.selectIdx !== null) {
        const idx = s.selectIdx;
        s.combat.enemies.forEach((e, i) => {
          if (e.hp <= 0) return;
          const r = e.boss ? 90 : e.elite ? 74 : 66;
          const dx = pt.x - e._fx, dy = pt.y - e._fy;
          if (dx * dx + dy * dy <= r * r) { playCard(s, idx, i); s.selectIdx = null; }
        });
        return;
      }
      if (inRect(pt, s._endBtn)) { endTurn(s); return; }
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) selectCard(i); });
      return;
    }
    if (s.screen === SCREEN.reward) {
      if (s.hoverBtn === "skip") takeReward(s, "skip");
      else if (typeof s.hoverBtn === "string") takeReward(s, s.rewardChoices.indexOf(s.hoverBtn));
      return;
    }
    if (s.screen === SCREEN.rest) {
      if (s.hoverBtn === "heal") restHeal(s);
      if (s.hoverBtn === "smith") restSmith(s);
      return;
    }
    if (s.screen === SCREEN.event) {
      if (s.hoverBtn === "a" || s.hoverBtn === "b") doEvent(s, s.hoverBtn);
      return;
    }
    if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();
  }

  function toLocal(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (FIELD.width / r.width), y: (ev.clientY - r.top) * (FIELD.height / r.height) };
  }

  window.addEventListener("keydown", onKey);
  canvas.addEventListener("mousemove", onMove);
  canvas.addEventListener("click", onClick);
}