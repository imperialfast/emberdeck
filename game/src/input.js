// Keyboard + mouse, routed by the current screen. The canvas can be scaled
// by the browser, so mouse positions are converted into field coordinates.

import { SCREEN, enterFromTitle, startNextRoom, newRun } from './state.js';
import { takeReward, restHeal, restSmith, doEvent } from './state.js';
import { endTurn, playCard, canPlay } from './combat.js';
import { handLayout } from './render.js';
import { FIELD } from './config.js';

const KEYMAP = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4,
                 Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8 };

export function makeInput(canvas, stateRef) {
  const cur = () => stateRef.state;

  function reseed() { stateRef.state = newRun((Math.random() * 1e9) | 0); }

  function selectCard(i) {
    const s = cur();
    if (s.screen !== SCREEN.combat || i < 0 || i >= s.player.hand.length) return;
    if (!canPlay(s, i)) { s._flash = { msg: 'not enough energy', t: 1200 }; return; }
    if (s.selectIdx === i) {
      s.selectIdx = null;
      return;
    }
    s.selectIdx = i;
    const alive = s.combat.enemies.filter((e) => e.hp > 0);
    if (alive.length === 1) { playCard(s, i, s.combat.enemies.indexOf(alive[0])); s.selectIdx = null; }
  }

  function onKey(ev) {
    const s = cur();
    const k = KEYMAP[ev.code];
    if (k !== undefined) { selectCard(k); ev.preventDefault(); return; }
    if (ev.code === 'KeyR') { reseed(); return; }
    if (ev.code !== 'Space' && ev.code !== 'Enter') return;
    if (s.screen === SCREEN.combat) { endTurn(s); s.selectIdx = null; }
    else if (s.screen === SCREEN.map) startNextRoom(s);
    else if (s.screen === SCREEN.title) enterFromTitle(s);
    else if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();
    ev.preventDefault();
  }

  function inRect(pt, r) { return !!(r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h); }

  function toLocal(ev) {
    const box = canvas.getBoundingClientRect();
    return { x: (ev.clientX - box.left) * (FIELD.width / box.width), y: (ev.clientY - box.top) * (FIELD.height / box.height) };
  }

  function onMove(ev) {
    const s = cur();
    s.mouse = toLocal(ev);
    const pt = s.mouse;
    s.hoverIdx = null;
    s.hoverBtn = null;
    if (s.screen === SCREEN.combat) {
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) s.hoverIdx = i; });
      if (inRect(pt, s._endBtn)) s.hoverBtn = 'end';
    } else if (s.screen === SCREEN.reward) {
      (s._rewardBtns || []).forEach((r) => { if (inRect(pt, r)) s.hoverBtn = r.id; });
      if (inRect(pt, s._rewardSkip)) s.hoverBtn = 'skip';
    } else if (s.screen === SCREEN.rest) {
      if (s._restBtns && inRect(pt, s._restBtns[0])) s.hoverBtn = 'heal';
      if (s._restBtns && inRect(pt, s._restBtns[1])) s.hoverBtn = 'smith';
    } else if (s.screen === SCREEN.event) {
      if (s._eventBtns && inRect(pt, s._eventBtns[0])) s.hoverBtn = 'a';
      if (s._eventBtns && inRect(pt, s._eventBtns[1])) s.hoverBtn = 'b';
    }
  }

  function onClick(ev) {
    const s = cur();
    const pt = toLocal(ev);
    if (s.screen === SCREEN.title) return enterFromTitle(s);
    if (s.screen === SCREEN.map) return startNextRoom(s);
    if (s.screen === SCREEN.combat) {
      if (s.selectIdx !== null) {
        const idx = s.selectIdx;
        s.combat.enemies.forEach((e, i) => {
          if (e.hp <= 0) return;
          const hitR = e.boss ? 90 : (e.elite ? 74 : 66);
          const dx = pt.x - e._fx;
          const dy = pt.y - e._fy;
          if (dx * dx + dy * dy <= hitR * hitR) { playCard(s, idx, i); s.selectIdx = null; }
        });
        return;
      }
      if (inRect(pt, s._endBtn)) { endTurn(s); return; }
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) selectCard(i); });
      return;
    }
    if (s.screen === SCREEN.reward) {
      if (s.hoverBtn === 'skip') takeReward(s, 'skip');
      else if (typeof s.hoverBtn === 'string') takeReward(s, s.rewardChoices.indexOf(s.hoverBtn));
      return;
    }
    if (s.screen === SCREEN.rest) {
      if (s.hoverBtn === 'heal') restHeal(s);
      if (s.hoverBtn === 'smith') restSmith(s);
      return;
    }
    if (s.screen === SCREEN.event) {
      if (s.hoverBtn === 'a' || s.hoverBtn === 'b') doEvent(s, s.hoverBtn);
      return;
    }
    if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('click', onClick);
}
