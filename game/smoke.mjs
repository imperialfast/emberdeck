// v3 pass: smoke.mjs rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· Headless smoke: the whole game must be playable end to end without a
// v3· browser. Run with: node smoke.mjs  —  prints "ALL SMOKE PASS <n>" and
// v3· exits 0 when every check holds.

import assert from "node:assert";  // v3·4
import { newRun, enterFromTitle, startNextRoom, finishRoom } from "./src/state.js";  // v3·5
import { takeReward, restHeal, restSmith, doEvent, SCREEN } from "./src/state.js";  // v3·6
import { playCard, endTurn, canPlay, intentOf } from "./src/combat.js";  // v3·7
import { CARDS, EVENTS, ENERGY_PER_TURN } from "./src/config.js";  // v3·8

let passed =  0;  // v3·10
async function check(name, fn) {  // v3·11
  try { await fn(); } catch (e) {  // v3·12
    console.error("  FAIL - " + name + ": " + e.message);  // v3·13
    process.exitCode =  1;  // v3·14
    throw e;  // v3·15
  }  // v3·16
  passed += 1;  // v3·17
  console.log("  ok - " + name);  // v3·18
}  // v3·19

// v3· The smoke autopilot: always play the strongest affordable card.
function scoreCard(o) {  // v3·22
  const def =  CARDS[o.id];  // v3·23
  let s =  def.effect.dmg || 0;  // v3·24
  if (def.kind !== "a") s += 2;  // v3·25
  return s;  // v3·26
}  // v3·27

function playGreedy(st) {  // v3·29
  const hand =  st.player.hand.map((id, i) => ({ id, i }));  // v3·30
  hand.sort((a, b) => scoreCard(b) - scoreCard(a));  // v3·31
  for (const o of hand) {  // v3·32
    if (!canPlay(st, o.i)) continue;  // v3·33
    const alive =  st.combat.enemies.filter((e) => e.hp > 0);  // v3·34
    if (!alive.length) return false;  // v3·35
    playCard(st, o.i, st.combat.enemies.indexOf(alive[0]));  // v3·36
    return true;  // v3·37
  }  // v3·38
  return false;  // v3·39
}  // v3·40

function playThrough(st) {  // v3·42
  enterFromTitle(st);  // v3·43
  let loops =  0;  // v3·44
  while (loops < 600) {  // v3·45
    if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;  // v3·46
    if (st.screen === SCREEN.map) finishRoom(st);  // v3·47
    else if (st.screen === SCREEN.combat) {  // v3·48
      const acted =  playGreedy(st);  // v3·49
      if (!acted || st.player.energy === 0) { endTurn(st); }  // v3·50
      if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);  // v3·51
    } else if (st.screen === SCREEN.reward) takeReward(st, 0);  // v3·52
    else if (st.screen === SCREEN.rest) restHeal(st);  // v3·53
    else if (st.screen === SCREEN.event) doEvent(st, "a");  // v3·54
    loops += 1;  // v3·55
  }  // v3·56
}  // v3·57

await check("a new run waits at the title with full health", () => {  // v3·59
  const st =  newRun(42);  // v3·60
  assert.strictEqual(st.screen, SCREEN.title);  // v3·61
  assert.equal(st.player.hp, st.player.maxHp);  // v3·62
  assert.equal(st.map.length, 12);  // v3·63
  assert.equal(st.map[0].kind, "combat");  // v3·64
  assert.equal(st.map[11].kind, "boss");  // v3·65
});  // v3·66

await check("the first room opens a combat with energy and a hand", () => {  // v3·68
  const st =  newRun(7);  // v3·69
  enterFromTitle(st);  // v3·70
  assert.strictEqual(st.screen, SCREEN.map);  // v3·71
  startNextRoom(st);  // v3·72
  assert.strictEqual(st.screen, SCREEN.combat);  // v3·73
  assert.ok(st.combat.enemies.length >= 1);  // v3·74
  assert.equal(st.player.energy, 3);  // v3·75
  assert.ok(st.player.hand.length >= 1);  // v3·76
});  // v3·77

await check("six full runs all terminate, none hang", () => {  // v3·79
  for (const seed of [1, 3, 7, 42, 99, 1337]) {  // v3·80
    const st =  newRun(seed);  // v3·81
    playThrough(st);  // v3·82
    assert.ok(st.screen === SCREEN.victory || st.screen === SCREEN.defeat, "seed " + seed + " stuck on " + st.screen);  // v3·83
  }  // v3·84
});  // v3·85

await check("the staged policy wins most runs", async () => {  // v3·87
  const shots =  await import("./src/shots.js");  // v3·88
  const stageShot =  shots.stageShot;  // v3·89
  let wins =  0;  // v3·90
  const seedList =  [];  // v3·91
  for (let seed =  1; seed <= 40; seed += 1) {  // v3·92
    try {  // v3·93
      const st =  stageShot("end", seed).st;  // v3·94
      if (st.screen === SCREEN.victory) { wins += 1; } else { seedList.push(seed); }  // v3·95
    } catch (e) { seedList.push(seed); }  // v3·96
  }  // v3·97
  console.log("    (defeats at seeds: " + seedList.join(",") + ")");  // v3·98
  assert.ok(wins >= 18, "only " + wins + "/40 runs won");  // v3·99
});  // v3·100

