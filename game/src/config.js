// Every tuning number and colour in one place. The camera shows a 1280x720 window onto a
// 2400x1500 tidal island; no rule below depends on the screen size, so the game plays the same
// at any window and the screenshots are always the same frame.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1500 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day: 170 s of daylight, a 20 s dusk, 90 s of night, a 20 s dawn. */
export const DAY = { day: 170, dusk: 20, night: 90, dawn: 20 };
export const CYCLE = DAY.day + DAY.dusk + DAY.night + DAY.dawn;

export const PLAYER = {
  speed: 215,
  radius: 16,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger drains from full to empty in this many seconds. */
  hungerSeconds: 260,
  /** Health lost per second while starving. */
  starveDamage: 2,
  /** Seconds of mercy after a hit. */
  invulnerable: 0.9,
  /** Axe swing reach and arc, in pixels and radians. */
  reach: 82,
  arc: 1.9,
  swingSeconds: 0.45,
  swingSecondsAxe: 0.3,
  damage: 25,
  damageAxe: 50,
  /** Health regained per second while standing inside a shelter. */
  shelterRegen: 1.5,
};

/** What one hit on a node gives, and how many hits a node takes. */
export const NODE = {
  palm: { hits: 3, drop: 'wood', perHit: 1 },
  rock: { hits: 3, drop: 'stone', perHit: 1 },
  bush: { hits: 1, drop: 'berry', perHit: 2, regrowSeconds: 60 },
  drift: { hits: 1, drop: 'wood', perHit: 2 },
  pool: { drop: 'fish', perHit: 1, cooldownSeconds: 25 },
};

export const ITEMS = ['wood', 'stone', 'berry', 'fish', 'cooked'];
export const ITEM_NAME = {
  wood: 'Driftwood',
  stone: 'Stone',
  berry: 'Berries',
  fish: 'Raw Fish',
  cooked: 'Cooked Fish',
};
export const ITEM_COLOR = {
  wood: '#c98a4b',
  stone: '#9aa0ab',
  berry: '#d6455a',
  fish: '#7fb8c9',
  cooked: '#e8913a',
};
/** Hunger restored by eating one of each food. */
export const FOOD = { berry: 12, fish: 8, cooked: 35 };
/** Extra health from a cooked fish. */
export const COOKED_HEAL = 5;

/** Crafting recipes: id, label, costs, and what it makes. `build` means it places in the world. */
export const RECIPES = [
  { id: 'axe', name: 'Stone Axe', cost: { wood: 2, stone: 2 }, desc: 'Swings faster, hits twice as hard.' },
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, build: true, desc: 'Light, warmth and a place to cook.' },
  { id: 'lamp', name: 'Ember Lamp', cost: { wood: 2, stone: 2 }, desc: 'A carried light. Holds the Hollow back.' },
  { id: 'fence', name: 'Wooden Fence', cost: { wood: 3 }, build: true, desc: 'The Hollow must chew through it first.' },
  { id: 'shelter', name: 'Shelter', cost: { wood: 8, stone: 4 }, build: true, desc: 'Rest inside to mend wounds.' },
  { id: 'cook', name: 'Cook Fish', cost: { fish: 1 }, needsFire: true, desc: 'A hot meal: +35 hunger, +5 health.' },
];

/** Light radii, in pixels, and how fast a campfire eats its fuel. */
export const LIGHT = { campfire: 240, lamp: 175, lighthouse: 130, shelter: 110 };
export const FIRE = { maxFuel: 100, drainPerSecond: 1, rainDrainPerSecond: 3, fuelPerWood: 40 };

/** The Hollow: mist creatures that come out of the fog at night. */
export const HOLLOW = {
  health: 50,
  speed: 78,
  speedPerDay: 4,
  radius: 18,
  damage: 12,
  attackSeconds: 1.1,
  /** How many stalk the island each night, before the trickle. */
  baseCount: 2,
  perDay: 1,
  maxCount: 8,
  /** A Hollow stops this far from the edge of a light circle: firelight holds them. */
  fearGap: 26,
  /** Health of a fence, and how hard a Hollow chews it. */
  fenceHealth: 30,
  fenceDamage: 10,
};

/** Rain squalls: how often one rolls in, and how long it lasts. */
export const RAIN = { firstSeconds: 55, nextMin: 50, nextMax: 110, minSeconds: 18, maxSeconds: 35 };
/** The berry shore floods when the tide passes this level; wading there is slow. */
export const TIDE = { floodLevel: 0.55, floodY: 1180, wadeSpeed: 0.55 };

export const PALETTE = {
  backdrop: '#0d1524',
  seaDeep: '#14324a',
  seaShallow: '#2e6f7e',
  seaFoam: '#bfe3d8',
  sand: '#e8c98f',
  sandWet: '#c9a86a',
  grass: '#7fae5a',
  grassDark: '#5d8a44',
  palmTrunk: '#8a5a33',
  palmLeaf: '#4f8f3f',
  palmLeafDark: '#3a7030',
  rock: '#8d8d94',
  rockDark: '#6e6e76',
  berry: '#d6455a',
  lighthouseWhite: '#f4ede0',
  lighthouseRed: '#c0392b',
  keeperCoat: '#f2b705',
  keeperSkin: '#e8b98a',
  keeperHat: '#7a5a2e',
  hollow: '#241d33',
  hollowEye: '#bfe9ff',
  fire: '#ff9a3c',
  fireCore: '#ffd76a',
  panel: 'rgba(18, 24, 38, 0.86)',
  panelEdge: '#ffb347',
  text: '#f4ead2',
  muted: '#b8ab8d',
  health: '#e5534b',
  healthGood: '#6fbf5a',
  hunger: '#ff9a3c',
  danger: '#ff5a4b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'tidekeeper.bestDays';
