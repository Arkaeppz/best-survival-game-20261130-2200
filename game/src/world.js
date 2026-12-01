// The island and everything standing on it: the keeper, the palms, rocks, berry bushes,
// driftwood and tide pools, the lighthouse, the buildings, the Hollow, the pickups flying to
// the keeper and the floating words above them. Generation is seeded, so the same seed grows
// the same island; the rules that move things live in their own files and take this state.

import { NODE, PLAYER, WORLD } from './config.js';
import { createInventory } from './inventory.js';

/** The lighthouse stands on the high ground at the island's north end. */
export const LIGHTHOUSE = { x: 1200, y: 420, radius: 46 };

/** Sand, grass and shore bands, by height on the island: the berry shore is the low south band. */
export function groundAt(x, y) {
  const dx = (x - WORLD.width / 2) / (WORLD.width / 2);
  const dy = (y - WORLD.height / 2) / (WORLD.height / 2);
  const r = Math.sqrt(dx * dx + dy * dy);
  if (r > 1) return 'sea';
  if (r > 0.86) return 'shore';
  if (y > 1180) return 'shore';
  return 'land';
}

function scatter(random, count, margin, avoid) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 40) {
    guard += 1;
    const x = margin + random() * (WORLD.width - margin * 2);
    const y = margin + random() * (WORLD.height - margin * 2);
    if (groundAt(x, y) !== 'land') continue;
    if (avoid.some((a) => Math.hypot(x - a.x, y - a.y) < a.r)) continue;
    if (points.some((p) => Math.hypot(x - p.x, y - p.y) < 90)) continue;
    points.push({ x, y });
  }
  return points;
}

/** Build a fresh game state from a seed: island, keeper, stock and an empty sky. */
export function createGame(random, seed) {
  const keepOut = [
    { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, r: 170 },
    { x: WORLD.width / 2, y: WORLD.height / 2 + 60, r: 130 },
  ];
  const nodes = [];
  for (const { x, y } of scatter(random, 19, 170, keepOut)) {
    nodes.push({ kind: 'palm', x, y, hp: NODE.palm.hits, maxHp: NODE.palm.hits, sway: random() * Math.PI * 2 });
  }
  for (const { x, y } of scatter(random, 13, 170, keepOut)) {
    nodes.push({ kind: 'rock', x, y, hp: NODE.rock.hits, maxHp: NODE.rock.hits, size: 20 + random() * 14 });
  }
  // Berry bushes grow on the low south shore, where the tide can cut them off.
  let placed = 0;
  let guard = 0;
  while (placed < 6 && guard < 400) {
    guard += 1;
    const x = 200 + random() * (WORLD.width - 400);
    const y = 1200 + random() * 120;
    if (groundAt(x, y) !== 'shore') continue;
    nodes.push({ kind: 'bush', x, y, hp: NODE.bush.hits, maxHp: NODE.bush.hits, regrow: 0 });
    placed += 1;
  }
  for (const { x, y } of scatter(random, 9, 150, keepOut)) {
    nodes.push({ kind: 'drift', x, y, hp: NODE.drift.hits, maxHp: NODE.drift.hits, angle: random() * Math.PI });
  }
  // Tide pools sit on the wet sand at the island's edge.
  const pools = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + 0.5;
    pools.push({
      kind: 'pool',
      x: WORLD.width / 2 + Math.cos(angle) * 980,
      y: WORLD.height / 2 + Math.sin(angle) * 560,
      hp: 1,
      maxHp: 1,
      cooldown: 0,
      fish: 3,
    });
  }
  nodes.push(...pools);

  const state = {
    seed,
    rng: random,
    time: 0,
    day: 1,
    phase: 'day',
    phaseT: 0,
    tide: 0.15,
    rain: { active: false, intensity: 0, t: 0, next: 55 },
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2 + 60,
      facing: -Math.PI / 2,
      moving: false,
      health: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      swing: 0,
      swingCooldown: 0,
      invulnerable: 0,
      hasAxe: false,
      lamp: false,
      lampOn: false,
      hitFlash: 0,
      wading: false,
    },
    inventory: createInventory(),
    nodes,
    buildings: [],
    creatures: [],
    pickups: [],
    floaters: [],
    slashes: [],
    camera: { x: 0, y: 0, scale: 1 },
    screen: 'title',
    craftOpen: false,
    ghost: null,
    stats: { gathered: 0, built: 0, kills: 0, daysSurvived: 0, cooked: 0 },
    events: [],
    over: false,
  };
  return state;
}

/** Put the keeper back at the island's heart with a fresh pack: a new run, same island. */
export function resetRun(state) {
  state.time = 0;
  state.day = 1;
  state.phase = 'day';
  state.phaseT = 0;
  state.tide = 0.15;
  state.rain = { active: false, intensity: 0, t: 0, next: 55 };
  const player = state.player;
  player.x = WORLD.width / 2;
  player.y = WORLD.height / 2 + 60;
  player.health = PLAYER.maxHealth;
  player.hunger = PLAYER.maxHunger;
  player.swing = 0;
  player.swingCooldown = 0;
  player.invulnerable = 0;
  player.hasAxe = false;
  player.lamp = false;
  player.lampOn = false;
  player.hitFlash = 0;
  state.inventory = createInventory();
  state.buildings = [];
  state.creatures = [];
  state.pickups = [];
  state.floaters = [];
  state.slashes = [];
  state.craftOpen = false;
  state.ghost = null;
  state.stats = { gathered: 0, built: 0, kills: 0, daysSurvived: 0, cooked: 0 };
  state.over = false;
  for (const node of state.nodes) {
    node.hp = node.maxHp;
    node.regrow = 0;
    node.cooldown = 0;
    if (node.kind === 'pool') node.fish = 3;
  }
}

/** A short floating word above the world: "+2 WOOD", "-12", "Hollow slain". */
export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0, life: 1.1 });
}

/** An item that flies from where it was gathered to the keeper's hands. */
export function addPickup(state, kind, amount, x, y) {
  state.pickups.push({ kind, amount, x, y, t: 0, duration: 0.45 });
}
