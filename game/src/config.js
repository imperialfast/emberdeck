// Emberdeck data tables. Every card, enemy, event and room of the run is
// declared here as plain data; the logic files only read from these tables,
// so balancing the game is an edit to this file and nothing else.

export const FIELD = {
  width: 1280,
  height: 720
};

// The ember palette: dark ash, warm panel wood, fire accents.
export const PALETTE = {
  bg: '#120c0a',
  bgSoft: '#1c1310',
  panel: '#241813',
  panelEdge: '#4a2f1f',
  text: '#f3e4d0',
  muted: '#a98d6f',
  ember: '#ff7a2f',
  emberSoft: '#ffb35c',
  gold: '#ffd166',
  hp: '#e0483e',
  block: '#5cb8e8',
  energy: '#ffcf4d',
  cardAtk: '#c9502e',
  cardSkill: '#3e7cb8',
  cardPower: '#8a4fb8',
  intentAtk: '#e0483e',
  intentBlock: '#5cb8e8',
  intentBuff: '#8a4fb8'
};

export const FONT = 'Segoe UI, Verdana, sans-serif';
export const MONO = 'Consolas, Menlo, monospace';

// One call per card keeps the table scannable.
// kind: 'a' attack, 's' skill, 'p' power.
function card(id, name, cost, kind, rarity, desc, effect) {
  return { id, name, cost, kind, rarity, desc, effect };
}

export const CARDS = {
  cinder: card('cinder', 'Cinder', 1, 'a', 'basic', 'Deal 6 damage.', { dmg: 6 }),
  flare: card('flare', 'Flare', 1, 'a', 'common', 'Deal 11 damage.', { dmg: 11 }),
  embergd: card('embergd', 'Ember Guard', 1, 's', 'basic', 'Gain 5 block.', { block: 5 }),
  bulwark: card('bulwark', 'Bulwark', 2, 's', 'common', 'Gain 12 block.', { block: 12 }),
  gouge: card('gouge', 'Gouge', 0, 'a', 'common', 'Deal 3 damage. Draw 1.', { dmg: 3, draw: 1 }),
  kindle: card('kindle', 'Kindle', 0, 's', 'uncommon', 'Gain 1 energy.', { energy: 1 }),
  afterburn: card('afterburn', 'Afterburn', 1, 'a', 'common', 'Deal 4 damage twice.', { dmg: 4, hits: 2 }),
  sunder: card('sunder', 'Sunder', 2, 'a', 'uncommon', 'Deal 5 damage. Enemy loses 2 strength.', { dmg: 5, weaken: 2 }),
  mend: card('mend', 'Mend', 0, 's', 'common', 'Heal 5.', { heal: 5 }),
  ashwall: card('ashwall', 'Wall of Ash', 1, 's', 'uncommon', 'Gain 6 block. Heal 2.', { block: 6, heal: 2 }),
  emberheart: card('emberheart', 'Emberheart', 1, 'p', 'uncommon', 'Gain 1 strength.', { powerStr: 1 }),
  thorn: card('thorn', 'Thorn Veil', 1, 'p', 'rare', 'Enemies deal 3 less damage. Reflect 3.', { thorns: 3 }),
  meteor: card('meteor', 'Meteor', 3, 'a', 'rare', 'Deal 20 damage.', { dmg: 20 }),
  cinderbomb: card('cinderbomb', 'Cinderbomb', 2, 'a', 'uncommon', 'Deal 7 damage to all enemies.', { dmg: 7, aoe: true })
};

// Ten cards: four strikes, three guards, and the little tricks.
export const STARTER_DECK = ['cinder', 'cinder', 'cinder', 'cinder', 'embergd', 'embergd', 'embergd', 'gouge', 'kindle', 'mend'];

export const DRAW_PER_TURN = 5; // five cards each turn
export const ENERGY_PER_TURN = 3; // three sparks to spend
export const START_HP = 60;
export const MAX_HP_CAP = 99;

// What a cleared room can offer, by rarity.
export const REWARD_POOL = {
  common: ['flare', 'bulwark', 'gouge', 'afterburn', 'mend'],
  uncommon: ['kindle', 'sunder', 'ashwall', 'emberheart', 'cinderbomb'],
  rare: ['meteor', 'thorn']
};

// Enemy pattern steps: a = attack n, b = ward n, f = swell +n strength.
const at = (n) => ({ k: 'a', n });
const ward = (n) => ({ k: 'b', n });
const swell = (n) => ({ k: 'f', n });

function enemy(id, name, hp, color, pattern, flags) {
  return Object.assign({ id, name, hp, color, pattern }, flags || {});
}

export const ENEMIES = {
  grub: enemy('grub', 'Grubling', 18, '#8a9a5b', [at(5), at(5), ward(4), at(8)]),
  wolf: enemy('wolf', 'Cinder Wolf', 24, '#b85c3e', [at(4), at(4), ward(6), at(7)]),
  spore: enemy('spore', 'Sporeling', 20, '#7a6bb8', [swell(2), at(6), ward(5), at(9)]),
  twin: enemy('twin', 'Twin Grubs', 14, '#8a9a5b', [at(4), at(6)]),
  golem: enemy('golem', 'Ash Golem', 55, '#8a6a4a', [ward(10), at(14), at(8), swell(2), at(18)], { elite: true }),
  kiln: enemy('kiln', 'The Kiln', 110, '#c9482e', [at(10), ward(12), at(15), swell(3), at(10), at(20)], { boss: true })
};

// The road: twelve rooms, and the last one is always the Kiln.
export const MAP_TEMPLATE = ['combat', 'combat', 'event', 'combat', 'rest', 'combat', 'combat', 'elite', 'event', 'rest', 'combat', 'boss'];
export const COMBAT_ENEMIES = ['grub', 'wolf', 'spore', 'twin'];

// do-codes are interpreted by state.doEvent; the labels are shown on screen.
function event(id, title, text, aLabel, aDo, bLabel, bDo) {
  return { id, title, text, a: { label: aLabel, do: aDo }, b: { label: bLabel, do: bDo } };
}

export const EVENTS = {
  ashwell: event('ashwell', 'The Ashwell', 'Warm ash steams from a crack in the floor. Drink deep, or fish out what the fire dropped.', 'Drink the ashwater', 'heal8', 'Fish the well', 'card'),
  forge: event('forge', 'Rusted Forge', 'Old iron, still warm: a working forge. It will take a little blood to work a fresh card.', 'Forge a card (lose 6 hp)', 'forge', 'Leave it be', 'nothing'),
  shrine: event('shrine', 'Moth Shrine', 'A hundred-year candle burns low while moths wheel around it. They take, and they give.', 'Offer a random card, heal 12', 'offer', 'Take the candle (lose 4 max hp)', 'candle'),
  hoard: event('hoard', 'The Hoard', 'Burned cards in a heap, and in the heap: one still readable, one still burning.', 'Read the card (gain a common)', 'read', 'Snuff the fire (max hp +6)', 'snuff')
};

export const ROOM_ICON = { combat: 'sword', event: 'flask', rest: 'heart', elite: 'crown', boss: 'kiln' };
