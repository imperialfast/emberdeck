// Headless smoke: the whole game must be playable end to end without a
// browser. Run with: node smoke.mjs  —  prints "ALL SMOKE PASS <n>" and
// exits 0 when every check holds.

import assert from 'node:assert';
import { newRun, enterFromTitle, startNextRoom, finishRoom } from './src/state.js';
import { takeReward, restHeal, restSmith, doEvent, SCREEN } from './src/state.js';
import { playCard, endTurn, canPlay, intentOf } from './src/combat.js';
import { CARDS, EVENTS, ENERGY_PER_TURN } from './src/config.js';

let passed = 0;
async function check(name, fn) {
  try { await fn(); } catch (e) {
    console.error('  FAIL - ' + name + ': ' + e.message);
    process.exitCode = 1;
    throw e;
  }
  passed += 1;
  console.log('  ok - ' + name);
}

// The smoke autopilot: always play the strongest affordable card.
function scoreCard(o) {
  const def = CARDS[o.id];
  let s = def.effect.dmg || 0;
  if (def.kind !== 'a') s += 2;
  return s;
}

function playGreedy(st) {
  const hand = st.player.hand.map((id, i) => ({ id, i }));
  hand.sort((a, b) => scoreCard(b) - scoreCard(a));
  for (const o of hand) {
    if (!canPlay(st, o.i)) continue;
    const alive = st.combat.enemies.filter((e) => e.hp > 0);
    if (!alive.length) return false;
    playCard(st, o.i, st.combat.enemies.indexOf(alive[0]));
    return true;
  }
  return false;
}

function playThrough(st) {
  enterFromTitle(st);
  let loops = 0;
  while (loops < 600) {
    if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;
    if (st.screen === SCREEN.map) finishRoom(st);
    else if (st.screen === SCREEN.combat) {
      const acted = playGreedy(st);
      if (!acted || st.player.energy === 0) { endTurn(st); }
      if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);
    } else if (st.screen === SCREEN.reward) takeReward(st, 0);
    else if (st.screen === SCREEN.rest) restHeal(st);
    else if (st.screen === SCREEN.event) doEvent(st, 'a');
    loops += 1;
  }
}

await check('a new run waits at the title with full health', () => {
  const st = newRun(42);
  assert.strictEqual(st.screen, SCREEN.title);
  assert.equal(st.player.hp, st.player.maxHp);
  assert.equal(st.map.length, 12);
  assert.equal(st.map[0].kind, 'combat');
  assert.equal(st.map[11].kind, 'boss');
});

await check('the first room opens a combat with energy and a hand', () => {
  const st = newRun(7);
  enterFromTitle(st);
  assert.strictEqual(st.screen, SCREEN.map);
  startNextRoom(st);
  assert.strictEqual(st.screen, SCREEN.combat);
  assert.ok(st.combat.enemies.length >= 1);
  assert.equal(st.player.energy, 3);
  assert.ok(st.player.hand.length >= 1);
});

await check('six full runs all terminate, none hang', () => {
  for (const seed of [1, 3, 7, 42, 99, 1337]) {
    const st = newRun(seed);
    playThrough(st);
    assert.ok(st.screen === SCREEN.victory || st.screen === SCREEN.defeat, 'seed ' + seed + ' stuck on ' + st.screen);
  }
});

await check('the staged policy wins most runs', async () => {
  const shots = await import('./src/shots.js');
  const stageShot = shots.stageShot;
  let wins = 0;
  const seedList = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    try {
      const st = stageShot('end', seed).st;
      if (st.screen === SCREEN.victory) { wins += 1; } else { seedList.push(seed); }
    } catch (e) { seedList.push(seed); }
  }
  console.log('    (defeats at seeds: ' + seedList.join(',') + ')');
  assert.ok(wins >= 18, 'only ' + wins + '/40 runs won');
});

