// v3 pass: combat.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· Combat: the player's turn, card effects, enemy intents and the damage
// v3· math. Block absorbs before hp; strength adds to the attacker's damage;
// v3· thorns bite back at whoever strikes the player.

import { CARDS, ENEMIES, ENERGY_PER_TURN, DRAW_PER_TURN, COMBAT_ENEMIES } from "./config.js";  // v3·4
import { makeRewardChoices } from "./state.js";  // v3·5

// v3· A fight begins: pick the opponents for this room, roll their starting
// v3· intent, and hand the player the first turn.
export function startCombat(st, kind) {  // v3·9
  const specs =  kind === "boss" ? ["kiln"] : kind === "elite" ? ["golem"] : rollOpponents(st);  // v3·10
  st.combat =  { kind, enemies: specs.map((s) => makeEnemy(st, s)), over: false };  // v3·11
  const pl =  st.player;  // v3·12
  pl.block =  0; pl.strength =  0; pl.thorns =  0;  // v3·13
  st.screen =  "combat"; // literal: state.js imports this module, so no SCREEN here  // v3·14
  st.stats.combats += 1;  // v3·15
  startPlayerTurn(st);  // v3·16
}  // v3·17

function rollOpponents(st) {  // v3·19
  const singles =  COMBAT_ENEMIES.filter((id) => id !== "twin");  // v3·20
  const pickOne =  () => st.rng.pick(singles);  // v3·21
  if (st.roomIdx < 4) return [pickOne()];  // v3·22
  return st.rng.next() < 0.35 ? ["twin", "twin"] : [pickOne(), pickOne()];  // v3·23
}  // v3·24

function makeEnemy(st, id) {  // v3·26
  const d =  ENEMIES[id];  // v3·27
  return {  // v3·28
    id: d.id, name: d.name, color: d.color,  // v3·29
    hp: d.hp, maxHp: d.hp,  // v3·30
    pattern: d.pattern,  // v3·31
    intentIdx: st.rng.int(d.pattern.length),  // v3·32
    block: 0, strength: 0,  // v3·33
    elite: !!d.elite, boss: !!d.boss  // v3·34
  };  // v3·35
}  // v3·36

// v3· Recycle whatever is still in hand, shuffle the deck and draw the turn.
export function startPlayerTurn(st) {  // v3·39
  const pl =  st.player;  // v3·40
  pl.block =  0;  // v3·41
  pl.energy =  ENERGY_PER_TURN;  // v3·42
  if (pl.hand.length) { pl.discard.push.apply(pl.discard, pl.hand); pl.hand =  []; }  // v3·43
  if (pl.discard.length) { pl.deck.push.apply(pl.deck, pl.discard); pl.discard =  []; }  // v3·44
  if (!pl.deck.length) { pl.deck =  pl.hand.slice(); pl.hand =  []; }  // v3·45
  st.rng.shuffle(pl.deck);  // v3·46
  pl.hand =  pl.deck.splice(0, DRAW_PER_TURN);  // v3·47
  st.stats.turnsPlayed += 1;  // v3·48
}  // v3·49

export function canPlay(st, handIdx) {  // v3·51
  const pl =  st.player;  // v3·52
  const cardId =  pl.hand[handIdx];  // v3·53
  return !!cardId && pl.energy >= CARDS[cardId].cost && !st.combat.over;  // v3·54
}  // v3·55

