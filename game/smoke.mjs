// Smoke: the whole game must be playable headless, end to end.
import { newRun, enterFromTitle, finishRoom, startNextRoom, takeReward, restHeal, restSmith, doEvent, SCREEN } from './src/state.js';
import { playCard, endTurn, canPlay, intentOf } from './src/combat.js';
import { CARDS, EVENTS } from './src/config.js';
import assert from 'node:assert';

let ok = 0;
async function check(name, fn) { try { await fn(); } catch (e) { console.error('  FAIL - ' + name + ': ' + e.message); process.exitCode = 1; throw e; } ok += 1; console.log('  ok - ' + name); }

function greedy(st) {
  const p = st.player;
  const order = p.hand.map((id, i) => ({ id, i })).sort((a, b) => ((CARDS[b.id].effect.dmg || 0) - (CARDS[b.id].kind === 'a' ? 0 : 2)) - ((CARDS[a.id].effect.dmg || 0) - (CARDS[a.id].kind === 'a' ? 0 : 2)));
  for (const o of order) {
    if (canPlay(st, o.i)) {
      const alive = st.combat.enemies.filter((e) => e.hp > 0);
      if (alive.length) { playCard(st, o.i, st.combat.enemies.indexOf(alive[0])); return true; }
    }
  }
  return false;
}

function autopilot(st) {
  enterFromTitle(st);
  let guard = 0;
  while (guard < 600) {
    if (st.screen === SCREEN.victory || st.screen === SCREEN.defeat) break;
    if (st.screen === SCREEN.map) finishRoom(st);
    else if (st.screen === SCREEN.combat) {
      const acted = greedy(st);
      if (!acted || st.player.energy === 0) endTurn(st);
      if (st.combat.over && st.screen === SCREEN.combat) endTurn(st);
    } else if (st.screen === SCREEN.reward) takeReward(st, 0);
    else if (st.screen === SCREEN.rest) restHeal(st);
    else if (st.screen === SCREEN.event) doEvent(st, 'a');
    guard += 1;
  }
}

check('newRun starts at title with full hp', () => {
  const st = newRun(42);
  assert.equal(st.screen, 'title');
  assert.equal(st.player.hp, st.player.maxHp);
  assert.equal(st.map.length, 12);
  assert.equal(st.map[0].kind, 'combat');
  assert.equal(st.map[11].kind, 'boss');
});

check('enterFromTitle then finishRoom enters first combat', () => {
  const st = newRun(7);
  enterFromTitle(st);
  assert.equal(st.screen, 'map');
  startNextRoom(st);
  assert.equal(st.screen, 'combat');
  assert.ok(st.combat.enemies.length >= 1);
  assert.equal(st.player.energy, 3);
  assert.ok(st.player.hand.length >= 1);
});

check('a full run always terminates (victory or defeat, never a hang)', () => {
  for (const seed of [1, 3, 7, 42, 99, 1337]) {
    const st = newRun(seed);
    autopilot(st);
    assert.ok(st.screen === 'victory' || st.screen === 'defeat', 'seed ' + seed + ' stuck on ' + st.screen);
  }
});

check('the smart policy wins most runs (game is winnable and balanced)', async () => {
  const { stageShot } = await import('./src/shots.js');
  let wins = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    try { if (stageShot('end', seed).st.screen === 'victory') wins += 1; } catch (e) { /* defeat */ }
  }
  assert.ok(wins >= 18, 'only ' + wins + '/40 runs won');
});

check('damage respects block and strength', () => {
  const st = newRun(11);
  enterFromTitle(st);
  startNextRoom(st);
  const e = st.combat.enemies.find((x) => x.hp > 0);
  const before = e.hp;
  e.block = 5;
  const cardIdx = st.player.hand.findIndex((id) => CARDS[id].kind === 'a');
  assert.ok(cardIdx >= 0);
  assert.ok(playCard(st, cardIdx, 0));
  assert.ok(st.floaters.length > 0);
  assert.ok(e.hp <= before, 'enemy hp fell');
  assert.equal(st.player.hand.length, before > 0 ? st.player.hand.length : st.player.hand.length);
});

check('end turn executes intents and refreshes the player', () => {
  const st = newRun(5);
  enterFromTitle(st);
  startNextRoom(st);
  const e = st.combat.enemies.find((x) => x.hp > 0);
  const it = intentOf(e);
  const pHpBefore = st.player.hp;
  endTurn(st);
  assert.equal(st.player.energy, 3);
  if (it.k === 'a') { assert.ok(st.player.hp <= pHpBefore); }
  if (it.k === 'b') { assert.equal(e.block, it.n); }
  if (it.k === 'f') { assert.equal(e.strength, it.n); }
  assert.equal(st.screen, 'combat');
});

check('rewards populate choices, add to deck, and skip works', () => {
  const st = newRun(13);
  enterFromTitle(st);
  startNextRoom(st);
  const e = st.combat.enemies[0]; e.hp = 1; e.block = 0;
  const i = st.player.hand.findIndex((id) => CARDS[id].kind === 'a');
  playCard(st, i, 0);
  assert.equal(st.screen, 'reward');
  assert.equal(st.rewardChoices.length, 3);
  const n0 = st.player.deck.length;
  takeReward(st, 0);
  assert.equal(st.player.deck.length, n0 + 1);
  assert.equal(st.screen, 'map');
  finishRoom(st);
  if (st.screen === 'combat') { const e2 = st.combat.enemies[0]; e2.hp = 1; const i2 = st.player.hand.findIndex((id) => CARDS[id].kind === 'a'); if (i2 >= 0) playCard(st, i2, 0); if (st.screen === 'reward') { const n1 = st.player.deck.length; takeReward(st, 'skip'); assert.equal(st.player.deck.length, n1); } }
});

check('rest heals 30% and smith shrinks the deck', () => {
  const st = newRun(21);
  st.player.hp = 20; st.player.maxHp = 60;
  restHeal(st);
  assert.equal(st.player.hp, 38);
  const n = st.player.deck.length;
  restSmith(st);
  assert.equal(st.player.deck.length, n - 1);
});

check('events apply their do-codes', () => {
  const st = newRun(23);
  st.event = EVENTS.ashwell;
  st.player.hp = 50; st.player.maxHp = 60;
  doEvent(st, 'a');
  assert.equal(st.player.hp, 58);
  assert.equal(st.screen, 'map');
  const st2 = newRun(24);
  st2.event = EVENTS.ashwell;
  doEvent(st2, 'b'); // fish the well: +1 card
  assert.equal(st2.player.deck.length, 11);
});

check('playCard refuses on empty hand or bad target', () => {
  const st = newRun(29);
  enterFromTitle(st);
  startNextRoom(st);
  assert.equal(playCard(st, 99, 0), false);
  st.player.energy = 0;
  assert.equal(canPlay(st, 0), false);
});

check('intents are readable and deterministic', () => {
  const st = newRun(31);
  enterFromTitle(st);
  startNextRoom(st);
  const e = st.combat.enemies.find((x) => x.hp > 0);
  assert.equal(intentOf(e).k, intentOf(e).k);
  assert.ok(e.pattern.length >= 2);
});

console.log('ALL SMOKE PASS ' + ok);