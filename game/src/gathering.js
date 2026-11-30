// Gathering: swinging at palms, rocks, driftwood and berry bushes, and dipping a hand into a
// tide pool for fish. Each hit lands a drop that flies to the keeper; a bush stripped bare
// grows its berries back after a minute.

import { ITEM_NAME, NODE } from './config.js';
import { give } from './inventory.js';
import { addFloater, addPickup } from './world.js';

export const GATHER_RANGE = 92;

/** The nearest node the keeper can reach from here, or null. */
export function nearestNode(state, maxRange = GATHER_RANGE) {
  const { x, y } = state.player;
  let best = null;
  let bestD = maxRange;
  for (const node of state.nodes) {
    if (node.hp <= 0) continue;
    if (node.kind === 'bush' && node.regrow > 0) continue;
    if (node.kind === 'pool' && (node.fish <= 0 || node.cooldown > 0)) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/**
 * One swing lands on `node`: it loses a hit, a drop flies to the keeper, and the node is
 * spent when its hits run out. Returns what the swing did, for the caller's sound and text.
 */
export function gatherHit(state, node) {
  const spec = NODE[node.kind];
  if (!spec || node.hp <= 0) return null;
  if (node.kind === 'pool') {
    node.fish -= 1;
    node.cooldown = spec.cooldownSeconds;
    give(state.inventory, 'fish', 1);
    addPickup(state, 'fish', 1, node.x, node.y);
    addFloater(state, node.x, node.y - 30, '+1 FISH', '#7fb8c9');
    state.stats.gathered += 1;
    state.events.push('splash');
    return { kind: node.kind, drop: 'fish', amount: 1 };
  }
  node.hp -= 1;
  give(state.inventory, spec.drop, spec.perHit);
  addPickup(state, spec.drop, spec.perHit, node.x, node.y - 20);
  addFloater(state, node.x, node.y - 40, `+${spec.perHit} ${ITEM_NAME[spec.drop].toUpperCase()}`, '#ffd76a');
  state.stats.gathered += spec.perHit;
  state.events.push(node.kind === 'rock' ? 'stoneHit' : 'chop');
  if (node.hp <= 0 && node.kind === 'bush') node.regrow = spec.regrowSeconds;
  return { kind: node.kind, drop: spec.drop, amount: spec.perHit, spent: node.hp <= 0 };
}

/** Bushes grow their berries back; pools restock their fish. */
export function stepNodes(state, dt) {
  for (const node of state.nodes) {
    if (node.kind === 'bush' && node.hp <= 0 && node.regrow > 0) {
      node.regrow -= dt;
      if (node.regrow <= 0) {
        node.hp = node.maxHp;
        node.regrow = 0;
      }
    }
    if (node.kind === 'pool') {
      if (node.cooldown > 0) node.cooldown -= dt;
      if (node.fish < 3) {
        node.fishTimer = (node.fishTimer ?? 0) + dt;
        if (node.fishTimer > 30) {
          node.fish += 1;
          node.fishTimer = 0;
        }
      }
    }
  }
}