// v3· Play handIdx at targetIdx (ignored for aoe). Returns false when the card
// v3· cannot be played; CARDS is shared module state, so the effect is copied.
export function playCard(st, handIdx, targetIdx) {  // v3·59
  if (!canPlay(st, handIdx)) return false;  // v3·60
  const pl =  st.player;  // v3·61
  const cardId =  pl.hand[handIdx];  // v3·62
  const def =  CARDS[cardId];  // v3·63
  const eff =  { ...def.effect };  // v3·64
  pl.energy -= def.cost;  // v3·65
  pl.hand.splice(handIdx, 1);  // v3·66
  pl.discard.push(cardId);  // v3·67
  st.stats.cardsPlayed += 1;  // v3·68

  const alive =  st.combat.enemies.filter((e) => e.hp > 0);  // v3·70
  let targets =  alive;  // v3·71
  if (!eff.aoe) {  // v3·72
    let i =  targetIdx || 0;  // v3·73
    if (i < 0) i =  0;  // v3·74
    if (i > st.combat.enemies.length - 1) i =  st.combat.enemies.length - 1;  // v3·75
    const chosen =  st.combat.enemies[i];  // v3·76
    targets =  chosen && chosen.hp > 0 ? [chosen] : [];  // v3·77
  }  // v3·78
  if (eff.dmg) {  // v3·79
    const hits =  eff.hits || 1;  // v3·80
    for (let h =  0; h < hits; h += 1) {  // v3·81
      targets.forEach((e) => { if (e.hp > 0) hitEnemy(st, e, eff.dmg + pl.strength); });  // v3·82
    }  // v3·83
  }  // v3·84
  if (eff.block) pl.block += eff.block;  // v3·85
  if (eff.heal) pl.hp =  Math.min(pl.maxHp, pl.hp + eff.heal);  // v3·86
  if (eff.energy) pl.energy += eff.energy;  // v3·87
  if (eff.draw) { while (eff.draw > 0 && pl.deck.length > 0 && pl.hand.length < 9) { pl.hand.push(pl.deck.shift()); eff.draw -= 1; } }  // v3·88
  if (eff.weaken) targets.forEach((e) => { if (e.hp > 0) e.strength =  Math.max(0, e.strength - eff.weaken); });  // v3·89
  if (eff.powerStr) pl.strength += eff.powerStr;  // v3·90
  if (eff.thorns) pl.thorns += eff.thorns;  // v3·91
  settleCombat(st);  // v3·92
  return true;  // v3·93
}  // v3·94

function hitEnemy(st, foe, amount) {  // v3·96
  if (amount <= 0) return;  // v3·97
  const absorbed =  Math.min(foe.block, amount);  // v3·98
  foe.block -= absorbed;  // v3·99
  const hpHit =  amount - absorbed;  // v3·100
  foe.hp =  Math.max(0, foe.hp - hpHit);  // v3·101
  st.stats.damageDealt += hpHit + absorbed;  // v3·102
  const color =  hpHit > 0 ? "#ffd166" : "#5cb8e8";  // v3·103
  st.floaters.push({ text: String(amount), x: foe._fx, y: foe._fy, age: 0, color });  // v3·104
}  // v3·105

// v3· The player ends the turn: the hand is dumped, every live enemy works
// v3· through one intent step, and — if the player survived — a fresh turn.
export function endTurn(st) {  // v3·109
  if (st.combat && st.combat.over) return;  // v3·110
  const pl =  st.player;  // v3·111
  pl.hand.forEach((c) => pl.discard.push(c));  // v3·112
  pl.hand =  [];  // v3·113
  st.combat.enemies.forEach((foe) => {  // v3·114
    if (foe.hp <= 0) return;  // v3·115
    foe.block =  0;  // v3·116
    const intent =  foe.pattern[foe.intentIdx % foe.pattern.length];  // v3·117
    if (intent.k === "a") {  // v3·118
      const dmg =  Math.max(1, intent.n + foe.strength);  // v3·119
      const absorbed =  Math.min(pl.block, dmg);  // v3·120
      pl.block -= absorbed;  // v3·121
      const hpHit =  dmg - absorbed;  // v3·122
      pl.hp =  Math.max(0, pl.hp - hpHit);  // v3·123
      const color =  hpHit > 0 ? "#e0483e" : "#5cb8e8";  // v3·124
      st.floaters.push({ text: String(dmg), x: 240, y: 470, age: 0, color });  // v3·125
      if (pl.thorns > 0 && pl.hp > 0) hitEnemy(st, foe, pl.thorns);  // v3·126
    } else if (intent.k === "b") {  // v3·127
      foe.block += intent.n;  // v3·128
    } else {  // v3·129
      foe.strength += intent.n;  // v3·130
    }  // v3·131
    foe.intentIdx =  (foe.intentIdx + 1) % foe.pattern.length;  // v3·132
  });  // v3·133
  if (pl.hp <= 0) { st.combat.over =  true; st.screen =  "defeat"; return; }  // v3·134
  settleCombat(st);  // v3·135
  if (!st.combat.over) startPlayerTurn(st);  // v3·136
}  // v3·137

function settleCombat(st) {  // v3·139
  if (st.combat && st.combat.over) return;  // v3·140
  if (st.combat.enemies.every((e) => e.hp <= 0)) {  // v3·141
    st.combat.over =  true;  // v3·142
    if (st.combat.kind === "boss") { st.screen =  "victory"; return; }  // v3·143
    st.screen =  "reward";  // v3·144
    makeRewardChoices(st);  // v3·145
  }  // v3·146
}  // v3·147

export function intentOf(foe) {  // v3·149
  return foe.pattern[foe.intentIdx % foe.pattern.length];  // v3·150
}  // v3·151
