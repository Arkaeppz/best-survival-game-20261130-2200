// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the island. ?shot=cover|night|craft|storm (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
// window.__tide exposes the live state, for play-testing from the console.
import { BEST_KEY, PLAYER, STEP, VIEW, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createGame, groundAt, resetRun } from './world.js';
import { cycleProgress, isDaylight, phaseProgress, stepDayNight } from './daynight.js';
import { isFlooded, stepWeather } from './weather.js';
import { gatherHit, nearestNode, stepNodes } from './gathering.js';
import { craft, craftable, nearbyFire, recipes } from './crafting.js';
import { ghostValid, nearestFire, placeGhost, stepBuildings, tendFire } from './building.js';
import { nightCount, spawnHollow, stepCreatures } from './creatures.js';
import { stepCombat, trySwing } from './combat.js';
import { eat } from './inventory.js';
import { ACTION_CONFIRM, ACTION_CRAFT, ACTION_INTERACT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { craftMenuRowAt, hotbarSlotAt } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGame(createRandom(seed), seed);
const renderer = createRenderer(canvas, seed);
const audio = createAudio();
const input = createInput(canvas, state.camera);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best run then lasts this visit only.
  }
}

state.bestDays = readBest();

/** The mouse in view coordinates (the 1280x720 frame), for the hotbar and the menu. */
function mouseView() {
  const ratio = window.devicePixelRatio || 1;
  return {
    x: (input.mouse.x * ratio - renderer.view.x) / renderer.view.scale,
    y: (input.mouse.y * ratio - renderer.view.y) / renderer.view.scale,
  };
}

/** The mouse in world coordinates, for aiming and for the building ghost. */
function mouseWorld() {
  const mv = mouseView();
  const zoom = state.camera.zoom ?? 1;
  return { x: state.camera.x + mv.x / zoom, y: state.camera.y + mv.y / zoom };
}

/** The nearest campfire, lit or not, within reach. */
function nearestCampfire(range = 130) {
  let best = null;
  let bestD = range;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire') continue;
    const d = Math.hypot(b.x - state.player.x, b.y - state.player.y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

const NODE_HINTS = {
  palm: 'E — Chop the palm',
  rock: 'E — Break the rock',
  bush: 'E — Gather berries',
  drift: 'E — Take the driftwood',
  pool: 'E — Catch a fish',
};

/** One line of context for the keeper, bottom-left. */
function computeHint() {
  if (state.ghost) return 'Click to place · right-click to cancel';
  if (state.craftOpen) return 'Click a recipe, or press its number';
  const node = nearestNode(state);
  if (node) return NODE_HINTS[node.kind] ?? 'E — Gather';
  const fire = nearestCampfire();
  if (fire) return fire.lit ? 'E — Feed the fire (1 wood)' : 'E — Relight the fire (1 wood)';
  if (state.phase === 'night') return 'Night — stay in the firelight, keeper!';
  if (state.rain.active) return 'Rain — the fire burns three times as fast';
  if (state.inventory.wood < 5) return 'Gather wood, stone and berries — C to craft';
  return 'C — Craft a campfire before night';
}

/** Push the keeper out of nodes, buildings and the lighthouse: solid ground only. */
function collide() {
  const p = state.player;
  const solids = [];
  for (const node of state.nodes) {
    if (node.hp <= 0 || node.kind === 'bush' || node.kind === 'pool') continue;
    solids.push({ x: node.x, y: node.y, r: node.kind === 'palm' ? 16 : node.size ?? 24 });
  }
  for (const b of state.buildings) {
    solids.push({ x: b.x, y: b.y, r: b.kind === 'shelter' ? 56 : 28 });
  }
  solids.push({ x: 1200, y: 420, r: 40 });
  for (const s of solids) {
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    const min = s.r + PLAYER.radius;
    if (d > 0 && d < min) {
      p.x = s.x + (dx / d) * min;
      p.y = s.y + (dy / d) * min;
    }
  }
  // The island's edge: the keeper may wade the shallows, never swim away.
  const dx = (p.x - WORLD.width / 2) / (WORLD.width / 2);
  const dy = (p.y - WORLD.height / 2) / (WORLD.height / 2);
  const r = Math.sqrt(dx * dx + dy * dy);
  if (r > 1.02) {
    p.x = WORLD.width / 2 + (dx / r) * 1.02 * (WORLD.width / 2);
    p.y = WORLD.height / 2 + (dy / r) * 1.02 * (WORLD.height / 2);
  }
}

function stepGame(dt) {
  const p = state.player;
  const prevPhase = state.phase;

  // Hunger drains; an empty belly eats the keeper's health.
  p.hunger -= (100 / PLAYER.hungerSeconds) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.health -= PLAYER.starveDamage * dt;
  }
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.hitFlash > 0) p.hitFlash -= dt;

  // Move, wading slow through floodwater and the shallows.
  const vec = input.vector();
  let speed = PLAYER.speed;
  if (isFlooded(state, p.y)) speed *= 0.55;
  else if (groundAt(p.x, p.y) !== 'land') speed *= 0.7;
  p.moving = vec.x !== 0 || vec.y !== 0;
  p.x += vec.x * speed * dt;
  p.y += vec.y * speed * dt;
  collide();

  // Aim where the mouse points; the axe follows it.
  const mw = mouseWorld();
  state.mouseX = mw.x;
  state.mouseY = mw.y;
  p.facing = Math.atan2(mw.y - p.y, mw.x - p.x);

  // The ghost follows the mouse until it is set down.
  if (state.ghost) {
    state.ghost.x = mw.x;
    state.ghost.y = mw.y;
    state.ghost.valid = ghostValid(state, state.ghost);
  }

  // Day into night, and the Hollow out with it.
  const dawn = stepDayNight(state, dt);
  if (state.phase === 'night' && prevPhase !== 'night') {
    spawnHollow(state, nightCount(state.day));
  }
  if (dawn === 'dawn') {
    state.creatures = [];
    state.events.push('dawn');
  }
  // A slow trickle through the night, so the dark never feels empty.
  if (state.phase === 'night') {
    state.nightTimer = (state.nightTimer ?? 0) + dt;
    if (state.nightTimer > 25 && state.creatures.length < nightCount(state.day)) {
      state.nightTimer = 0;
      spawnHollow(state, 1);
    }
  }
  stepWeather(state, dt);
  stepBuildings(state, dt);
  stepNodes(state, dt);
  stepCombat(state, dt);
  stepCreatures(state, dt);

  // Holding the mouse keeps swinging.
  if (input.mouse.down) trySwing(state);

  // The camera follows the keeper, and shows the danger before it arrives.
  const tx = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  const ty = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 5);
  state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 5);
  state.camera.zoom = 1;

  // Sounds the step raised.
  for (const event of state.events) audio.play(event);
  state.events.length = 0;

  if (p.health <= 0) {
    p.health = 0;
    endGame();
  }
}

