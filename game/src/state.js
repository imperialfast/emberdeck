// Run state: the player, the twelve-room road and the screen machine.
// Card effects live in combat.js; the screens are painted by render.js.

import { MAP_TEMPLATE, EVENTS, STARTER_DECK, START_HP, MAX_HP_CAP, REWARD_POOL } from './config.js';
import { makeRng } from './rng.js';
import { startCombat, startPlayerTurn } from './combat.js';

export const SCREEN = {
  title: 'title', map: 'map', combat: 'combat', reward: 'reward',
  rest: 'rest', event: 'event', victory: 'victory', defeat: 'defeat'
};

export function newRun(seed) {
  const rng = makeRng(seed);
  const map = MAP_TEMPLATE.map((kind, i) => ({ i, kind, done: false }));
  return {
    seed,
    rng,
    map,
    roomIdx: 0,
    screen: SCREEN.title,
    player: {
      hp: START_HP, maxHp: START_HP, block: 0, energy: 0,
      deck: rng.shuffle(STARTER_DECK.slice()), hand: [], discard: [],
      strength: 0, thorns: 0
    },
    combat: null,
    stats: { rooms: 0, combats: 0, cardsPlayed: 0, damageDealt: 0, turnsPlayed: 0 },
    floaters: [],
    rewardChoices: null,
    event: null
  };
}

// A cleared room: mark it, count it, and walk back to the map — unless the
// run just ended at the Kiln.
export function finishRoom(st) {
  const room = st.map[st.roomIdx];
  if (room.done) return;
  room.done = true;
  st.stats.rooms += 1;
  st.roomIdx += 1;
  const runOver = room.kind === 'boss' || st.roomIdx >= st.map.length;
  if (runOver) { st.screen = SCREEN.victory; return; }
  st.combat = null;
  st.screen = SCREEN.map;
}

// Leave the map: fights begin at once, the rest and event screens wait.
export function startNextRoom(st) {
  const next = st.map[st.roomIdx];
  const kind = next.kind;
  if (kind === 'combat' || kind === 'elite' || kind === 'boss') startCombat(st, kind);
  else if (kind === 'rest') st.screen = SCREEN.rest;
  else { st.event = st.rng.pick(Object.values(EVENTS)); st.screen = SCREEN.event; }
}

export function enterFromTitle(st) {
  st.screen = SCREEN.map;
}

export function takeReward(st, idx) {
  const chosen = idx !== 'skip' && idx >= 0 ? st.rewardChoices[idx] : null;
  if (chosen) { st.player.deck.push(chosen); st.rng.shuffle(st.player.deck); }
  st.rewardChoices = null;
  st.combat = null;
  finishRoom(st);
}

export function restHeal(st) {
  const pl = st.player;
  pl.hp = Math.min(pl.maxHp, pl.hp + Math.floor(pl.maxHp * 3 / 10));
  st.combat = null;
  finishRoom(st);
}

export function restSmith(st) {
  const deck = st.player.deck;
  if (deck.length > 4) deck.splice(st.rng.int(deck.length), 1);
  st.combat = null;
  finishRoom(st);
}

// Every event option resolves through its do-code; all of them end in
// finishRoom, so the player is back on the road either way.
export function doEvent(st, choice) {
  const ev = st.event;
  const pl = st.player;
  const code = (choice === 'a' ? ev.a : ev.b).do;
  const grant = (rars) => {
    const ids = [];
    rars.forEach((r) => ids.push.apply(ids, REWARD_POOL[r]));
    pl.deck.push(st.rng.pick(ids));
    st.rng.shuffle(pl.deck);
  };
  if (code === 'heal8') { pl.hp = Math.min(pl.maxHp, pl.hp + 8); }
  else if (code === 'card') grant(['common', 'uncommon']);
  else if (code === 'forge') { pl.hp = Math.max(1, pl.hp - 6); grant(['uncommon']); }
  else if (code === 'offer') { if (pl.deck.length > 2) pl.deck.splice(st.rng.int(pl.deck.length), 1); pl.hp = Math.min(pl.maxHp, pl.hp + 12); }
  else if (code === 'candle') { pl.maxHp = Math.max(30, pl.maxHp - 4); pl.hp = Math.min(pl.hp, pl.maxHp); }
  else if (code === 'read') grant(['common']);
  else if (code === 'snuff') { pl.maxHp = Math.min(MAX_HP_CAP, pl.maxHp + 6); pl.hp = Math.min(pl.maxHp, pl.hp + 6); }
  st.event = null;
  finishRoom(st);
}

// A cleared fight offers three different cards, weighted common > uncommon > rare.
export function makeRewardChoices(st) {
  const one = () => {
    const r = st.rng.next();
    const pool = REWARD_POOL[r < 0.55 ? 'common' : r < 0.87 ? 'uncommon' : 'rare'];
    return st.rng.pick(pool);
  };
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard < 30) { guard += 1; const c = one(); if (out.indexOf(c) < 0) out.push(c); }
  while (out.length < 3) out.push(st.rng.pick(REWARD_POOL.common));
  st.rewardChoices = out;
}
