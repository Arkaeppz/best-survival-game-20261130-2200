// The keeper's pack: counts of wood, stone, berries and fish, and the food in it.
// Nothing here draws or listens to keys; the hotbar reads these counts straight.

import { FOOD, ITEMS } from './config.js';

/** A fresh, empty pack. */
export function createInventory() {
  const items = {};
  for (const item of ITEMS) items[item] = 0;
  return items;
}

/** True when the pack holds at least `cost` of every named item. */
export function canAfford(inventory, cost) {
  for (const [item, amount] of Object.entries(cost)) {
    if ((inventory[item] ?? 0) < amount) return false;
  }
  return true;
}

/** Take `cost` out of the pack; call only after canAfford said yes. */
export function spend(inventory, cost) {
  for (const [item, amount] of Object.entries(cost)) inventory[item] -= amount;
}

/** Add `amount` of `item` to the pack. */
export function give(inventory, item, amount) {
  inventory[item] = (inventory[item] ?? 0) + amount;
}

/**
 * Eat one of `item` from the pack: restores hunger (and a little health for cooked fish).
 * Returns how much hunger it restored, or 0 when there was none to eat.
 */
export function eat(inventory, player, item) {
  if ((inventory[item] ?? 0) <= 0) return 0;
  inventory[item] -= 1;
  const restored = FOOD[item] ?? 0;
  player.hunger = Math.min(100, player.hunger + restored);
  if (item === 'cooked') player.health = Math.min(100, player.health + 5);
  return restored;
}
