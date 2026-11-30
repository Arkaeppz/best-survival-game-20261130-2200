// Combat: the keeper's axe swing. A click swings toward the mouse; anything in the arc and
// in reach takes the hit, flashes, is knocked back and shows its damage in a floating number.
// The same swing gathers, when a palm or a rock stands in the way.

import { HOLLOW, PLAYER } from './config.js';
import { addFloater } from './world.js';
import { gatherHit, nearestNode } from './gathering.js';

/** Start a swing toward the mouse; returns false while the last swing is still going. */
export function trySwing(state) {
  const player = state.player;
  if (player.swingCooldown > 0 || player.swing > 0) return false;
  const duration = player.hasAxe ? PLAYER.swingSecondsAxe : PLAYER.swingSeconds;
  player.swing = duration;
  player.swingCooldown = duration;
  player.facing = Math.atan2(state.mouseY - player.y, state.mouseX - player.x);
  state.events.push('swing');
  return true;
}

/** Resolve a swing that has reached its middle: hit creatures, then gather a node. */
export function resolveSwing(state) {
  const player = state.player;
  const damage = player.hasAxe ? PLAYER.damageAxe : PLAYER.damage;
  const range = PLAYER.reach;
  let hitSomething = false;
  for (const c of state.creatures) {
    const dx = c.x - player.x;
    const dy = c.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range + HOLLOW.radius) continue;
    let angle = Math.atan2(dy, dx) - player.facing;
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    if (Math.abs(angle) > PLAYER.arc / 2 + 0.25) continue;
    c.hp -= damage;
    c.flash = 0.25;
    const kx = (dx / (dist || 1)) * 60;
    const ky = (dy / (dist || 1)) * 60;
    c.x += kx;
    c.y += ky;
    addFloater(state, c.x, c.y - 34, `-${damage}`, '#ffd76a');
    state.events.push('hit');
    hitSomething = true;
    if (c.hp <= 0) {
      state.stats.kills += 1;
      addFloater(state, c.x, c.y - 56, 'HOLLOW SLAIN', '#bfe9ff');
      state.events.push('kill');
    }
  }
  if (!hitSomething) {
    const node = nearestNode(state, range + 10);
    if (node) {
      const nd = Math.hypot(node.x - player.x, node.y - player.y);
      if (nd < range + 26) {
        gatherHit(state, node);
        hitSomething = true;
      }
    }
  }
  state.slashes.push({ x: player.x, y: player.y, angle: player.facing, t: 0, life: 0.22 });
  return hitSomething;
}

/** Advance swings and slash arcs; a swing resolves at its middle. */
export function stepCombat(state, dt) {
  const player = state.player;
  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.swing > 0) {
    const before = player.swing;
    player.swing -= dt;
    const duration = player.hasAxe ? PLAYER.swingSecondsAxe : PLAYER.swingSeconds;
    if (before > duration / 2 && player.swing <= duration / 2) resolveSwing(state);
    if (player.swing < 0) player.swing = 0;
  }
  for (const slash of state.slashes) slash.t += dt;
  state.slashes = state.slashes.filter((s) => s.t < s.life);
  for (const floater of state.floaters) floater.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < f.life);
  for (const pickup of state.pickups) pickup.t += dt;
  state.pickups = state.pickups.filter((p) => p.t < p.duration);
}