function doInteract() {
  const node = nearestNode(state);
  if (node) {
    gatherHit(state, node);
    return;
  }
  const fire = nearestCampfire();
  if (fire && state.inventory.wood > 0) tendFire(state, fire);
}

function doClick() {
  const mv = mouseView();
  const mw = mouseWorld();
  state.mouseX = mw.x;
  state.mouseY = mw.y;
  if (state.ghost) {
    placeGhost(state);
    return;
  }
  if (state.craftOpen) {
    const row = craftMenuRowAt(mv.x, mv.y);
    if (row !== null && row !== undefined) {
      const recipe = recipes()[row];
      if (recipe) craft(state, recipe);
      return;
    }
    if (mv.x > 500 || mv.y > 520) state.craftOpen = false;
    return;
  }
  const slot = hotbarSlotAt(mv.x, mv.y);
  if (slot === 'berry') {
    if (eat(state.inventory, state.player, 'berry') > 0) audio.play('eat');
    return;
  }
  if (slot === 'cooked') {
    if (eat(state.inventory, state.player, 'cooked') > 0) audio.play('eat');
    return;
  }
  if (slot === 'lamp') {
    if (state.player.lamp) {
      state.player.lampOn = !state.player.lampOn;
      audio.play('craft');
    }
    return;
  }
  if (slot) return;
  trySwing(state);
}

function doDigit(digit) {
  if (state.craftOpen) {
    const recipe = recipes()[digit - 1];
    if (recipe) craft(state, recipe);
    return;
  }
  if (digit === 1) {
    if (eat(state.inventory, state.player, 'berry') > 0) audio.play('eat');
  } else if (digit === 2) {
    if (eat(state.inventory, state.player, 'cooked') > 0) audio.play('eat');
  } else if (digit === 6) {
    if (state.player.lamp) {
      state.player.lampOn = !state.player.lampOn;
      audio.play('craft');
    }
  }
}

function startGame() {
  resetRun(state);
  state.screen = SCREEN_PLAY;
  state.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, state.player.x - VIEW.width / 2));
  state.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, state.player.y - VIEW.height / 2));
  state.camera.zoom = 1;
  audio.unlock();
  status.textContent = 'Playing. Gather by day — the Hollow come at night.';
}

function endGame() {
  state.screen = SCREEN_OVER;
  state.over = true;
  if (state.stats.daysSurvived > state.bestDays) {
    state.bestDays = state.stats.daysSurvived;
    saveBest(state.bestDays);
  }
  audio.play('over');
  status.textContent = `The fog took the keeper. ${state.stats.daysSurvived} days survived.`;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, computeHint(), cycleProgress(state), phaseProgress(state));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const inputRef = input;
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = inputRef.takeActions();
    const digit = inputRef.takeDigit();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) {
        startGame();
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_OVER) {
        startGame();
        screen = SCREEN_PLAY;
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_CRAFT) {
        state.craftOpen = !state.craftOpen;
        state.ghost = null;
        audio.play('craft');
      }
      if (actions & ACTION_INTERACT) doInteract();
      if (digit) doDigit(digit);
      if (inputRef.takeClick()) doClick();
      if (inputRef.takeRightClick()) state.ghost = null;
    }
    state.screen = screen;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    state.time += dt;
    handleActions();
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepGame(STEP);
        accumulator -= STEP;
        screen = state.screen;
      }
    } else {
      accumulator = 0;
      state.screen = screen;
      // The title screen still sways its palms and rolls its sea.
      if (screen === SCREEN_TITLE) {
        state.camera.x = 560;
        state.camera.y = 390;
        state.camera.zoom = 1;
      }
    }
    if (screen === SCREEN_OVER) screen = SCREEN_OVER;
    renderer.draw(state, screen, computeHint(), cycleProgress(state), phaseProgress(state));
  }

  // Leaving the tab pauses a running game rather than letting the night come unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      state.screen = screen;
      announce('Paused.');
    }
  });
  // The first gesture wakes the sound.
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce('Tidekeeper. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// A handle for play-testing from the console or a script.
window.__tide = {
  state,
  startGame,
  doInteract,
  doClick,
  craft,
  recipes,
  nearestNode,
  nearbyFire,
  isDaylight,
};

if (shot) runShot(shot);
else runGame();
