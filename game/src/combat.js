// Combat: player turns, card effects, enemy intents and the damage math.
// Blocks absorb before hp; strength adds to damage both ways; thorns
// reflect off the player onto the attacker.

import { CARDS, ENEMIES, ENERGY_PER_TURN, DRAW_PER_TURN, COMBAT_ENEMIES } from './config.js';
import { makeRewardChoices } from './state.js';

export function startCombat(st, kind) {
  const specs = kind === 'boss' ? ['kiln'] : kind === 'elite' ? ['golem'] : pickEnemies(st);
  st.combat = {
    kind,
    enemies: specs.map((s) => makeEnemy(st, s)),
    over: false,
  };
  st.player.block = 0;
  st.player.strength = 0;
  st.player.thorns = 0;
  st.screen = 'combat';
  st.stats.combats += 1;
  startPlayerTurn(st);
}

function pickEnemies(st) {
  const singles = COMBAT_ENEMIES.filter((e) => e !== 'twin');
  if (st.roomIdx < 4) return [st.rng.pick(singles)];
  if (st.rng.next() < 0.35) return ['twin', 'twin'];
  return [st.rng.pick(singles), st.rng.pick(singles)];
}

function makeEnemy(st, id) {
  const d = ENEMIES[id];
  return {
    id, name: d.name, hp: d.hp, maxHp: d.hp, color: d.color,
    pattern: d.pattern, intentIdx: st.rng.int(d.pattern.length),
    block: 0, strength: 0, elite: !!d.elite, boss: !!d.boss,
  };
}

export function startPlayerTurn(st) {
  const p = st.player;
  p.block = 0;
  p.energy = ENERGY_PER_TURN;
  // a mid-turn victory can leave cards in hand; recycle them first so
  // no card is ever lost to the void
  p.hand.forEach((card) => p.discard.push(card));
  p.hand = [];
  p.discard.forEach((card) => p.deck.push(card));
  p.discard = [];
  if (p.deck.length === 0) { p.deck = p.hand.slice(); p.hand = []; }
  st.rng.shuffle(p.deck);
  p.hand = p.deck.splice(0, DRAW_PER_TURN);
  st.stats.turnsPlayed += 1;
}

export function canPlay(st, handIdx) {
  const c = st.player.hand[handIdx];
  return !!c && st.player.energy >= CARDS[c].cost && !st.combat.over;
}

// targetIdx: which enemy (for aoe it is ignored)
export function playCard(st, handIdx, targetIdx) {
  if (!canPlay(st, handIdx)) return false;
  const p = st.player;
  const id = p.hand[handIdx];
  const card = CARDS[id];
  // copy the effect: draw is decremented below and CARDS is shared
  // module state, so mutating it would leak into later plays and runs
  const eff = { ...card.effect };
  p.energy -= card.cost;
  p.hand.splice(handIdx, 1);
  p.discard.push(id);
  st.stats.cardsPlayed += 1;
  const targets = eff.aoe ? st.combat.enemies.filter((e) => e.hp > 0) : [st.combat.enemies[Math.max(0, Math.min(targetIdx || 0, st.combat.enemies.length - 1))]].filter((e) => e.hp > 0);
  if (eff.dmg) {
    const hits = eff.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      targets.forEach((e) => { if (e.hp > 0) dealDamage(st, e, eff.dmg + p.strength); });
    }
  }
  if (eff.block) p.block += eff.block;
  if (eff.heal) p.hp = Math.min(p.maxHp, p.hp + eff.heal);
  if (eff.energy) p.energy += eff.energy;
  if (eff.draw) { while (eff.draw > 0 && p.deck.length > 0 && p.hand.length < 9) { p.hand.push(p.deck.shift()); eff.draw -= 1; } }
  if (eff.weaken) targets.forEach((e) => { if (e.hp > 0) e.strength = Math.max(0, e.strength - eff.weaken); });
  if (eff.powerStr) p.strength += eff.powerStr;
  if (eff.thorns) p.thorns += eff.thorns;
  checkCombatEnd(st);
  return true;
}

function dealDamage(st, e, amount) {
  if (amount <= 0) return;
  const absorbed = Math.min(e.block, amount);
  e.block -= absorbed;
  const hpHit = amount - absorbed;
  e.hp = Math.max(0, e.hp - hpHit);
  st.stats.damageDealt += hpHit + absorbed;
  st.floaters.push({ text: String(amount), x: e._fx, y: e._fy, age: 0, color: hpHit > 0 ? '#ffd166' : '#5cb8e8' });
}

export function endTurn(st) {
  if (st.combat.over) return;
  const p = st.player;
  p.hand.forEach((c) => p.discard.push(c));
  p.hand = [];
  st.combat.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    e.block = 0;
    const intent = e.pattern[e.intentIdx % e.pattern.length];
    if (intent.k === 'a') {
      const dmg = Math.max(1, intent.n + e.strength);
      const absorbed = Math.min(p.block, dmg);
      p.block -= absorbed;
      const hpHit = dmg - absorbed;
      p.hp = Math.max(0, p.hp - hpHit);
      st.floaters.push({ text: String(dmg), x: 240, y: 470, age: 0, color: hpHit > 0 ? '#e0483e' : '#5cb8e8' });
      if (p.thorns > 0 && p.hp > 0) dealDamage(st, e, p.thorns);
    } else if (intent.k === 'b') {
      e.block += intent.n;
    } else if (intent.k === 'f') {
      e.strength += intent.n;
    }
    e.intentIdx = (e.intentIdx + 1) % e.pattern.length;
  });
  if (p.hp <= 0) { st.combat.over = true; st.screen = 'defeat'; return; }
  checkCombatEnd(st);
  if (!st.combat.over) startPlayerTurn(st);
}

function checkCombatEnd(st) {
  if (st.combat.over) return;
  if (st.combat.enemies.every((e) => e.hp <= 0)) {
    st.combat.over = true;
    if (st.combat.kind === 'boss') { st.screen = 'victory'; return; }
    st.screen = 'reward';
    makeRewardChoices(st);
  }
}

export function intentOf(e) { return e.pattern[e.intentIdx % e.pattern.length]; }
