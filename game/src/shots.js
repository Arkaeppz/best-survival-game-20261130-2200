// The screenshot scenes behind ?shot=cover|night|craft|storm. Each one stages a real game
// state through the game's own systems — gathering, crafting and placing for real, then
// setting the clock, the weather and the creatures — and the renderer paints it, so the frame
// is what a short game really looks like and the same seed always gives the same frame.

import { give } from './inventory.js';
import { craft } from './crafting.js';
import { ghostValid, placeGhost } from './building.js';
import { addFloater } from './world.js';

/** Find a spot near (cx, cy) where a building of `kind` can stand, and place it for real. */
function placeNear(state, kind, cx, cy) {
  const recipe = { id: kind };
  for (let radius = 0; radius <= 320; radius += 40) {
    for (let step = 0; step < 12; step += 1) {
      const angle = (step / 12) * Math.PI * 2 + radius;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      state.ghost = { kind, x, y, valid: true };
      state.ghost.valid = ghostValid(state, state.ghost);
      if (state.ghost.valid) {
        const built = placeGhost(state);
        if (built) return built;
      }
    }
  }
  state.ghost = null;
  return null;
}

/** The nearest palm to (x, y). */
function nearestPalm(state, x, y) {
  let best = null;
  let bestD = 1e9;
  for (const node of state.nodes) {
    if (node.kind !== 'palm' || node.hp <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

function setClock(state, phase, phaseT, day) {
  state.phase = phase;
  state.phaseT = phaseT;
  state.day = day;
  state.stats.daysSurvived = day - 1;
}

function setCamera(state, zoom, cx, cy) {
  state.camera.zoom = zoom;
  const vw = 1280 / zoom;
  const vh = 720 / zoom;
  state.camera.x = Math.max(0, Math.min(2400 - vw, cx - vw / 2));
  state.camera.y = Math.max(0, Math.min(1500 - vh, cy - vh / 2));
}

/**
 * Set `state` to the named scene and return the screen to draw over it. Any other name is
 * the cover.
 */
export function stageShot(name, state) {
  const player = state.player;
  state.screen = 'play';
  state.bestDays = 3;

  if (name === 'night') {
    setClock(state, 'night', 30, 3);
    state.time = 210;
    state.stats.kills = 2;
    player.x = 1100;
    player.y = 800;
    player.health = 76;
    player.hunger = 48;
    player.hasAxe = true;
    player.lamp = true;
    player.lampOn = true;
    give(state.inventory, 'wood', 6);
    give(state.inventory, 'stone', 4);
    give(state.inventory, 'berry', 2);
    const fire = placeNear(state, 'campfire', 1000, 860);
    if (fire) fire.fuel = 60;
    // Three Hollow waiting at the firelight's edge, eyes on the keeper.
    state.creatures.push(
      { x: 1230, y: 865, hp: 50, maxHp: 50, attackCooldown: 0, flash: 0, wobble: 1.2, shriekCooldown: 6 },
      { x: 820, y: 960, hp: 50, maxHp: 50, attackCooldown: 0, flash: 0, wobble: 3.9, shriekCooldown: 9 },
      { x: 915, y: 1035, hp: 50, maxHp: 50, attackCooldown: 0, flash: 0, wobble: 5.6, shriekCooldown: 4 },
    );
    setCamera(state, 1.3, player.x, player.y);
    return { screen: 'play' };
  }

  if (name === 'craft') {
    setClock(state, 'day', 100, 1);
    state.time = 100;
    player.x = 900;
    player.y = 700;
    player.health = 96;
    player.hunger = 78;
    player.hasAxe = true;
    give(state.inventory, 'wood', 8);
    give(state.inventory, 'stone', 6);
    give(state.inventory, 'berry', 3);
    give(state.inventory, 'fish', 1);
    placeNear(state, 'shelter', 1080, 620);
    // Craft a fence for real: the wood leaves the pack and the fence stands.
    craft(state, { id: 'fence', name: 'Wooden Fence', cost: { wood: 3 } });
    if (state.ghost) {
      state.ghost.x = 950;
      state.ghost.y = 790;
      state.ghost.valid = ghostValid(state, state.ghost);
      placeGhost(state);
    }
    state.craftOpen = true;
    setCamera(state, 1.25, player.x, player.y);
    return { screen: 'play' };
  }

  if (name === 'storm') {
    setClock(state, 'dusk', 14, 3);
    state.time = 320;
    state.stats.kills = 3;
    state.rain = { active: true, intensity: 1, t: 25, next: 80 };
    state.tide = 0.8;
    player.x = 1100;
    player.y = 1150;
    player.health = 28;
    player.hunger = 34;
    player.hasAxe = true;
    player.lamp = true;
    player.lampOn = true;
    player.facing = -0.5;
    player.swing = 0.15;
    give(state.inventory, 'wood', 3);
    give(state.inventory, 'stone', 2);
    give(state.inventory, 'berry', 1);
    // Three Hollow closing in; one is mid-hit, flashing with its damage number.
    const wounded = { x: 1025, y: 1095, hp: 25, maxHp: 50, attackCooldown: 0, flash: 0.25, wobble: 0.4, shriekCooldown: 5 };
    state.creatures.push(
      wounded,
      { x: 1215, y: 1115, hp: 50, maxHp: 50, attackCooldown: 0, flash: 0, wobble: 2.1, shriekCooldown: 7 },
      { x: 1125, y: 1255, hp: 50, maxHp: 50, attackCooldown: 0, flash: 0, wobble: 5.2, shriekCooldown: 4 },
    );
    state.slashes.push({ x: player.x, y: player.y, angle: -0.5, t: 0, life: 0.22 });
    addFloater(state, wounded.x, wounded.y - 40, '-50', '#ffd76a');
    setCamera(state, 1.15, player.x, player.y);
    return { screen: 'play' };
  }

  // Cover: a bright midday, the keeper mid-chop, fire and shelter built, the lighthouse
  // standing over the island and the berry shore at the frame's foot. The buildings go up
  // around the palm the keeper is chopping, so nothing stands in front of the keeper, and
  // the camera sits low enough to hold the lighthouse tower and the shore in one frame.
  setClock(state, 'day', 60, 1);
  state.time = 60;
  player.health = 100;
  player.hunger = 92;
  player.hasAxe = true;
  give(state.inventory, 'wood', 12);
  give(state.inventory, 'stone', 8);
  give(state.inventory, 'berry', 4);
  give(state.inventory, 'fish', 2);
  const palm = nearestPalm(state, 1150, 730);
  if (palm) {
    player.x = palm.x - 64;
    player.y = palm.y + 18;
    player.facing = Math.atan2(palm.y - player.y, palm.x - player.x);
    player.swing = 0.22;
    placeNear(state, 'campfire', palm.x - 235, palm.y + 125);
    placeNear(state, 'shelter', palm.x + 255, palm.y + 140);
    placeNear(state, 'fence', palm.x + 130, palm.y + 245);
    // A drop mid-flight and its floating word: the gather, caught in the act.
    state.pickups.push({ kind: 'wood', amount: 1, x: palm.x, y: palm.y - 20, t: 0.2, duration: 0.45 });
    addFloater(state, palm.x, palm.y - 46, '+1 WOOD', '#ffd76a');
  } else {
    player.x = 1150;
    player.y = 800;
    placeNear(state, 'campfire', 1010, 900);
    placeNear(state, 'shelter', 1330, 920);
  }
  state.camera.zoom = 0.8;
  // Framed tighter than v1 so the keeper, the fire and the shelter read large; the
  // lighthouse stands left of the day dial and the shore sand shows at the foot.
  state.camera.x = 600;
  state.camera.y = 225;
  return { screen: 'play' };
}
