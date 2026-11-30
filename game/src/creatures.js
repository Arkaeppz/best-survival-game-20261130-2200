// The Hollow: mist creatures that crawl out of the fog when night falls and hunt the keeper.
// Firelight holds them at the edge of its circle — they fear it and will not step in — so a
// keeper caught in the dark is a keeper in danger. A fence in their way gets chewed through.

import { HOLLOW } from './config.js';
import { inLight } from './building.js';
import { addFloater } from './world.js';

/** How many Hollow the night should hold, for the day the keeper is on. */
export function nightCount(day) {
  return Math.min(HOLLOW.maxCount, HOLLOW.baseCount + HOLLOW.perDay * (day - 1));
}

/** Let the Hollow out of the fog at the island's edge, away from any light. */
export function spawnHollow(state, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const x = 1200 + Math.cos(angle) * 1050;
    const y = 750 + Math.sin(angle) * 620;
    const clampedX = Math.max(80, Math.min(2320, x));
    const clampedY = Math.max(80, Math.min(1420, y));
    if (inLight(state, clampedX, clampedY)) continue;
    state.creatures.push({
      x: clampedX,
      y: clampedY,
      hp: HOLLOW.health,
      maxHp: HOLLOW.health,
      attackCooldown: 0,
      flash: 0,
      wobble: state.rng() * Math.PI * 2,
      shriekCooldown: 4 + state.rng() * 8,
    });
  }
}

/**
 * One step of the hunt. A Hollow walks at the keeper, stops at the edge of any light, chews
 * a fence that blocks it, and strikes when it can reach the keeper in the dark.
 */
export function stepCreatures(state, dt) {
  const player = state.player;
  const speed = HOLLOW.speed + HOLLOW.speedPerDay * (state.day - 1);
  for (const c of state.creatures) {
    if (c.flash > 0) c.flash -= dt;
    if (c.attackCooldown > 0) c.attackCooldown -= dt;
    if (c.shriekCooldown > 0) {
      c.shriekCooldown -= dt;
      if (c.shriekCooldown <= 0) {
        c.shriekCooldown = 8 + state.rng() * 10;
        state.events.push('shriek');
      }
    }
    const dx = player.x - c.x;
    const dy = player.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    c.wobble += dt * 3;

    // A fence in the way gets chewed instead of walked around.
    let blocked = null;
    for (const b of state.buildings) {
      if (b.kind !== 'fence' || b.hp <= 0) continue;
      if (Math.hypot(b.x - c.x, b.y - c.y) < 44 && Math.hypot(b.x - player.x, b.y - player.y) < Math.hypot(c.x - player.x, c.y - player.y)) {
        blocked = b;
        break;
      }
    }
    if (blocked) {
      if (c.attackCooldown <= 0) {
        c.attackCooldown = HOLLOW.attackSeconds;
        blocked.hp -= HOLLOW.fenceDamage;
        state.events.push('hit');
        addFloater(state, blocked.x, blocked.y - 30, `-${HOLLOW.fenceDamage}`, '#ff5a4b');
        if (blocked.hp <= 0) {
          state.buildings = state.buildings.filter((b) => b !== blocked);
          addFloater(state, blocked.x, blocked.y - 30, 'FENCE BROKEN', '#ff5a4b');
        }
      }
      continue;
    }

    // Firelight holds them: stop at the edge of the circle, circling, never stepping in.
    const aheadX = c.x + nx * 30;
    const aheadY = c.y + ny * 30;
    const lightAhead = inLight(state, aheadX, aheadY);
    const lightHere = inLight(state, c.x, c.y);
    if (lightAhead && !lightHere) {
      // Circle the light's edge, looking for a gap.
      const side = Math.sin(c.wobble) > 0 ? 1 : -1;
      c.x += -ny * side * speed * 0.5 * dt;
      c.y += nx * side * speed * 0.5 * dt;
      continue;
    }
    if (lightHere) {
      // Pushed back out of the light.
      c.x -= nx * speed * 0.8 * dt;
      c.y -= ny * speed * 0.8 * dt;
      continue;
    }

    c.x += nx * speed * dt;
    c.y += ny * speed * dt;

    // Close enough to strike: a hit, a flash, and the keeper knocked back.
    if (dist < HOLLOW.radius + 18 && c.attackCooldown <= 0 && player.invulnerable <= 0) {
      c.attackCooldown = HOLLOW.attackSeconds;
      player.health -= HOLLOW.damage;
      player.invulnerable = 0.9;
      player.hitFlash = 0.35;
      const kx = nx * 170;
      const ky = ny * 170;
      player.x = Math.max(30, Math.min(2370, player.x + kx * dt * 6));
      player.y = Math.max(30, Math.min(1470, player.y + ky * dt * 6));
      addFloater(state, player.x, player.y - 40, `-${HOLLOW.damage}`, '#ff5a4b');
      state.events.push('hurt');
    }
  }
  state.creatures = state.creatures.filter((c) => c.hp > 0);
}
