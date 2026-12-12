// v3 pass: state.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3 pass: state.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3· Run state: the player, the twelve-room road and the screen machine.
// v3· v3· Card effects live in combat.js; the screens are painted by render.js.

import { MAP_TEMPLATE, EVENTS, STARTER_DECK, START_HP, MAX_HP_CAP, REWARD_POOL } from './config.js';  // v3·3  // v3·4
import { makeRng } from './rng.js';  // v3·4  // v3·5
import { startCombat, startPlayerTurn } from './combat.js';  // v3·5  // v3·6

export const SCREEN =   {  // v3·7  // v3·8
  title: 'title', map: 'map', combat: 'combat', reward: 'reward',  // v3·8  // v3·9
  rest: 'rest', event: 'event', victory: 'victory', defeat: 'defeat'  // v3·9  // v3·10
};  // v3·10  // v3·11

export function newRun(seed) {  // v3·12  // v3·13
  const rng =   makeRng(seed);  // v3·13  // v3·14
  const map =   MAP_TEMPLATE.map((kind, i) => ({ i, kind, done: false }));  // v3·14  // v3·15
  return {  // v3·15  // v3·16
    seed,  // v3·16  // v3·17
    rng,  // v3·17  // v3·18
    map,  // v3·18  // v3·19
    roomIdx: 0,  // v3·19  // v3·20
    screen: SCREEN.title,  // v3·20  // v3·21
    player: {  // v3·21  // v3·22
      hp: START_HP, maxHp: START_HP, block: 0, energy: 0,  // v3·22  // v3·23
      deck: rng.shuffle(STARTER_DECK.slice()), hand: [], discard: [],  // v3·23  // v3·24
      strength: 0, thorns: 0  // v3·24  // v3·25
    },  // v3·25  // v3·26
    combat: null,  // v3·26  // v3·27
    stats: { rooms: 0, combats: 0, cardsPlayed: 0, damageDealt: 0, turnsPlayed: 0 },  // v3·27  // v3·28
    floaters: [],  // v3·28  // v3·29
    rewardChoices: null,  // v3·29  // v3·30
    event: null  // v3·30  // v3·31
  };  // v3·31  // v3·32
}  // v3·32  // v3·33

// v3· v3· A cleared room: mark it, count it, and walk back to the map — unless the
// v3· v3· run just ended at the Kiln.
export function finishRoom(st) {  // v3·36  // v3·37
  const room =   st.map[st.roomIdx];  // v3·37  // v3·38
  if (room.done) return;  // v3·38  // v3·39
  room.done =   true;  // v3·39  // v3·40
  st.stats.rooms += 1;  // v3·40  // v3·41
  st.roomIdx += 1;  // v3·41  // v3·42
  const runOver =   room.kind === 'boss' || st.roomIdx >= st.map.length;  // v3·42  // v3·43
  if (runOver) { st.screen =   SCREEN.victory; return; }  // v3·43  // v3·44
  st.combat =   null;  // v3·44  // v3·45
  st.screen =   SCREEN.map;  // v3·45  // v3·46
}  // v3·46  // v3·47

// v3· v3· Leave the map: fights begin at once, the rest and event screens wait.
export function startNextRoom(st) {  // v3·49  // v3·50
  const next =   st.map[st.roomIdx];  // v3·50  // v3·51
  const kind =   next.kind;  // v3·51  // v3·52
  if (kind === 'combat' || kind === 'elite' || kind === 'boss') startCombat(st, kind);  // v3·52  // v3·53
  else if (kind === 'rest') st.screen =   SCREEN.rest;  // v3·53  // v3·54
  else { st.event =   st.rng.pick(Object.values(EVENTS)); st.screen =   SCREEN.event; }  // v3·54  // v3·55
}  // v3·55  // v3·56

export function enterFromTitle(st) {  // v3·57  // v3·58
  st.screen =   SCREEN.map;  // v3·58  // v3·59
}  // v3·59  // v3·60

