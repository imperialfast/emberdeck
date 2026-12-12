// Screenshot staging: each scene is a deterministic function of a seed.
// Loading ?shot=start|map|play|end&seed=N runs a scripted sequence with a
// frozen clock, so the same seed always paints the same frame.

import { SCREEN, newRun, enterFromTitle, startNextRoom, takeReward, restHeal, doEvent } from './state.js';
import { playCard, endTurn, canPlay } from './combat.js';
import { CARDS } from './config.js';

const CLOCK = 1337.7; // frozen time, ms

function threat(st) {
  const c = st.combat;
  if (!c) return 0;
  let sum = 0;
  c.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    const it = e.pattern[e.intentIdx % e.pattern.length];
    if (it.k === 'a') sum += Math.max(1, it.n + e.strength);
  });
  return sum;
}

// Play one sensible card — heal when hurt, block when in danger, otherwise
// attack — and report whether anything was played.
export function smartTurn(st) {
  const pl = st.player;
  const c = st.combat;
  if (!c || c.over) return false;
  const danger = threat(st);
  const hurt = pl.hp < pl.maxHp * 0.5;
  const scared = danger >= 10 || danger >= pl.hp * 0.6;
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < pl.hand.length; i += 1) {
      const def = CARDS[pl.hand[i]];
      if (!def || !canPlay(st, i)) continue;
      if (pass === 0 && hurt && def.effect.heal) { playCard(st, i, 0); return true; }
      if (pass === 1 && scared && def.effect.block) { playCard(st, i, 0); return true; }
      if (pass === 2 && (def.effect.dmg || def.effect.draw || def.effect.energy || def.effect.powerStr || def.effect.thorns)) {
        const alive = c.enemies.filter((e) => e.hp > 0);
        if (alive.length) { playCard(st, i, c.enemies.indexOf(alive[0])); return true; }
      }
    }
  }
  return false;
}

function winFight(st) {
  let loops = 0;
  while (loops < 200 && st.screen === SCREEN.combat && !st.combat.over) {
    const did = smartTurn(st);
    if (!did || st.player.energy === 0) endTurn(st);
    loops += 1;
  }
  if (st.screen === SCREEN.combat && st.combat.over) endTurn(st);
}

function afterCombat(st) {
  const s = st.screen;
  if (s === SCREEN.reward) takeReward(st, 0);
  else if (s === SCREEN.rest) restHeal(st);
  else if (s === SCREEN.event) doEvent(st, 'a');
  else if (s === SCREEN.combat && st.combat.over) endTurn(st);
}

export function stageShot(scene, seed) {
  const st = newRun(seed);
  if (scene === 'start') {
    return { st, t: CLOCK }; // the title card in the dark
  }
  if (scene === 'map') {
    enterFromTitle(st);
    // clear the first two rooms so the path shows progress ticks
    startNextRoom(st); winFight(st); afterCombat(st);
    startNextRoom(st); winFight(st); afterCombat(st);
    return { st, t: CLOCK };
  }
  if (scene === 'play') {
    enterFromTitle(st);
    let guard = 0;
    while (guard < 14) {
      if (st.screen === SCREEN.map) startNextRoom(st);
      if (st.screen === SCREEN.combat) {
        const aliveCount = st.combat.enemies.filter((e) => e.hp > 0).length;
        if (aliveCount >= 2) break; // a two-enemy frame is worth the shot
        winFight(st);
      }
      afterCombat(st);
      guard += 1;
    }
    if (st.screen === SCREEN.combat && !st.combat.over) {
      let dmgIdx = -1;
      st.player.hand.forEach((id, i) => {
        if (dmgIdx < 0 && CARDS[id].kind === 'a' && canPlay(st, i)) dmgIdx = i;
      });
      if (dmgIdx >= 0) playCard(st, dmgIdx, 0);
      st.floaters.forEach((f) => { f.age = 300; });
      if (st.combat.over) st.floaters = [];
      else {
        let sel = -1;
        st.player.hand.forEach((id, i) => { if (sel < 0 && CARDS[id].kind === 'a') sel = i; });
        st.selectIdx = sel >= 0 ? sel : (st.player.hand.length ? 0 : null);
      }
    }
    return { st, t: CLOCK };
  }
  if (scene === 'end') {
    enterFromTitle(st);
    let guard = 0;
    while (guard < 600) {
      if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;
      if (st.screen === SCREEN.map) startNextRoom(st);
      else if (st.screen === SCREEN.combat) {
        const did = smartTurn(st);
        if (!did || st.player.energy === 0) endTurn(st);
        if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);
      } else afterCombat(st);
      guard += 1;
    }
    if (st.screen === SCREEN.defeat) throw new Error('end shot needs a won run, seed ' + seed);
    st.floaters = [];
    st.selectIdx = null;
    return { st, t: CLOCK };
  }
  return { st, t: CLOCK };
}
