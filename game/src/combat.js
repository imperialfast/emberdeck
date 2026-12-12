// Combat: the player's turn, card effects, enemy intents and the damage
// math. Block absorbs before hp; strength adds to the attacker's damage;
// thorns bite back at whoever strikes the player.

import { CARDS, ENEMIES, ENERGY_PER_TURN, DRAW_PER_TURN, COMBAT_ENEMIES } from './config.js';
import { makeRewardChoices } from './state.js';

// A fight begins: pick the opponents for this room, roll their starting
// intent, and hand the player the first turn.
export function startCombat(st, kind) {
  const specs = kind === 'boss' ? ['kiln'] : kind === 'elite' ? ['golem'] : rollOpponents(st);
  st.combat = { kind, enemies: specs.map((s) => makeEnemy(st, s)), over: false };
  const pl = st.player;
  pl.block = 0; pl.strength = 0; pl.thorns = 0;
  st.screen = 'combat'; // literal: state.js imports this module, so no SCREEN here
  st.stats.combats += 1;
  startPlayerTurn(st);
}

function rollOpponents(st) {
  const singles = COMBAT_ENEMIES.filter((id) => id !== 'twin');
  const pickOne = () => st.rng.pick(singles);
  if (st.roomIdx < 4) return [pickOne()];
  return st.rng.next() < 0.35 ? ['twin', 'twin'] : [pickOne(), pickOne()];
}

function makeEnemy(st, id) {
  const d = ENEMIES[id];
  return {
    id: d.id, name: d.name, color: d.color,
    hp: d.hp, maxHp: d.hp,
    pattern: d.pattern,
    intentIdx: st.rng.int(d.pattern.length),
    block: 0, strength: 0,
    elite: !!d.elite, boss: !!d.boss
  };
}

// Recycle whatever is still in hand, shuffle the deck and draw the turn.
export function startPlayerTurn(st) {
  const pl = st.player;
  pl.block = 0;
  pl.energy = ENERGY_PER_TURN;
  if (pl.hand.length) { pl.discard.push.apply(pl.discard, pl.hand); pl.hand = []; }
  if (pl.discard.length) { pl.deck.push.apply(pl.deck, pl.discard); pl.discard = []; }
  if (!pl.deck.length) { pl.deck = pl.hand.slice(); pl.hand = []; }
  st.rng.shuffle(pl.deck);
  pl.hand = pl.deck.splice(0, DRAW_PER_TURN);
  st.stats.turnsPlayed += 1;
}

export function canPlay(st, handIdx) {
  const pl = st.player;
  const cardId = pl.hand[handIdx];
  return !!cardId && pl.energy >= CARDS[cardId].cost && !st.combat.over;
}

// Play handIdx at targetIdx (ignored for aoe). Returns false when the card
// cannot be played; CARDS is shared module state, so the effect is copied.
export function playCard(st, handIdx, targetIdx) {
  if (!canPlay(st, handIdx)) return false;
  const pl = st.player;
  const cardId = pl.hand[handIdx];
  const def = CARDS[cardId];
  const eff = { ...def.effect };
  pl.energy -= def.cost;
  pl.hand.splice(handIdx, 1);
  pl.discard.push(cardId);
  st.stats.cardsPlayed += 1;

  const alive = st.combat.enemies.filter((e) => e.hp > 0);
  let targets = alive;
  if (!eff.aoe) {
    let i = targetIdx || 0;
    if (i < 0) i = 0;
    if (i > st.combat.enemies.length - 1) i = st.combat.enemies.length - 1;
    const chosen = st.combat.enemies[i];
    targets = chosen && chosen.hp > 0 ? [chosen] : [];
  }
  if (eff.dmg) {
    const hits = eff.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      targets.forEach((e) => { if (e.hp > 0) hitEnemy(st, e, eff.dmg + pl.strength); });
    }
  }
  if (eff.block) pl.block += eff.block;
  if (eff.heal) pl.hp = Math.min(pl.maxHp, pl.hp + eff.heal);
  if (eff.energy) pl.energy += eff.energy;
  if (eff.draw) { while (eff.draw > 0 && pl.deck.length > 0 && pl.hand.length < 9) { pl.hand.push(pl.deck.shift()); eff.draw -= 1; } }
  if (eff.weaken) targets.forEach((e) => { if (e.hp > 0) e.strength = Math.max(0, e.strength - eff.weaken); });
  if (eff.powerStr) pl.strength += eff.powerStr;
  if (eff.thorns) pl.thorns += eff.thorns;
  settleCombat(st);
  return true;
}

function hitEnemy(st, foe, amount) {
  if (amount <= 0) return;
  const absorbed = Math.min(foe.block, amount);
  foe.block -= absorbed;
  const hpHit = amount - absorbed;
  foe.hp = Math.max(0, foe.hp - hpHit);
  st.stats.damageDealt += hpHit + absorbed;
  const color = hpHit > 0 ? '#ffd166' : '#5cb8e8';
  st.floaters.push({ text: String(amount), x: foe._fx, y: foe._fy, age: 0, color });
}

// The player ends the turn: the hand is dumped, every live enemy works
// through one intent step, and — if the player survived — a fresh turn.
export function endTurn(st) {
  if (st.combat && st.combat.over) return;
  const pl = st.player;
  pl.hand.forEach((c) => pl.discard.push(c));
  pl.hand = [];
  st.combat.enemies.forEach((foe) => {
    if (foe.hp <= 0) return;
    foe.block = 0;
    const intent = foe.pattern[foe.intentIdx % foe.pattern.length];
    if (intent.k === 'a') {
      const dmg = Math.max(1, intent.n + foe.strength);
      const absorbed = Math.min(pl.block, dmg);
      pl.block -= absorbed;
      const hpHit = dmg - absorbed;
      pl.hp = Math.max(0, pl.hp - hpHit);
      const color = hpHit > 0 ? '#e0483e' : '#5cb8e8';
      st.floaters.push({ text: String(dmg), x: 240, y: 470, age: 0, color });
      if (pl.thorns > 0 && pl.hp > 0) hitEnemy(st, foe, pl.thorns);
    } else if (intent.k === 'b') {
      foe.block += intent.n;
    } else {
      foe.strength += intent.n;
    }
    foe.intentIdx = (foe.intentIdx + 1) % foe.pattern.length;
  });
  if (pl.hp <= 0) { st.combat.over = true; st.screen = 'defeat'; return; }
  settleCombat(st);
  if (!st.combat.over) startPlayerTurn(st);
}

function settleCombat(st) {
  if (st.combat && st.combat.over) return;
  if (st.combat.enemies.every((e) => e.hp <= 0)) {
    st.combat.over = true;
    if (st.combat.kind === 'boss') { st.screen = 'victory'; return; }
    st.screen = 'reward';
    makeRewardChoices(st);
  }
}

export function intentOf(foe) {
  return foe.pattern[foe.intentIdx % foe.pattern.length];
}
