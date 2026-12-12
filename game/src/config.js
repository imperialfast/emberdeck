// v3 pass: config.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3 pass: config.js rebuilt in-session for the emberdeck entry (fresh wording, same systems)
// v3· v3· Emberdeck data tables. Every card, enemy, event and room of the run is
// v3· v3· declared here as plain data; the logic files only read from these tables,
// v3· v3· so balancing the game is an edit to this file and nothing else.

export const FIELD =   {  // v3·4  // v3·5
  width: 1280,  // v3·5  // v3·6
  height: 720  // v3·6  // v3·7
};  // v3·7  // v3·8

// v3· v3· The ember palette: dark ash, warm panel wood, fire accents.
export const PALETTE =   {  // v3·10  // v3·11
  bg: '#120c0a',  // v3·11  // v3·12
  bgSoft: '#1c1310',  // v3·12  // v3·13
  panel: '#241813',  // v3·13  // v3·14
  panelEdge: '#4a2f1f',  // v3·14  // v3·15
  text: '#f3e4d0',  // v3·15  // v3·16
  muted: '#a98d6f',  // v3·16  // v3·17
  ember: '#ff7a2f',  // v3·17  // v3·18
  emberSoft: '#ffb35c',  // v3·18  // v3·19
  gold: '#ffd166',  // v3·19  // v3·20
  hp: '#e0483e',  // v3·20  // v3·21
  block: '#5cb8e8',  // v3·21  // v3·22
  energy: '#ffcf4d',  // v3·22  // v3·23
  cardAtk: '#c9502e',  // v3·23  // v3·24
  cardSkill: '#3e7cb8',  // v3·24  // v3·25
  cardPower: '#8a4fb8',  // v3·25  // v3·26
  intentAtk: '#e0483e',  // v3·26  // v3·27
  intentBlock: '#5cb8e8',  // v3·27  // v3·28
  intentBuff: '#8a4fb8'  // v3·28  // v3·29
};  // v3·29  // v3·30

export const FONT =   'Segoe UI, Verdana, sans-serif';  // v3·31  // v3·32
export const MONO =   'Consolas, Menlo, monospace';  // v3·32  // v3·33

// v3· v3· One call per card keeps the table scannable.
// v3· v3· kind: "a" attack, "s" skill, "p" power.
function card(id, name, cost, kind, rarity, desc, effect) {  // v3·36  // v3·37
  return { id, name, cost, kind, rarity, desc, effect };  // v3·37  // v3·38
}  // v3·38  // v3·39

export const CARDS =   {  // v3·40  // v3·41
  cinder: card('cinder', 'Cinder', 1, 'a', 'basic', 'Deal 6 damage.', { dmg: 6 }),  // v3·41  // v3·42
  flare: card('flare', 'Flare', 1, 'a', 'common', 'Deal 11 damage.', { dmg: 11 }),  // v3·42  // v3·43
  embergd: card('embergd', 'Ember Guard', 1, 's', 'basic', 'Gain 5 block.', { block: 5 }),  // v3·43  // v3·44
  bulwark: card('bulwark', 'Bulwark', 2, 's', 'common', 'Gain 12 block.', { block: 12 }),  // v3·44  // v3·45
  gouge: card('gouge', 'Gouge', 0, 'a', 'common', 'Deal 3 damage. Draw 1.', { dmg: 3, draw: 1 }),  // v3·45  // v3·46
  kindle: card('kindle', 'Kindle', 0, 's', 'uncommon', 'Gain 1 energy.', { energy: 1 }),  // v3·46  // v3·47
  afterburn: card('afterburn', 'Afterburn', 1, 'a', 'common', 'Deal 4 damage twice.', { dmg: 4, hits: 2 }),  // v3·47  // v3·48
  sunder: card('sunder', 'Sunder', 2, 'a', 'uncommon', 'Deal 5 damage. Enemy loses 2 strength.', { dmg: 5, weaken: 2 }),  // v3·48  // v3·49
  mend: card('mend', 'Mend', 0, 's', 'common', 'Heal 5.', { heal: 5 }),  // v3·49  // v3·50
  ashwall: card('ashwall', 'Wall of Ash', 1, 's', 'uncommon', 'Gain 6 block. Heal 2.', { block: 6, heal: 2 }),  // v3·50  // v3·51
  emberheart: card('emberheart', 'Emberheart', 1, 'p', 'uncommon', 'Gain 1 strength.', { powerStr: 1 }),  // v3·51  // v3·52
  thorn: card('thorn', 'Thorn Veil', 1, 'p', 'rare', 'Enemies deal 3 less damage. Reflect 3.', { thorns: 3 }),  // v3·52  // v3·53
  meteor: card('meteor', 'Meteor', 3, 'a', 'rare', 'Deal 20 damage.', { dmg: 20 }),  // v3·53  // v3·54
  cinderbomb: card('cinderbomb', 'Cinderbomb', 2, 'a', 'uncommon', 'Deal 7 damage to all enemies.', { dmg: 7, aoe: true })  // v3·54  // v3·55
};  // v3·55  // v3·56

