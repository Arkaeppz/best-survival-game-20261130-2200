// Crafting: the six recipes on the keeper's workbench. Stone axe, ember lamp and cooked fish
// go straight into the pack; campfire, fence and shelter become a ghost the keeper places in
// the world. Cooking needs a lit campfire close by — one resource spent to save another.

import { RECIPES } from './config.js';
import { canAfford, give, spend } from './inventory.js';
import { addFloater } from './world.js';

/** The recipe list, in the order the menu shows it. */
export function recipes() {
  return RECIPES;
}

/** A lit campfire close enough to cook at, or null. */
export function nearbyFire(state, range = 230) {
  const { x, y } = state.player;
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.lit && Math.hypot(b.x - x, b.y - y) < range) return b;
  }
  return null;
}

/** True when this recipe can be made right now, and why not when it cannot. */
export function craftable(state, recipe) {
  if (!canAfford(state.inventory, recipe.cost)) return { ok: false, reason: 'Not enough in the pack' };
  if (recipe.id === 'axe' && state.player.hasAxe) return { ok: false, reason: 'Already carrying one' };
  if (recipe.id === 'lamp' && state.player.lamp) return { ok: false, reason: 'Already carrying one' };
  if (recipe.needsFire && !nearbyFire(state)) return { ok: false, reason: 'Needs a lit campfire nearby' };
  return { ok: true };
}

/**
 * Make one recipe. Returns the placed ghost for buildings (the keeper still has to set it
 * down), or the made thing for the rest. Returns null when it cannot be made.
 */
export function craft(state, recipe) {
  const check = craftable(state, recipe);
  if (!check.ok) return null;
  spend(state.inventory, recipe.cost);
  state.events.push('craft');
  const { x, y } = state.player;
  if (recipe.id === 'axe') {
    state.player.hasAxe = true;
    addFloater(state, x, y - 40, 'STONE AXE READY', '#ffd76a');
    return { made: 'axe' };
  }
  if (recipe.id === 'lamp') {
    state.player.lamp = true;
    state.player.lampOn = true;
    addFloater(state, x, y - 40, 'EMBER LAMP LIT', '#ffd76a');
    return { made: 'lamp' };
  }
  if (recipe.id === 'cook') {
    give(state.inventory, 'cooked', 1);
    state.stats.cooked += 1;
    addFloater(state, x, y - 40, '+1 COOKED FISH', '#e8913a');
    return { made: 'cooked' };
  }
  // A building: hand the keeper a ghost to place.
  state.ghost = { kind: recipe.id, x: x + 70, y: y + 40, valid: true };
  state.craftOpen = false;
  return { made: 'ghost', kind: recipe.id };
}
