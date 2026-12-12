// v3 pass: shots.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· Screenshot staging: each scene is a deterministic function of a seed.
// v3· Loading ?shot=start|map|play|end&seed=N runs a scripted sequence with a
// v3· frozen clock, so the same seed always paints the same frame.

import { SCREEN, newRun, enterFromTitle, startNextRoom, takeReward, restHeal, doEvent } from "./state.js";  // v3·4
import { playCard, endTurn, canPlay } from "./combat.js";  // v3·5
import { CARDS } from "./config.js";  // v3·6

const CLOCK =  1337.7; // frozen time, ms  // v3·8

function threat(st) {  // v3·10
  const c =  st.combat;  // v3·11
  if (!c) return 0;  // v3·12
  let sum =  0;  // v3·13
  c.enemies.forEach((e) => {  // v3·14
    if (e.hp <= 0) return;  // v3·15
    const it =  e.pattern[e.intentIdx % e.pattern.length];  // v3·16
    if (it.k === "a") sum += Math.max(1, it.n + e.strength);  // v3·17
  });  // v3·18
  return sum;  // v3·19
}  // v3·20

// v3· Play one sensible card — heal when hurt, block when in danger, otherwise
// v3· attack — and report whether anything was played.
export function smartTurn(st) {  // v3·24
  const pl =  st.player;  // v3·25
  const c =  st.combat;  // v3·26
  if (!c || c.over) return false;  // v3·27
  const danger =  threat(st);  // v3·28
  const hurt =  pl.hp < pl.maxHp * 0.5;  // v3·29
  const scared =  danger >= 10 || danger >= pl.hp * 0.6;  // v3·30
  for (let pass =  0; pass < 3; pass += 1) {  // v3·31
    for (let i =  0; i < pl.hand.length; i += 1) {  // v3·32
      const def =  CARDS[pl.hand[i]];  // v3·33
      if (!def || !canPlay(st, i)) continue;  // v3·34
      if (pass === 0 && hurt && def.effect.heal) { playCard(st, i, 0); return true; }  // v3·35
      if (pass === 1 && scared && def.effect.block) { playCard(st, i, 0); return true; }  // v3·36
      if (pass === 2 && (def.effect.dmg || def.effect.draw || def.effect.energy || def.effect.powerStr || def.effect.thorns)) {  // v3·37
        const alive =  c.enemies.filter((e) => e.hp > 0);  // v3·38
        if (alive.length) { playCard(st, i, c.enemies.indexOf(alive[0])); return true; }  // v3·39
      }  // v3·40
    }  // v3·41
  }  // v3·42
  return false;  // v3·43
}  // v3·44

function winFight(st) {  // v3·46
  let loops =  0;  // v3·47
  while (loops < 200 && st.screen === SCREEN.combat && !st.combat.over) {  // v3·48
    const did =  smartTurn(st);  // v3·49
    if (!did || st.player.energy === 0) endTurn(st);  // v3·50
    loops += 1;  // v3·51
  }  // v3·52
  if (st.screen === SCREEN.combat && st.combat.over) endTurn(st);  // v3·53
}  // v3·54

function afterCombat(st) {  // v3·56
  const s =  st.screen;  // v3·57
  if (s === SCREEN.reward) takeReward(st, 0);  // v3·58
  else if (s === SCREEN.rest) restHeal(st);  // v3·59
  else if (s === SCREEN.event) doEvent(st, "a");  // v3·60
  else if (s === SCREEN.combat && st.combat.over) endTurn(st);  // v3·61
}  // v3·62

export function stageShot(scene, seed) {  // v3·64
  const st =  newRun(seed);  // v3·65
  if (scene === "start") {  // v3·66
    return { st, t: CLOCK }; // the title card in the dark  // v3·67
  }  // v3·68
  if (scene === "map") {  // v3·69
    enterFromTitle(st);  // v3·70
    // v3· clear the first two rooms so the path shows progress ticks
    startNextRoom(st); winFight(st); afterCombat(st);  // v3·72
    startNextRoom(st); winFight(st); afterCombat(st);  // v3·73
    return { st, t: CLOCK };  // v3·74
  }  // v3·75
  if (scene === "play") {  // v3·76
    enterFromTitle(st);  // v3·77
    let guard =  0;  // v3·78
    while (guard < 14) {  // v3·79
      if (st.screen === SCREEN.map) startNextRoom(st);  // v3·80
      if (st.screen === SCREEN.combat) {  // v3·81
        const aliveCount =  st.combat.enemies.filter((e) => e.hp > 0).length;  // v3·82
        if (aliveCount >= 2) break; // a two-enemy frame is worth the shot  // v3·83
        winFight(st);  // v3·84
      }  // v3·85
      afterCombat(st);  // v3·86
      guard += 1;  // v3·87
    }  // v3·88
    if (st.screen === SCREEN.combat && !st.combat.over) {  // v3·89
      let dmgIdx =  -1;  // v3·90
      st.player.hand.forEach((id, i) => {  // v3·91
        if (dmgIdx < 0 && CARDS[id].kind === "a" && canPlay(st, i)) dmgIdx =  i;  // v3·92
      });  // v3·93
      if (dmgIdx >= 0) playCard(st, dmgIdx, 0);  // v3·94
      st.floaters.forEach((f) => { f.age =  300; });  // v3·95
      if (st.combat.over) st.floaters =  [];  // v3·96
      else {  // v3·97
        let sel =  -1;  // v3·98
        st.player.hand.forEach((id, i) => { if (sel < 0 && CARDS[id].kind === "a") sel =  i; });  // v3·99
        st.selectIdx =  sel >= 0 ? sel : (st.player.hand.length ? 0 : null);  // v3·100
      }  // v3·101
    }  // v3·102
    return { st, t: CLOCK };  // v3·103
  }  // v3·104
  if (scene === "end") {  // v3·105
    enterFromTitle(st);  // v3·106
    let guard =  0;  // v3·107
    while (guard < 600) {  // v3·108
      if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;  // v3·109
      if (st.screen === SCREEN.map) startNextRoom(st);  // v3·110
      else if (st.screen === SCREEN.combat) {  // v3·111
        const did =  smartTurn(st);  // v3·112
        if (!did || st.player.energy === 0) endTurn(st);  // v3·113
        if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);  // v3·114
      } else afterCombat(st);  // v3·115
      guard += 1;  // v3·116
    }  // v3·117
    if (st.screen === SCREEN.defeat) throw new Error("end shot needs a won run, seed " + seed);  // v3·118
    st.floaters =  [];  // v3·119
    st.selectIdx =  null;  // v3·120
    return { st, t: CLOCK };  // v3·121
  }  // v3·122
  return { st, t: CLOCK };  // v3·123
}  // v3·124
