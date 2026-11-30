// Building: placing the ghost, and what the buildings do once they stand. A campfire burns
// wood for light and cooking, and rain eats its fuel three times as fast; a fence stands
// between the keeper and the Hollow; a shelter mends whoever rests inside it.

import { FIRE, LIGHT } from './config.js';
import { LIGHTHOUSE, addFloater, groundAt } from './world.js';
import { isFlooded } from './weather.js';

export const BUILD_RADIUS = { campfire: 30, fence: 26, shelter: 64 };

/** True when the ghost can be set down where it stands. */
export function ghostValid(state, ghost) {
  const { x, y, kind } = ghost;
  if (x < 90 || y < 90 || x > 2310 || y > 1410) return false;
  if (groundAt(x, y) === 'sea') return false;
  if (isFlooded(state, y)) return false;
  if (Math.hypot(x - LIGHTHOUSE.x, y - LIGHTHOUSE.y) < LIGHTHOUSE.radius + 70) return false;
  for (const node of state.nodes) {
    if (node.hp > 0 && Math.hypot(node.x - x, node.y - y) < 56) return false;
  }
  for (const b of state.buildings) {
    const r = (BUILD_RADIUS[b.kind] ?? 30) + (BUILD_RADIUS[kind] ?? 30);
    if (Math.hypot(b.x - x, b.y - y) < r) return false;
  }
  return true;
}

/** Set the ghost down as a real building; returns it, or null when the spot is no good. */
export function placeGhost(state) {
  const ghost = state.ghost;
  if (!ghost || !ghostValid(state, ghost)) return null;
  const building = { kind: ghost.kind, x: ghost.x, y: ghost.y, fuel: 0, lit: false, hp: 0 };
  if (ghost.kind === 'campfire') {
    building.fuel = FIRE.maxFuel;
    building.lit = true;
  }
  if (ghost.kind === 'fence') building.hp = 30;
  if (ghost.kind === 'shelter') building.hp = 100;
  state.buildings.push(building);
  state.ghost = null;
  state.stats.built += 1;
  state.events.push('build');
  const names = { campfire: 'CAMPFIRE BUILT', fence: 'FENCE RAISED', shelter: 'SHELTER RAISED' };
  addFloater(state, building.x, building.y - 50, names[ghost.kind], '#ffd76a');
  return building;
}

/** Feed a campfire one wood from the pack, or light it again if it went out. */
export function tendFire(state, fire) {
  if (state.inventory.wood <= 0) return false;
  state.inventory.wood -= 1;
  fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.fuelPerWood);
  fire.lit = true;
  state.events.push('craft');
  addFloater(state, fire.x, fire.y - 46, '+FUEL', '#ff9a3c');
  return true;
}

/** Burn fuel, douse in the rain, and let a shelter mend the keeper resting inside. */
export function stepBuildings(state, dt) {
  for (const b of state.buildings) {
    if (b.kind === 'campfire') {
      if (b.lit && b.fuel > 0) {
        const drain = state.rain.active ? FIRE.rainDrainPerSecond : FIRE.drainPerSecond;
        b.fuel -= drain * dt;
        if (b.fuel <= 0) {
          b.fuel = 0;
          b.lit = false;
          addFloater(state, b.x, b.y - 46, 'FIRE WENT OUT', '#8b93a3');
          state.events.push('fireOut');
        }
      }
    }
  }
  const player = state.player;
  for (const b of state.buildings) {
    if (b.kind === 'shelter' && Math.hypot(b.x - player.x, b.y - player.y) < 80) {
      player.health = Math.min(100, player.health + 1.5 * dt);
    }
  }
}

/** The nearest lit campfire, for the HUD's cook hint. */
export function nearestFire(state) {
  let best = null;
  let bestD = 1e9;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' || !b.lit) continue;
    const d = Math.hypot(b.x - state.player.x, b.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

/** Every light circle in the world right now: x, y and radius, for the renderer and the Hollow. */
export function lightCircles(state) {
  const lights = [];
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.lit) lights.push({ x: b.x, y: b.y, radius: LIGHT.campfire });
    if (b.kind === 'shelter') lights.push({ x: b.x, y: b.y, radius: LIGHT.shelter });
  }
  if (state.player.lampOn) lights.push({ x: state.player.x, y: state.player.y, radius: LIGHT.lamp });
  lights.push({ x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, radius: LIGHT.lighthouse });
  return lights;
}

/** True when a point sits inside any light circle. */
export function inLight(state, x, y) {
  for (const light of lightCircles(state)) {
    if (Math.hypot(light.x - x, light.y - y) < light.radius) return true;
  }
  return false;
}
