// Run state: the player, the 12-room map and the screen machine.
// Combat turn logic lives in combat.js; rendering in render.js.

import { MAP_TEMPLATE, EVENTS, STARTER_DECK, START_HP, MAX_HP_CAP, CARDS, ENEMIES, REWARD_POOL } from './config.js';
import { makeRng } from './rng.js';
import { startCombat, startPlayerTurn } from './combat.js';

export const SCREEN = { title: 'title', map: 'map', combat: 'combat', reward: 'reward', rest: 'rest', event: 'event', victory: 'victory', defeat: 'defeat' };

export function newRun(seed) {
  const rng = makeRng(seed);
  const map = MAP_TEMPLATE.map((kind, i) => ({ i, kind, done: false }));
  return {
    seed,
    rng,
    map,
    roomIdx: 0,
    screen: SCREEN.title,
    player: { hp: START_HP, maxHp: START_HP, block: 0, energy: 0, deck: rng.shuffle(STARTER_DECK.slice()), hand: [], discard: [], strength: 0, thorns: 0 },
    combat: null,
    stats: { rooms: 0, combats: 0, cardsPlayed: 0, damageDealt: 0, turnsPlayed: 0 },
    floaters: [],
    rewardChoices: null,
    event: null,
  };
}

// Finish the current room: mark it done and return to the map screen, where
// the player chooses to press on. After the boss the run ends in victory.
export function finishRoom(st) {
  const room = st.map[st.roomIdx];
  if (room.done) return;
  room.done = true;
  st.stats.rooms += 1;
  st.roomIdx += 1;
  if (room.kind === 'boss' || st.roomIdx >= st.map.length) { st.screen = SCREEN.victory; return; }
  st.combat = null;
  st.screen = SCREEN.map;
}

// Step off the map into the next room: combat starts immediately, rest and
// event rooms show their screens.
export function startNextRoom(st) {
  const next = st.map[st.roomIdx];
  if (next.kind === 'combat' || next.kind === 'elite' || next.kind === 'boss') { startCombat(st, next.kind); }
  else if (next.kind === 'rest') { st.screen = SCREEN.rest; }
  else if (next.kind === 'event') { st.event = st.rng.pick(Object.values(EVENTS)); st.screen = SCREEN.event; }
}

export function enterFromTitle(st) { st.screen = SCREEN.map; }

// reward / rest / event outcomes all funnel through finishRoom
export function takeReward(st, idx) {
  if (idx !== "skip" && idx >= 0 && idx < st.rewardChoices.length) {
    st.player.deck.push(st.rewardChoices[idx]);
    st.rng.shuffle(st.player.deck);
  }
  st.rewardChoices = null;
  st.combat = null;
  finishRoom(st);
}

export function restHeal(st) {
  st.player.hp = Math.min(st.player.maxHp, st.player.hp + Math.floor(st.player.maxHp * 0.3));
  st.combat = null;
  finishRoom(st);
}

export function restSmith(st) {
  if (st.player.deck.length > 4) {
    const i = st.rng.int(st.player.deck.length);
    st.player.deck.splice(i, 1);
  }
  st.combat = null;
  finishRoom(st);
}

export function doEvent(st, choice) {
  const ev = st.event;
  const p = st.player;
  const opt = choice === "a" ? ev.a : ev.b;
  const pool = (rarities) => { const ids = []; rarities.forEach((r) => ids.push.apply(ids, REWARD_POOL[r])); return st.rng.pick(ids); };
  switch (opt.do) {
    case "heal8": p.hp = Math.min(p.maxHp, p.hp + 8); break;
    case "card": p.deck.push(pool(["common", "uncommon"])); st.rng.shuffle(p.deck); break;
    case "forge": p.hp = Math.max(1, p.hp - 6); p.deck.push(pool(["uncommon"])); st.rng.shuffle(p.deck); break;
    case "nothing": break;
    case "offer": if (p.deck.length > 2) p.deck.splice(st.rng.int(p.deck.length), 1); p.hp = Math.min(p.maxHp, p.hp + 12); break;
    case "candle": p.maxHp = Math.max(30, p.maxHp - 4); p.hp = Math.min(p.hp, p.maxHp); break;
    case "read": p.deck.push(pool(["common"])); st.rng.shuffle(p.deck); break;
    case "snuff": p.maxHp = Math.min(MAX_HP_CAP, p.maxHp + 6); p.hp = Math.min(p.maxHp, p.hp + 6); break;
  }
  st.event = null;
  finishRoom(st);
}

// card offers: three distinct cards weighted by rarity
export function makeRewardChoices(st) {
  const pick = () => {
    const r = st.rng.next();
    const rar = r < 0.55 ? "common" : r < 0.87 ? "uncommon" : "rare";
    return st.rng.pick(REWARD_POOL[rar]);
  };
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard < 30) { guard += 1; const c = pick(); if (out.indexOf(c) < 0) out.push(c); }
  while (out.length < 3) out.push(st.rng.pick(REWARD_POOL.common));
  st.rewardChoices = out;
}
