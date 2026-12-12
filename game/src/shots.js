// Shot staging: every screenshot is a deterministic function of a seed.
// ?shot=start|map|play|end&seed=N plays a scripted sequence with a fixed
// clock so the same seed always renders the same frame.

import { SCREEN, newRun, enterFromTitle, finishRoom, startNextRoom, takeReward, restHeal, restSmith, doEvent } from './state.js';
import { playCard, endTurn, canPlay } from './combat.js';
import { CARDS } from './config.js';

const CLOCK = 1337.7; // frozen time, ms

function threats(st) {
  const c = st.combat;
  if (!c) return 0;
  return c.enemies.filter((e) => e.hp > 0).reduce((sum, e) => {
    const it = e.pattern[e.intentIdx % e.pattern.length];
    return sum + (it.k === 'a' ? Math.max(1, it.n + e.strength) : 0);
  }, 0);
}

export function smartTurn(st) {
  // play one sensible card, or return false if the turn should end
  const p = st.player;
  const c = st.combat;
  if (!c || c.over) return false;
  const th = threats(st);
  const hurt = p.hp < p.maxHp * 0.5;
  const danger = th >= 10 || th >= p.hp * 0.6;
  const hand = p.hand;
  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 0; i < hand.length; i += 1) {
      const card = CARDS[hand[i]];
      if (!card || !canPlay(st, i)) continue;
      const eff = card.effect;
      if (pass === 0 && hurt && eff.heal) { playCard(st, i, 0); return true; }
      if (pass === 1 && danger && eff.block) { playCard(st, i, 0); return true; }
      if (pass === 2 && (eff.dmg || eff.draw || eff.energy || eff.powerStr || eff.thorns)) {
        const alive = c.enemies.filter((e) => e.hp > 0);
        if (alive.length) { playCard(st, i, c.enemies.indexOf(alive[0])); return true; }
      }
    }
  }
  return false;
}

function winCombat(st) {
  let guard = 0;
  while (guard < 200 && st.screen === SCREEN.combat && !st.combat.over) {
    const acted = smartTurn(st);
    if (!acted || st.player.energy === 0) endTurn(st);
    guard += 1;
  }
  if (st.screen === SCREEN.combat && st.combat.over) endTurn(st);
}

function afterCombat(st) {
  if (st.screen === SCREEN.reward) takeReward(st, 0);
  else if (st.screen === SCREEN.rest) restHeal(st);
  else if (st.screen === SCREEN.event) doEvent(st, "a");
  else if (st.screen === SCREEN.combat && st.combat.over) endTurn(st);
}

export function stageShot(scene, seed) {
  const st = newRun(seed);
  if (scene === "start") {
    return { st, t: CLOCK }; // title with the card in the dark
  }
  if (scene === "map") {
    enterFromTitle(st);
    // clear rooms 1 and 2 so the map shows ticks and progress
    startNextRoom(st); winCombat(st); afterCombat(st); // room 1 -> map
    startNextRoom(st); winCombat(st); afterCombat(st); // room 2 -> map
    return { st, t: CLOCK };
  }
  if (scene === "play") {
    enterFromTitle(st);
    let guard = 0;
    while (guard < 14) {
      if (st.screen === SCREEN.map) startNextRoom(st);
      if (st.screen === SCREEN.combat) {
        if (st.combat.enemies.filter((e) => e.hp > 0).length >= 2) break;
        winCombat(st);
      }
      afterCombat(st);
      guard += 1;
    }
    if (st.screen === SCREEN.combat && !st.combat.over) {
      // one landed hit (floater mid-air) plus a selected card
      const dmg = st.player.hand.findIndex((id) => CARDS[id].kind === "a" && canPlay(st, st.player.hand.indexOf(id)));
      if (dmg >= 0) playCard(st, dmg, 0);
      st.floaters.forEach((f) => { f.age = 300; });
      if (st.combat.over) { st.floaters = []; }
      else {
        const sel = st.player.hand.findIndex((id) => CARDS[id].kind === "a");
        st.selectIdx = sel >= 0 ? sel : (st.player.hand.length ? 0 : null);
      }
    }
    return { st, t: CLOCK };
  }
  if (scene === "end") {
    enterFromTitle(st);
    let guard = 0;
    while (guard < 600) {
      if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;
      if (st.screen === SCREEN.map) startNextRoom(st);
      else if (st.screen === SCREEN.combat) {
        const acted = smartTurn(st);
        if (!acted || st.player.energy === 0) endTurn(st);
        if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);
      } else afterCombat(st);
      guard += 1;
    }
    if (st.screen === SCREEN.defeat) throw new Error("end shot needs a won run, seed " + seed);
    st.floaters = [];
    st.selectIdx = null;
    return { st, t: CLOCK };
  }
  return { st, t: CLOCK };
}