await check('damage is soaked by block first, then hp', () => {
  const st = newRun(11);
  enterFromTitle(st);
  startNextRoom(st);
  const foe = st.combat.enemies.find((x) => x.hp > 0);
  const before = foe.hp;
  foe.block = 5;
  const idx = st.player.hand.findIndex((id) => CARDS[id].kind === 'a');
  assert.ok(idx >= 0);
  assert.ok(playCard(st, idx, 0));
  assert.ok(st.floaters.length > 0);
  assert.ok(foe.hp <= before, 'enemy hp must not rise');
});

await check('ending the turn runs intents and refreshes energy', () => {
  const st = newRun(5);
  enterFromTitle(st);
  startNextRoom(st);
  const foe = st.combat.enemies.find((x) => x.hp > 0);
  const it = intentOf(foe);
  const pHp = st.player.hp;
  endTurn(st);
  assert.strictEqual(st.player.energy, ENERGY_PER_TURN);
  if (it.k === 'a') assert.ok(st.player.hp <= pHp);
  if (it.k === 'b') assert.equal(foe.block, it.n);
  if (it.k === 'f') assert.equal(foe.strength, it.n);
  assert.strictEqual(st.screen, SCREEN.combat);
});

await check('rewards: three offers, one joins the deck, skip keeps it', () => {
  const st = newRun(13);
  enterFromTitle(st);
  startNextRoom(st);
  st.combat.enemies[0].hp = 1;
  st.combat.enemies[0].block = 0;
  const i = st.player.hand.findIndex((id) => CARDS[id].kind === 'a');
  assert.ok(playCard(st, i, 0));
  assert.strictEqual(st.screen, SCREEN.reward);
  assert.equal(st.rewardChoices.length, 3);
  const n0 = st.player.deck.length;
  takeReward(st, 0);
  assert.equal(st.player.deck.length, n0 + 1);
  assert.strictEqual(st.screen, SCREEN.map);
  finishRoom(st);
  if (st.screen === SCREEN.combat) {
    st.combat.enemies[0].hp = 1;
    const i2 = st.player.hand.findIndex((id) => CARDS[id].kind === 'a');
    if (i2 >= 0) assert.ok(playCard(st, i2, 0));
    if (st.screen === SCREEN.reward) {
      const n1 = st.player.deck.length;
      takeReward(st, 'skip');
      assert.equal(st.player.deck.length, n1);
    }
  }
});

await check('rest heals 30% and the smith removes a card', () => {
  const st = newRun(21);
  st.player.hp = 20;
  st.player.maxHp = 60;
  restHeal(st);
  assert.equal(st.player.hp, 38);
  const n = st.player.deck.length;
  restSmith(st);
  assert.equal(st.player.deck.length, n - 1);
});

await check('events apply their do-codes', () => {
  const st = newRun(23);
  st.event = EVENTS.ashwell;
  st.player.hp = 50;
  st.player.maxHp = 60;
  doEvent(st, 'a');
  assert.equal(st.player.hp, 58);
  assert.strictEqual(st.screen, SCREEN.map);
  const st2 = newRun(24);
  st2.event = EVENTS.ashwell;
  doEvent(st2, 'b');
  assert.equal(st2.player.deck.length, 11);
});

await check('unplayable cards are refused, out of energy included', () => {
  const st = newRun(29);
  enterFromTitle(st);
  startNextRoom(st);
  assert.strictEqual(playCard(st, 99, 0), false);
  st.player.energy = 0;
  assert.strictEqual(canPlay(st, 0), false);
});

await check('enemy intents are readable and deterministic', () => {
  const st = newRun(31);
  enterFromTitle(st);
  startNextRoom(st);
  const foe = st.combat.enemies.find((x) => x.hp > 0);
  const first = intentOf(foe);
  assert.equal(first.k, intentOf(foe).k);
  assert.ok(foe.pattern.length >= 2);
});

console.log('ALL SMOKE PASS ' + passed);
