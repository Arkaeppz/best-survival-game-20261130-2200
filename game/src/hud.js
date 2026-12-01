// The HUD and the menus, drawn in the same art as the world: cream text on dark driftwood
// panels, amber edges. Health and hunger bars top-left, the day dial top-centre, the weather
// top-right, the hotbar along the bottom, and the crafting workbench when it is open.

import { FONT, PALETTE, RECIPES, VIEW } from './config.js';
import { craftable } from './crafting.js';

const HOTBAR = ['wood', 'stone', 'berry', 'fish', 'cooked', 'lamp'];
const SLOT = 56;
const GAP = 8;

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function text(context, value, x, y, size, color, align = 'left', weight = '') {
  context.font = `${weight} ${size}px ${FONT}`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(value, x, y);
}

/** The little glyph for an item: a log, a stone, berries, a fish, a cooked fish, a lamp. */
export function drawItemIcon(context, item, x, y, size) {
  const s = size;
  if (item === 'wood') {
    context.fillStyle = '#a06835';
    context.fillRect(x - s / 2, y - s / 6, s, s / 3);
    context.fillStyle = '#d9a05b';
    context.beginPath();
    context.arc(x + s / 2, y, s / 6, 0, Math.PI * 2);
    context.fill();
  } else if (item === 'stone') {
    context.fillStyle = PALETTE.rock;
    context.beginPath();
    context.arc(x, y, s / 2.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.rockDark;
    context.beginPath();
    context.arc(x - s / 6, y + s / 6, s / 5, 0, Math.PI * 2);
    context.fill();
  } else if (item === 'berry') {
    context.fillStyle = PALETTE.berry;
    for (const [ox, oy] of [[-s / 5, -s / 6], [s / 5, -s / 6], [0, s / 5]]) {
      context.beginPath();
      context.arc(x + ox, y + oy, s / 5.5, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = PALETTE.palmLeafDark;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, y - s / 3);
    context.lineTo(x + s / 4, y - s / 2);
    context.stroke();
  } else if (item === 'fish' || item === 'cooked') {
    context.fillStyle = item === 'cooked' ? '#e8913a' : '#7fb8c9';
    context.beginPath();
    context.ellipse(x, y, s / 2.2, s / 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x + s / 2.2, y);
    context.lineTo(x + s / 1.5, y - s / 4);
    context.lineTo(x + s / 1.5, y + s / 4);
    context.closePath();
    context.fill();
    context.fillStyle = '#123';
    context.beginPath();
    context.arc(x - s / 5, y - s / 14, 1.6, 0, Math.PI * 2);
    context.fill();
  } else if (item === 'lamp') {
    context.fillStyle = '#ffd76a';
    context.beginPath();
    context.arc(x, y, s / 3.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#ffd76a';
    context.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      context.beginPath();
      context.moveTo(x + Math.cos(a) * s / 2.4, y + Math.sin(a) * s / 2.4);
      context.lineTo(x + Math.cos(a) * s / 1.8, y + Math.sin(a) * s / 1.8);
      context.stroke();
    }
  }
}

function drawBar(context, x, y, w, h, label, value, max, color) {
  context.fillStyle = 'rgba(10, 14, 24, 0.55)';
  roundRect(context, x - 8, y - 22, w + 16, h + 30, 8);
  context.fill();
  text(context, label, x, y, 15, PALETTE.text, 'left', '700');
  text(context, `${Math.ceil(value)}`, x + w, y, 15, PALETTE.text, 'right', '700');
  context.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(context, x, y + 4, w, h, 5);
  context.fill();
  context.fillStyle = color;
  roundRect(context, x, y + 4, Math.max(0, (w * value) / max), h, 5);
  context.fill();
  context.strokeStyle = 'rgba(244, 234, 210, 0.35)';
  context.lineWidth = 1;
  roundRect(context, x, y + 4, w, h, 5);
  context.stroke();
}

function drawDayDial(context, state, cycleProgress, phaseProgress) {
  const cx = VIEW.width / 2;
  const w = 260;
  const x = cx - w / 2;
  const y = 18;
  context.fillStyle = 'rgba(10, 14, 24, 0.55)';
  roundRect(context, x - 10, y - 6, w + 20, 52, 8);
  context.fill();
  const phaseNames = { day: 'DAY', dusk: 'DUSK', night: 'NIGHT', dawn: 'DAWN' };
  text(context, `DAY ${state.day}  ·  ${phaseNames[state.phase]}`, cx, y + 18, 19, PALETTE.text, 'center', '700');
  // The dial: gold for day, violet for night, a marker for where in the cycle we are.
  const gradient = context.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, '#ffcf5e');
  gradient.addColorStop(0.55, '#ff9a3c');
  gradient.addColorStop(0.62, '#7a5a9e');
  gradient.addColorStop(0.9, '#2c2350');
  gradient.addColorStop(1, '#ffcf5e');
  context.fillStyle = gradient;
  roundRect(context, x, y + 26, w, 8, 4);
  context.fill();
  const mx = x + cycleProgress * w;
  context.fillStyle = '#fff';
  context.beginPath();
  context.arc(mx, y + 30, 6, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#123';
  context.lineWidth = 1.5;
  context.stroke();
  void phaseProgress;
}

/** The run's goal, stated on screen the way the island states it: keep a light lit. */
function drawObjective(context) {
  const cx = VIEW.width / 2;
  const w = 356;
  const y = 72;
  context.fillStyle = 'rgba(10, 14, 24, 0.55)';
  roundRect(context, cx - w / 2, y, w, 25, 7);
  context.fill();
  text(context, 'SURVIVE THE HOLLOW  ·  KEEP THE LIGHT LIT', cx, y + 17, 13, '#ffd76a', 'center', '700');
}

function drawWeather(context, state) {
  const label = state.rain.active ? '☂ RAIN' : state.tide > 0.55 ? '≈ HIGH TIDE' : '☀ CLEAR';
  const color = state.rain.active ? '#9ecfff' : PALETTE.text;
  text(context, label, VIEW.width - 24, 36, 17, color, 'right', '700');
  text(context, `HOLLOW SLAIN ${state.stats.kills}`, VIEW.width - 24, 60, 15, PALETTE.muted, 'right');
}

function drawHotbar(context, state) {
  const total = HOTBAR.length * SLOT + (HOTBAR.length - 1) * GAP;
  const startX = (VIEW.width - total) / 2;
  const y = VIEW.height - SLOT - 14;
  HOTBAR.forEach((item, index) => {
    const x = startX + index * (SLOT + GAP);
    const isLamp = item === 'lamp';
    const has = isLamp ? state.player.lamp : (state.inventory[item] ?? 0) > 0;
    context.fillStyle = has ? 'rgba(30, 38, 56, 0.92)' : 'rgba(18, 24, 38, 0.6)';
    roundRect(context, x, y, SLOT, SLOT, 9);
    context.fill();
    context.strokeStyle = index === 0 ? PALETTE.panelEdge : 'rgba(244, 234, 210, 0.25)';
    context.lineWidth = index === 0 ? 2.5 : 1.5;
    roundRect(context, x, y, SLOT, SLOT, 9);
    context.stroke();
    if (has || isLamp) {
      context.globalAlpha = isLamp && !state.player.lamp ? 0.3 : 1;
      drawItemIcon(context, item, x + SLOT / 2, y + SLOT / 2 - 4, 30);
      context.globalAlpha = 1;
    }
    if (!isLamp) {
      text(context, String(state.inventory[item] ?? 0), x + SLOT - 7, y + SLOT - 7, 17, PALETTE.text, 'right', '700');
    } else if (state.player.lamp) {
      text(context, state.player.lampOn ? 'ON' : 'OFF', x + SLOT / 2, y + SLOT - 8, 13, state.player.lampOn ? '#ffd76a' : PALETTE.muted, 'center', '700');
    }
    text(context, String(index + 1), x + 7, y + 16, 12, PALETTE.muted, 'left');
  });
}

function drawHint(context, hint) {
  if (!hint) return;
  text(context, hint, 24, VIEW.height - 24, 16, PALETTE.text, 'left', '600');
}

function drawCraftMenu(context, state) {
  const x = 24;
  const y = 118;
  const w = 452;
  const rowH = 62;
  const h = 44 + RECIPES.length * rowH + 16;
  context.fillStyle = PALETTE.panel;
  roundRect(context, x, y, w, h, 12);
  context.fill();
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 2;
  roundRect(context, x, y, w, h, 12);
  context.stroke();
  text(context, 'CRAFT  —  C to close', x + 18, y + 30, 19, PALETTE.text, 'left', '700');
  RECIPES.forEach((recipe, index) => {
    const ry = y + 44 + index * rowH;
    const check = craftable(state, recipe);
    context.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
    context.fillRect(x + 8, ry, w - 16, rowH - 4);
    text(context, `${index + 1}`, x + 20, ry + 26, 16, PALETTE.muted, 'left', '700');
    text(context, recipe.name, x + 44, ry + 24, 18, check.ok ? PALETTE.text : PALETTE.muted, 'left', '700');
    // The second line is the recipe's note — or, when it cannot be made, the reason why.
    text(context, check.ok ? recipe.desc : check.reason, x + 44, ry + 46, 13, check.ok ? PALETTE.muted : PALETTE.danger, 'left');
    let cx = x + w - 18;
    for (const [item, amount] of Object.entries(recipe.cost).reverse()) {
      const afford = (state.inventory[item] ?? 0) >= amount;
      text(context, `${amount}`, cx, ry + 26, 16, afford ? PALETTE.text : PALETTE.danger, 'right', '700');
      drawItemIcon(context, item, cx - 26, ry + 18, 22);
      cx -= 62;
    }
  });
}

function drawPanel(context, title, lines, prompt) {
  const w = 620;
  const lineH = 30;
  const h = 150 + lines.length * lineH + 66;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  context.fillStyle = PALETTE.panel;
  roundRect(context, x, y, w, h, 14);
  context.fill();
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 2;
  roundRect(context, x, y, w, h, 14);
  context.stroke();
  text(context, title, VIEW.width / 2, y + 64, 42, PALETTE.text, 'center', '800');
  lines.forEach((line, index) => {
    text(context, line, VIEW.width / 2, y + 112 + index * lineH, 19, PALETTE.muted, 'center');
  });
  text(context, prompt, VIEW.width / 2, y + h - 32, 20, '#ffd76a', 'center', '700');
}

/** Which hotbar slot sits under view point (x, y), or null. */
export function hotbarSlotAt(x, y) {
  const total = HOTBAR.length * SLOT + (HOTBAR.length - 1) * GAP;
  const startX = (VIEW.width - total) / 2;
  const hy = VIEW.height - SLOT - 14;
  if (y < hy || y > hy + SLOT) return null;
  const index = Math.floor((x - startX) / (SLOT + GAP));
  if (index < 0 || index >= HOTBAR.length) return null;
  const sx = startX + index * (SLOT + GAP);
  if (x < sx || x > sx + SLOT) return null;
  return HOTBAR[index];
}

/** Which craft-menu row sits under view point (x, y), or null. */
export function craftMenuRowAt(x, y) {
  const mx = 24;
  const my = 118;
  const mw = 452;
  const rowH = 62;
  if (x < mx || x > mx + mw || y < my + 44) return null;
  const index = Math.floor((y - (my + 44)) / rowH);
  if (index < 0 || index >= RECIPES.length) return null;
  return index;
}

/** Paint the HUD and any open panel, in view coordinates (1280x720). */
export function drawHud(context, state, screen, hint, cycle, phase) {
  // Hurt flash: a red edge closing in when the keeper is hit.
  if (state.player.hitFlash > 0) {
    const a = Math.min(0.5, state.player.hitFlash);
    const gradient = context.createRadialGradient(640, 360, 300, 640, 360, 720);
    gradient.addColorStop(0, 'rgba(229, 83, 75, 0)');
    gradient.addColorStop(1, `rgba(229, 83, 75, ${a})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Low health: a slow pulse at the edges.
  if (state.player.health < 30 && screen === 'play') {
    const pulse = 0.12 + 0.08 * Math.sin(state.time * 4);
    const gradient = context.createRadialGradient(640, 360, 320, 640, 360, 720);
    gradient.addColorStop(0, 'rgba(229, 83, 75, 0)');
    gradient.addColorStop(1, `rgba(229, 83, 75, ${pulse})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  if (screen === 'title') {
    drawPanel(context, 'TIDEKEEPER', [
      'A lighthouse keeper, stranded on a tidal island.',
      'Gather wood, stone and berries by day. Build a campfire,',
      'raise a shelter, keep a lamp lit — the Hollow come at night,',
      'and only firelight holds them back.',
      '',
      'Move WASD / arrows · Click swing & gather · E interact',
      'C craft · 1 berries · 2 cooked fish · 6 lamp · P pause',
      state.bestDays > 0 ? `Best run: ${state.bestDays} day${state.bestDays === 1 ? '' : 's'}` : '',
    ], 'Click or press Space to begin');
    return;
  }

  const healthColor = state.player.health > 50 ? PALETTE.healthGood : state.player.health > 25 ? PALETTE.hunger : PALETTE.health;
  drawBar(context, 24, 42, 250, 16, 'HEALTH', state.player.health, 100, healthColor);
  drawBar(context, 24, 88, 250, 16, 'HUNGER', state.player.hunger, 100, PALETTE.hunger);
  drawDayDial(context, state, cycle, phase);
  if (screen === 'play') drawObjective(context);
  drawWeather(context, state);
  drawHotbar(context, state);
  drawHint(context, hint);

  if (state.craftOpen) drawCraftMenu(context, state);
  if (state.ghost) {
    text(context, 'Click to place  ·  right-click to cancel', VIEW.width / 2, VIEW.height - 84, 16, PALETTE.text, 'center', '700');
  }
  if (screen === 'paused') {
    drawPanel(context, 'PAUSED', ['The island waits. The tide does not.'], 'Press P to carry on');
  }
  if (screen === 'over') {
    drawPanel(context, 'THE FOG TOOK THE KEEPER', [
      `Days survived: ${state.stats.daysSurvived}`,
      `Gathered ${state.stats.gathered} · Built ${state.stats.built} · Hollow slain ${state.stats.kills}`,
      state.bestDays > 0 ? `Best run: ${state.bestDays} day${state.bestDays === 1 ? '' : 's'}` : '',
    ], 'Press R or click to try again');
  }
}