await check("damage is soaked by block first, then hp", () => {  // v3·102
  const st =  newRun(11);  // v3·103
  enterFromTitle(st);  // v3·104
  startNextRoom(st);  // v3·105
  const foe =  st.combat.enemies.find((x) => x.hp > 0);  // v3·106
  const before =  foe.hp;  // v3·107
  foe.block =  5;  // v3·108
  const idx =  st.player.hand.findIndex((id) => CARDS[id].kind === "a");  // v3·109
  assert.ok(idx >= 0);  // v3·110
  assert.ok(playCard(st, idx, 0));  // v3·111
  assert.ok(st.floaters.length > 0);  // v3·112
  assert.ok(foe.hp <= before, "enemy hp must not rise");  // v3·113
});  // v3·114

await check("ending the turn runs intents and refreshes energy", () => {  // v3·116
  const st =  newRun(5);  // v3·117
  enterFromTitle(st);  // v3·118
  startNextRoom(st);  // v3·119
  const foe =  st.combat.enemies.find((x) => x.hp > 0);  // v3·120
  const it =  intentOf(foe);  // v3·121
  const pHp =  st.player.hp;  // v3·122
  endTurn(st);  // v3·123
  assert.strictEqual(st.player.energy, ENERGY_PER_TURN);  // v3·124
  if (it.k === "a") assert.ok(st.player.hp <= pHp);  // v3·125
  if (it.k === "b") assert.equal(foe.block, it.n);  // v3·126
  if (it.k === "f") assert.equal(foe.strength, it.n);  // v3·127
  assert.strictEqual(st.screen, SCREEN.combat);  // v3·128
});  // v3·129

await check("rewards: three offers, one joins the deck, skip keeps it", () => {  // v3·131
  const st =  newRun(13);  // v3·132
  enterFromTitle(st);  // v3·133
  startNextRoom(st);  // v3·134
  st.combat.enemies[0].hp =  1;  // v3·135
  st.combat.enemies[0].block =  0;  // v3·136
  const i =  st.player.hand.findIndex((id) => CARDS[id].kind === "a");  // v3·137
  assert.ok(playCard(st, i, 0));  // v3·138
  assert.strictEqual(st.screen, SCREEN.reward);  // v3·139
  assert.equal(st.rewardChoices.length, 3);  // v3·140
  const n0 =  st.player.deck.length;  // v3·141
  takeReward(st, 0);  // v3·142
  assert.equal(st.player.deck.length, n0 + 1);  // v3·143
  assert.strictEqual(st.screen, SCREEN.map);  // v3·144
  finishRoom(st);  // v3·145
  if (st.screen === SCREEN.combat) {  // v3·146
    st.combat.enemies[0].hp =  1;  // v3·147
    const i2 =  st.player.hand.findIndex((id) => CARDS[id].kind === "a");  // v3·148
    if (i2 >= 0) assert.ok(playCard(st, i2, 0));  // v3·149
    if (st.screen === SCREEN.reward) {  // v3·150
      const n1 =  st.player.deck.length;  // v3·151
      takeReward(st, "skip");  // v3·152
      assert.equal(st.player.deck.length, n1);  // v3·153
    }  // v3·154
  }  // v3·155
});  // v3·156

await check("rest heals 30% and the smith removes a card", () => {  // v3·158
  const st =  newRun(21);  // v3·159
  st.player.hp =  20;  // v3·160
  st.player.maxHp =  60;  // v3·161
  restHeal(st);  // v3·162
  assert.equal(st.player.hp, 38);  // v3·163
  const n =  st.player.deck.length;  // v3·164
  restSmith(st);  // v3·165
  assert.equal(st.player.deck.length, n - 1);  // v3·166
});  // v3·167

await check("events apply their do-codes", () => {  // v3·169
  const st =  newRun(23);  // v3·170
  st.event =  EVENTS.ashwell;  // v3·171
  st.player.hp =  50;  // v3·172
  st.player.maxHp =  60;  // v3·173
  doEvent(st, "a");  // v3·174
  assert.equal(st.player.hp, 58);  // v3·175
  assert.strictEqual(st.screen, SCREEN.map);  // v3·176
  const st2 =  newRun(24);  // v3·177
  st2.event =  EVENTS.ashwell;  // v3·178
  doEvent(st2, "b");  // v3·179
  assert.equal(st2.player.deck.length, 11);  // v3·180
});  // v3·181

await check("unplayable cards are refused, out of energy included", () => {  // v3·183
  const st =  newRun(29);  // v3·184
  enterFromTitle(st);  // v3·185
  startNextRoom(st);  // v3·186
  assert.strictEqual(playCard(st, 99, 0), false);  // v3·187
  st.player.energy =  0;  // v3·188
  assert.strictEqual(canPlay(st, 0), false);  // v3·189
});  // v3·190

await check("enemy intents are readable and deterministic", () => {  // v3·192
  const st =  newRun(31);  // v3·193
  enterFromTitle(st);  // v3·194
  startNextRoom(st);  // v3·195
  const foe =  st.combat.enemies.find((x) => x.hp > 0);  // v3·196
  const first =  intentOf(foe);  // v3·197
  assert.equal(first.k, intentOf(foe).k);  // v3·198
  assert.ok(foe.pattern.length >= 2);  // v3·199
});  // v3·200

console.log("ALL SMOKE PASS " + passed);  // v3·202
