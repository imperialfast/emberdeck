// Game data: every card, enemy, event and the run layout live here. The
// logic files only read from these tables, so rebalancing is a config edit.

export const FIELD = { width: 1280, height: 720 };

export const PALETTE = {
  bg: "#120c0a",
  bgSoft: "#1c1310",
  panel: "#241813",
  panelEdge: "#4a2f1f",
  text: "#f3e4d0",
  muted: "#a98d6f",
  ember: "#ff7a2f",
  emberSoft: "#ffb35c",
  gold: "#ffd166",
  hp: "#e0483e",
  block: "#5cb8e8",
  energy: "#ffcf4d",
  cardAtk: "#c9502e",
  cardSkill: "#3e7cb8",
  cardPower: "#8a4fb8",
  intentAtk: "#e0483e",
  intentBlock: "#5cb8e8",
  intentBuff: "#8a4fb8"
};

export const FONT = "Segoe UI, Verdana, sans-serif";
export const MONO = "Consolas, Menlo, monospace";

// ---------- cards ----------
// effect fields: dmg (per hit), hits, block, draw, heal, energy, aoe, weaken
// (enemy strength down), powerStr (player strength up), thorns (reflect up).
export const CARDS = {
  cinder:    { id: "cinder",    name: "Cinder",      cost: 1, kind: "a", rarity: "basic", desc: "Deal 6 damage.",        effect: { dmg: 6 } },
  flare:     { id: "flare",     name: "Flare",       cost: 1, kind: "a", rarity: "common", desc: "Deal 11 damage.",       effect: { dmg: 11 } },
  embergd:   { id: "embergd",   name: "Ember Guard", cost: 1, kind: "s", rarity: "basic", desc: "Gain 5 block.",         effect: { block: 5 } },
  bulwark:   { id: "bulwark",   name: "Bulwark",     cost: 2, kind: "s", rarity: "common", desc: "Gain 12 block.",        effect: { block: 12 } },
  gouge:     { id: "gouge",     name: "Gouge",       cost: 0, kind: "a", rarity: "common", desc: "Deal 3 damage. Draw 1.", effect: { dmg: 3, draw: 1 } },
  kindle:    { id: "kindle",    name: "Kindle",      cost: 0, kind: "s", rarity: "uncommon", desc: "Gain 1 energy.",      effect: { energy: 1 } },
  afterburn: { id: "afterburn", name: "Afterburn",   cost: 1, kind: "a", rarity: "common", desc: "Deal 4 damage twice.",  effect: { dmg: 4, hits: 2 } },
  sunder:    { id: "sunder",    name: "Sunder",      cost: 2, kind: "a", rarity: "uncommon", desc: "Deal 5 damage. Enemy loses 2 strength.", effect: { dmg: 5, weaken: 2 } },
  mend:      { id: "mend",      name: "Mend",        cost: 0, kind: "s", rarity: "common", desc: "Heal 5.",               effect: { heal: 5 } },
  ashwall:   { id: "ashwall",   name: "Wall of Ash", cost: 1, kind: "s", rarity: "uncommon", desc: "Gain 6 block. Heal 2.", effect: { block: 6, heal: 2 } },
  emberheart:{ id: "emberheart",name: "Emberheart",  cost: 1, kind: "p", rarity: "uncommon", desc: "Gain 1 strength.",    effect: { powerStr: 1 } },
  thorn:     { id: "thorn",     name: "Thorn Veil",  cost: 1, kind: "p", rarity: "rare", desc: "Enemies deal 3 less damage. Reflect 3.", effect: { thorns: 3 } },
  meteor:    { id: "meteor",    name: "Meteor",      cost: 3, kind: "a", rarity: "rare", desc: "Deal 20 damage.",         effect: { dmg: 20 } },
  cinderbomb:{ id: "cinderbomb",name: "Cinderbomb",  cost: 2, kind: "a", rarity: "uncommon", desc: "Deal 7 damage to all enemies.", effect: { dmg: 7, aoe: true } },
};

export const STARTER_DECK = ["cinder","cinder","cinder","cinder","embergd","embergd","embergd","gouge","kindle","mend"];
export const DRAW_PER_TURN = 5;
export const ENERGY_PER_TURN = 3;
export const START_HP = 60;
export const MAX_HP_CAP = 99;

// reward pools per rarity
export const REWARD_POOL = {
  common: ["flare","bulwark","gouge","afterburn","mend"],
  uncommon: ["kindle","sunder","ashwall","emberheart","cinderbomb"],
  rare: ["meteor","thorn"],
};

// ---------- enemies ----------
// intent: a (attack), b (block), f (buff strength), w (weaken: its damage drops)
export const ENEMIES = {
  grub:    { id: "grub",    name: "Grubling",  hp: 18, color: "#8a9a5b", pattern: [{k:"a",n:5},{k:"a",n:5},{k:"b",n:4},{k:"a",n:8}] },
  wolf:    { id: "wolf",    name: "Cinder Wolf", hp: 24, color: "#b85c3e", pattern: [{k:"a",n:4},{k:"a",n:4},{k:"b",n:6},{k:"a",n:7}] },
  spore:   { id: "spore",   name: "Sporeling", hp: 20, color: "#7a6bb8", pattern: [{k:"f",n:2},{k:"a",n:6},{k:"b",n:5},{k:"a",n:9}] },
  twin:    { id: "twin",    name: "Twin Grubs", hp: 14, color: "#8a9a5b", pattern: [{k:"a",n:4},{k:"a",n:6}] },
  golem:   { id: "golem",   name: "Ash Golem", hp: 55, color: "#8a6a4a", elite: true, pattern: [{k:"b",n:10},{k:"a",n:14},{k:"a",n:8},{k:"f",n:2},{k:"a",n:18}] },
  kiln:    { id: "kiln",    name: "The Kiln",  hp: 110, color: "#c9482e", boss: true, pattern: [{k:"a",n:10},{k:"b",n:12},{k:"a",n:15},{k:"f",n:3},{k:"a",n:10},{k:"a",n:20}] },
};

// ---------- the run: 12 rooms, ends at the Kiln ----------
export const MAP_TEMPLATE = ["combat","combat","event","combat","rest","combat","combat","elite","event","rest","combat","boss"];
export const COMBAT_ENEMIES = ["grub","wolf","spore","twin"];

export const EVENTS = {
  ashwell: {
    id: "ashwell",
    title: "The Ashwell",
    text: "A well of warm ash glows under the floor. You could drink deep, or fish out what the fire dropped.",
    a: { label: "Drink the ashwater", do: "heal8" },
    b: { label: "Fish the well", do: "card" },
  },
  forge: {
    id: "forge",
    title: "Rusted Forge",
    text: "An old forge still holds heat. It will take a little blood to work a fresh card.",
    a: { label: "Forge a card (lose 6 hp)", do: "forge" },
    b: { label: "Leave it be", do: "nothing" },
  },
  shrine: {
    id: "shrine",
    title: "Moth Shrine",
    text: "Moths circle a candle that has not burned out in a century. They take, and they give.",
    a: { label: "Offer a random card, heal 12", do: "offer" },
    b: { label: "Take the candle (lose 4 max hp)", do: "candle" },
  },
  hoard: {
    id: "hoard",
    title: "The Hoard",
    text: "A pile of burned cards. One of them is still readable, and one is still burning.",
    a: { label: "Read the card (gain a common)", do: "read" },
    b: { label: "Snuff the fire (max hp +6)", do: "snuff" },
  },
};

export const ROOM_ICON = { combat: "sword", event: "flask", rest: "heart", elite: "crown", boss: "kiln" };
