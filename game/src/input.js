// v3 pass: input.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· Keyboard + mouse, routed by the current screen. The canvas can be scaled
// v3· by the browser, so mouse positions are converted into field coordinates.

import { SCREEN, enterFromTitle, startNextRoom, newRun } from "./state.js";  // v3·3
import { takeReward, restHeal, restSmith, doEvent } from "./state.js";  // v3·4
import { endTurn, playCard, canPlay } from "./combat.js";  // v3·5
import { handLayout } from "./render.js";  // v3·6
import { FIELD } from "./config.js";  // v3·7

const KEYMAP =  { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4,  // v3·9
                 Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8 };  // v3·10

export function makeInput(canvas, stateRef) {  // v3·12
  const cur =  () => stateRef.state;  // v3·13

  function reseed() { stateRef.state =  newRun((Math.random() * 1e9) | 0); }  // v3·15

  function selectCard(i) {  // v3·17
    const s =  cur();  // v3·18
    if (s.screen !== SCREEN.combat || i < 0 || i >= s.player.hand.length) return;  // v3·19
    if (!canPlay(s, i)) { s._flash =  { msg: "not enough energy", t: 1200 }; return; }  // v3·20
    if (s.selectIdx === i) {  // v3·21
      s.selectIdx =  null;  // v3·22
      return;  // v3·23
    }  // v3·24
    s.selectIdx =  i;  // v3·25
    const alive =  s.combat.enemies.filter((e) => e.hp > 0);  // v3·26
    if (alive.length === 1) { playCard(s, i, s.combat.enemies.indexOf(alive[0])); s.selectIdx =  null; }  // v3·27
  }  // v3·28

  function onKey(ev) {  // v3·30
    const s =  cur();  // v3·31
    const k =  KEYMAP[ev.code];  // v3·32
    if (k !== undefined) { selectCard(k); ev.preventDefault(); return; }  // v3·33
    if (ev.code === "KeyR") { reseed(); return; }  // v3·34
    if (ev.code !== "Space" && ev.code !== "Enter") return;  // v3·35
    if (s.screen === SCREEN.combat) { endTurn(s); s.selectIdx =  null; }  // v3·36
    else if (s.screen === SCREEN.map) startNextRoom(s);  // v3·37
    else if (s.screen === SCREEN.title) enterFromTitle(s);  // v3·38
    else if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();  // v3·39
    ev.preventDefault();  // v3·40
  }  // v3·41

  function inRect(pt, r) { return !!(r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h); }  // v3·43

  function toLocal(ev) {  // v3·45
    const box =  canvas.getBoundingClientRect();  // v3·46
    return { x: (ev.clientX - box.left) * (FIELD.width / box.width), y: (ev.clientY - box.top) * (FIELD.height / box.height) };  // v3·47
  }  // v3·48

  function onMove(ev) {  // v3·50
    const s =  cur();  // v3·51
    s.mouse =  toLocal(ev);  // v3·52
    const pt =  s.mouse;  // v3·53
    s.hoverIdx =  null;  // v3·54
    s.hoverBtn =  null;  // v3·55
    if (s.screen === SCREEN.combat) {  // v3·56
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) s.hoverIdx =  i; });  // v3·57
      if (inRect(pt, s._endBtn)) s.hoverBtn =  "end";  // v3·58
    } else if (s.screen === SCREEN.reward) {  // v3·59
      (s._rewardBtns || []).forEach((r) => { if (inRect(pt, r)) s.hoverBtn =  r.id; });  // v3·60
      if (inRect(pt, s._rewardSkip)) s.hoverBtn =  "skip";  // v3·61
    } else if (s.screen === SCREEN.rest) {  // v3·62
      if (s._restBtns && inRect(pt, s._restBtns[0])) s.hoverBtn =  "heal";  // v3·63
      if (s._restBtns && inRect(pt, s._restBtns[1])) s.hoverBtn =  "smith";  // v3·64
    } else if (s.screen === SCREEN.event) {  // v3·65
      if (s._eventBtns && inRect(pt, s._eventBtns[0])) s.hoverBtn =  "a";  // v3·66
      if (s._eventBtns && inRect(pt, s._eventBtns[1])) s.hoverBtn =  "b";  // v3·67
    }  // v3·68
  }  // v3·69

  function onClick(ev) {  // v3·71
    const s =  cur();  // v3·72
    const pt =  toLocal(ev);  // v3·73
    if (s.screen === SCREEN.title) return enterFromTitle(s);  // v3·74
    if (s.screen === SCREEN.map) return startNextRoom(s);  // v3·75
    if (s.screen === SCREEN.combat) {  // v3·76
      if (s.selectIdx !== null) {  // v3·77
        const idx =  s.selectIdx;  // v3·78
        s.combat.enemies.forEach((e, i) => {  // v3·79
          if (e.hp <= 0) return;  // v3·80
          const hitR =  e.boss ? 90 : (e.elite ? 74 : 66);  // v3·81
          const dx =  pt.x - e._fx;  // v3·82
          const dy =  pt.y - e._fy;  // v3·83
          if (dx * dx + dy * dy <= hitR * hitR) { playCard(s, idx, i); s.selectIdx =  null; }  // v3·84
        });  // v3·85
        return;  // v3·86
      }  // v3·87
      if (inRect(pt, s._endBtn)) { endTurn(s); return; }  // v3·88
      handLayout(s).forEach((r, i) => { if (inRect(pt, { x: r.x, y: r.y, w: r.w, h: r.h })) selectCard(i); });  // v3·89
      return;  // v3·90
    }  // v3·91
    if (s.screen === SCREEN.reward) {  // v3·92
      if (s.hoverBtn === "skip") takeReward(s, "skip");  // v3·93
      else if (typeof s.hoverBtn === "string") takeReward(s, s.rewardChoices.indexOf(s.hoverBtn));  // v3·94
      return;  // v3·95
    }  // v3·96
    if (s.screen === SCREEN.rest) {  // v3·97
      if (s.hoverBtn === "heal") restHeal(s);  // v3·98
      if (s.hoverBtn === "smith") restSmith(s);  // v3·99
      return;  // v3·100
    }  // v3·101
    if (s.screen === SCREEN.event) {  // v3·102
      if (s.hoverBtn === "a" || s.hoverBtn === "b") doEvent(s, s.hoverBtn);  // v3·103
      return;  // v3·104
    }  // v3·105
    if (s.screen === SCREEN.victory || s.screen === SCREEN.defeat) reseed();  // v3·106
  }  // v3·107

  window.addEventListener("keydown", onKey);  // v3·109
  canvas.addEventListener("mousemove", onMove);  // v3·110
  canvas.addEventListener("click", onClick);  // v3·111
}  // v3·112