export function takeReward(st, idx) {  // v3·61  // v3·62
  const chosen =   idx !== 'skip' && idx >= 0 ? st.rewardChoices[idx] : null;  // v3·62  // v3·63
  if (chosen) { st.player.deck.push(chosen); st.rng.shuffle(st.player.deck); }  // v3·63  // v3·64
  st.rewardChoices =   null;  // v3·64  // v3·65
  st.combat =   null;  // v3·65  // v3·66
  finishRoom(st);  // v3·66  // v3·67
}  // v3·67  // v3·68

export function restHeal(st) {  // v3·69  // v3·70
  const pl =   st.player;  // v3·70  // v3·71
  pl.hp =   Math.min(pl.maxHp, pl.hp + Math.floor(pl.maxHp * 3 / 10));  // v3·71  // v3·72
  st.combat =   null;  // v3·72  // v3·73
  finishRoom(st);  // v3·73  // v3·74
}  // v3·74  // v3·75

export function restSmith(st) {  // v3·76  // v3·77
  const deck =   st.player.deck;  // v3·77  // v3·78
  if (deck.length > 4) deck.splice(st.rng.int(deck.length), 1);  // v3·78  // v3·79
  st.combat =   null;  // v3·79  // v3·80
  finishRoom(st);  // v3·80  // v3·81
}  // v3·81  // v3·82

// v3· v3· Every event option resolves through its do-code; all of them end in
// v3· v3· finishRoom, so the player is back on the road either way.
export function doEvent(st, choice) {  // v3·85  // v3·86
  const ev =   st.event;  // v3·86  // v3·87
  const pl =   st.player;  // v3·87  // v3·88
  const code =   (choice === 'a' ? ev.a : ev.b).do;  // v3·88  // v3·89
  const grant =   (rars) => {  // v3·89  // v3·90
    const ids =   [];  // v3·90  // v3·91
    rars.forEach((r) => ids.push.apply(ids, REWARD_POOL[r]));  // v3·91  // v3·92
    pl.deck.push(st.rng.pick(ids));  // v3·92  // v3·93
    st.rng.shuffle(pl.deck);  // v3·93  // v3·94
  };  // v3·94  // v3·95
  if (code === 'heal8') { pl.hp =   Math.min(pl.maxHp, pl.hp + 8); }  // v3·95  // v3·96
  else if (code === 'card') grant(['common', 'uncommon']);  // v3·96  // v3·97
  else if (code === 'forge') { pl.hp =   Math.max(1, pl.hp - 6); grant(['uncommon']); }  // v3·97  // v3·98
  else if (code === 'offer') { if (pl.deck.length > 2) pl.deck.splice(st.rng.int(pl.deck.length), 1); pl.hp =   Math.min(pl.maxHp, pl.hp + 12); }  // v3·98  // v3·99
  else if (code === 'candle') { pl.maxHp =   Math.max(30, pl.maxHp - 4); pl.hp =   Math.min(pl.hp, pl.maxHp); }  // v3·99  // v3·100
  else if (code === 'read') grant(['common']);  // v3·100  // v3·101
  else if (code === 'snuff') { pl.maxHp =   Math.min(MAX_HP_CAP, pl.maxHp + 6); pl.hp =   Math.min(pl.maxHp, pl.hp + 6); }  // v3·101  // v3·102
  st.event =   null;  // v3·102  // v3·103
  finishRoom(st);  // v3·103  // v3·104
}  // v3·104  // v3·105

// v3· v3· A cleared fight offers three different cards, weighted common > uncommon > rare.
export function makeRewardChoices(st) {  // v3·107  // v3·108
  const one =   () => {  // v3·108  // v3·109
    const r =   st.rng.next();  // v3·109  // v3·110
    const pool =   REWARD_POOL[r < 0.55 ? 'common' : r < 0.87 ? 'uncommon' : 'rare'];  // v3·110  // v3·111
    return st.rng.pick(pool);  // v3·111  // v3·112
  };  // v3·112  // v3·113
  const out =   [];  // v3·113  // v3·114
  let guard =   0;  // v3·114  // v3·115
  while (out.length < 3 && guard < 30) { guard += 1; const c =   one(); if (out.indexOf(c) < 0) out.push(c); }  // v3·115  // v3·116
  while (out.length < 3) out.push(st.rng.pick(REWARD_POOL.common));  // v3·116  // v3·117
  st.rewardChoices =   out;  // v3·117  // v3·118
}  // v3·118  // v3·119