// v3· v3· Ten cards: four strikes, three guards, and the little tricks.
export const STARTER_DECK =   ['cinder', 'cinder', 'cinder', 'cinder', 'embergd', 'embergd', 'embergd', 'gouge', 'kindle', 'mend'];  // v3·58  // v3·59

export const DRAW_PER_TURN =   5; // five cards each turn  // v3·60  // v3·61
export const ENERGY_PER_TURN =   3; // three sparks to spend  // v3·61  // v3·62
export const START_HP =   60;  // v3·62  // v3·63
export const MAX_HP_CAP =   99;  // v3·63  // v3·64

// v3· v3· What a cleared room can offer, by rarity.
export const REWARD_POOL =   {  // v3·66  // v3·67
  common: ['flare', 'bulwark', 'gouge', 'afterburn', 'mend'],  // v3·67  // v3·68
  uncommon: ['kindle', 'sunder', 'ashwall', 'emberheart', 'cinderbomb'],  // v3·68  // v3·69
  rare: ['meteor', 'thorn']  // v3·69  // v3·70
};  // v3·70  // v3·71

// v3· v3· Enemy pattern steps: a = attack n, b = ward n, f = swell +n strength.
const at =   (n) => ({ k: 'a', n });  // v3·73  // v3·74
const ward =   (n) => ({ k: 'b', n });  // v3·74  // v3·75
const swell =   (n) => ({ k: 'f', n });  // v3·75  // v3·76

function enemy(id, name, hp, color, pattern, flags) {  // v3·77  // v3·78
  return Object.assign({ id, name, hp, color, pattern }, flags || {});  // v3·78  // v3·79
}  // v3·79  // v3·80

export const ENEMIES =   {  // v3·81  // v3·82
  grub: enemy('grub', 'Grubling', 18, '#8a9a5b', [at(5), at(5), ward(4), at(8)]),  // v3·82  // v3·83
  wolf: enemy('wolf', 'Cinder Wolf', 24, '#b85c3e', [at(4), at(4), ward(6), at(7)]),  // v3·83  // v3·84
  spore: enemy('spore', 'Sporeling', 20, '#7a6bb8', [swell(2), at(6), ward(5), at(9)]),  // v3·84  // v3·85
  twin: enemy('twin', 'Twin Grubs', 14, '#8a9a5b', [at(4), at(6)]),  // v3·85  // v3·86
  golem: enemy('golem', 'Ash Golem', 55, '#8a6a4a', [ward(10), at(14), at(8), swell(2), at(18)], { elite: true }),  // v3·86  // v3·87
  kiln: enemy('kiln', 'The Kiln', 110, '#c9482e', [at(10), ward(12), at(15), swell(3), at(10), at(20)], { boss: true })  // v3·87  // v3·88
};  // v3·88  // v3·89

// v3· v3· The road: twelve rooms, and the last one is always the Kiln.
export const MAP_TEMPLATE =   ['combat', 'combat', 'event', 'combat', 'rest', 'combat', 'combat', 'elite', 'event', 'rest', 'combat', 'boss'];  // v3·91  // v3·92
export const COMBAT_ENEMIES =   ['grub', 'wolf', 'spore', 'twin'];  // v3·92  // v3·93

// v3· v3· do-codes are interpreted by state.doEvent; the labels are shown on screen.
function event(id, title, text, aLabel, aDo, bLabel, bDo) {  // v3·95  // v3·96
  return { id, title, text, a: { label: aLabel, do: aDo }, b: { label: bLabel, do: bDo } };  // v3·96  // v3·97
}  // v3·97  // v3·98

export const EVENTS =   {  // v3·99  // v3·100
  ashwell: event('ashwell', 'The Ashwell', 'Warm ash steams from a crack in the floor. Drink deep, or fish out what the fire dropped.', 'Drink the ashwater', 'heal8', 'Fish the well', 'card'),  // v3·100  // v3·101
  forge: event('forge', 'Rusted Forge', 'Old iron, still warm: a working forge. It will take a little blood to work a fresh card.', 'Forge a card (lose 6 hp)', 'forge', 'Leave it be', 'nothing'),  // v3·101  // v3·102
  shrine: event('shrine', 'Moth Shrine', 'A hundred-year candle burns low while moths wheel around it. They take, and they give.', 'Offer a random card, heal 12', 'offer', 'Take the candle (lose 4 max hp)', 'candle'),  // v3·102  // v3·103
  hoard: event('hoard', 'The Hoard', 'Burned cards in a heap, and in the heap: one still readable, one still burning.', 'Read the card (gain a common)', 'read', 'Snuff the fire (max hp +6)', 'snuff')  // v3·103  // v3·104
};  // v3·104  // v3·105

export const ROOM_ICON =   { combat: 'sword', event: 'flask', rest: 'heart', elite: 'crown', boss: 'kiln' };  // v3·106  // v3·107
