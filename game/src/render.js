// Drawing only: the island, the sea, the keeper, the Hollow, the buildings, the weather and
// the dark. The camera follows the keeper and shows the danger before it arrives; night is a
// darkness layer with holes cut where the firelight, the lamp and the lighthouse reach.

import { FONT, LIGHT, PALETTE, TIDE, VIEW, WORLD } from './config.js';
import { LIGHTHOUSE } from './world.js';
import { darkness } from './daynight.js';
import { shoreFlooded } from './weather.js';
import { drawHud, drawItemIcon } from './hud.js';
import { lightCircles } from './building.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The island's wobbly edge, fixed per seed so the shore never shifts between frames. */
function makeIslandEdge(seed) {
  let a = seed | 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const points = [];
  for (let i = 0; i < 48; i += 1) {
    const angle = (i / 48) * Math.PI * 2;
    const wobble = 1 + (rand() - 0.5) * 0.07;
    points.push({ angle, r: wobble });
  }
  return points;
}

export function createRenderer(canvas, seed) {
  const context = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightContext = lightCanvas.getContext('2d');
  const islandEdge = makeIslandEdge(seed);
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'center') {
    if (!fonts.has(size)) fonts.set(size, `700 ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function ellipsePath(cx, cy, rx, ry, edge) {
    context.beginPath();
    for (let i = 0; i <= 48; i += 1) {
      const p = edge[i % 48];
      const x = cx + Math.cos(p.angle) * rx * p.r;
      const y = cy + Math.sin(p.angle) * ry * p.r;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  }

  function drawSea(state) {
    const gradient = context.createLinearGradient(0, 0, 0, WORLD.height);
    gradient.addColorStop(0, PALETTE.seaDeep);
    gradient.addColorStop(1, '#1d4a5e');
    context.fillStyle = gradient;
    context.fillRect(0, 0, WORLD.width, WORLD.height);
    // Slow rolling swells, lighter where the water is shallow.
    context.strokeStyle = 'rgba(191, 227, 216, 0.25)';
    context.lineWidth = 3;
    for (let row = 0; row < 7; row += 1) {
      const y = 120 + row * 200;
      context.beginPath();
      for (let x = 0; x <= WORLD.width; x += 40) {
        const yy = y + Math.sin(x / 180 + state.time * 0.7 + row * 1.7) * 10;
        if (x === 0) context.moveTo(x, yy);
        else context.lineTo(x, yy);
      }
      context.stroke();
    }
  }

  function drawIsland(state) {
    // Sand, then grass, then the wet southern shore.
    ellipsePath(1200, 750, 1150, 700, islandEdge);
    context.fillStyle = PALETTE.sand;
    context.fill();
    ellipsePath(1200, 750, 940, 540, islandEdge);
    context.fillStyle = PALETTE.grass;
    context.fill();
    // Soft darker patches, so the field has shade and depth instead of one flat green.
    context.fillStyle = 'rgba(70, 110, 52, 0.20)';
    for (let i = 0; i < 14; i += 1) {
      const a = (i * 97.3 * Math.PI) / 180;
      const r = 0.25 + ((i * 0.53) % 0.7);
      const x = 1200 + Math.cos(a) * 900 * r;
      const y = 750 + Math.sin(a) * 500 * r;
      context.beginPath();
      context.ellipse(x, y, 90 + (i % 4) * 35, 46 + (i % 3) * 18, a, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = 'rgba(146, 184, 102, 0.18)';
    for (let i = 0; i < 10; i += 1) {
      const a = (i * 151.7 * Math.PI) / 180;
      const r = 0.3 + ((i * 0.41) % 0.6);
      const x = 1200 + Math.cos(a) * 880 * r;
      const y = 750 + Math.sin(a) * 490 * r;
      context.beginPath();
      context.ellipse(x, y, 60 + (i % 3) * 26, 32 + (i % 4) * 10, a * 1.3, 0, Math.PI * 2);
      context.fill();
    }
    // Grass tufts: three short blades each, thick enough to read as ground cover.
    context.strokeStyle = PALETTE.grassDark;
    context.lineWidth = 2.4;
    for (let i = 0; i < 340; i += 1) {
      const a = (i * 137.5 * Math.PI) / 180;
      const r = 0.12 + ((i * 0.37) % 0.85);
      const x = 1200 + Math.cos(a) * 930 * r;
      const y = 750 + Math.sin(a) * 530 * r;
      const lean = ((i * 29) % 7) - 3;
      context.beginPath();
      context.moveTo(x - 5, y);
      context.lineTo(x - 6 + lean, y - 11);
      context.moveTo(x, y);
      context.lineTo(x + lean, y - 14);
      context.moveTo(x + 5, y);
      context.lineTo(x + 6 + lean, y - 10);
      context.stroke();
    }
    // Fallen leaves, pebbles and tiny shore flowers, scattered for texture.
    for (let i = 0; i < 130; i += 1) {
      const a = (i * 197.9 * Math.PI) / 180;
      const r = 0.15 + ((i * 0.61) % 0.8);
      const x = 1200 + Math.cos(a) * 920 * r;
      const y = 750 + Math.sin(a) * 520 * r;
      if (i % 5 === 0) {
        context.fillStyle = '#e8e4f5';
        context.beginPath();
        context.arc(x, y, 2.6, 0, Math.PI * 2);
        context.arc(x + 5, y + 2, 2.2, 0, Math.PI * 2);
        context.fill();
      } else if (i % 3 === 0) {
        context.fillStyle = 'rgba(109, 138, 68, 0.8)';
        context.beginPath();
        context.ellipse(x, y, 6, 3, a, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = 'rgba(141, 141, 148, 0.55)';
        context.beginPath();
        context.arc(x, y, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    // The wet shore band, darker where the tide has been.
    context.save();
    ellipsePath(1200, 750, 1150, 700, islandEdge);
    context.clip();
    context.fillStyle = PALETTE.sandWet;
    context.fillRect(0, TIDE.floodY - 60, WORLD.width, WORLD.height - TIDE.floodY + 60);
    context.restore();
    // Flooded water over the low shore.
    if (shoreFlooded(state)) {
      context.fillStyle = 'rgba(46, 111, 126, 0.55)';
      context.fillRect(0, TIDE.floodY, WORLD.width, WORLD.height - TIDE.floodY);
      context.strokeStyle = 'rgba(191, 227, 216, 0.5)';
      context.lineWidth = 2;
      for (let i = 0; i < 12; i += 1) {
        const y = TIDE.floodY + 20 + i * 18;
        context.beginPath();
        for (let x = 0; x <= WORLD.width; x += 60) {
          const yy = y + Math.sin(x / 140 + state.time * 1.4 + i) * 4;
          if (x === 0) context.moveTo(x, yy);
          else context.lineTo(x, yy);
        }
        context.stroke();
      }
    }
  }

  function drawNode(state, node) {
    const { x, y } = node;
    if (node.kind === 'palm') {
      const sway = Math.sin(state.time * 0.9 + node.sway) * 0.06;
      context.strokeStyle = PALETTE.palmTrunk;
      context.lineWidth = 9;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + 6, y - 34, x + 14, y - 62);
      context.stroke();
      // Ring bands up the trunk.
      context.strokeStyle = 'rgba(90, 55, 25, 0.5)';
      context.lineWidth = 2;
      for (const t of [0.25, 0.5, 0.75]) {
        const bx = x + 11 * t;
        const by = y - 56 * t;
        context.beginPath();
        context.moveTo(bx - 4, by);
        context.lineTo(bx + 4, by - 3);
        context.stroke();
      }
      const topX = x + 14;
      const topY = y - 62;
      // Nuts tucked under the crown, drawn before the fronds so the leaves overlap them.
      context.fillStyle = '#6e4a26';
      context.beginPath();
      context.arc(topX + 5, topY + 7, 4, 0, Math.PI * 2);
      context.arc(topX - 5, topY + 8, 4, 0, Math.PI * 2);
      context.fill();
      // Fronds: thin tapered slivers that arc out and droop — a dark under-layer, then the lit one.
      const frond = (a, len, color) => {
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(topX, topY);
        context.quadraticCurveTo(
          topX + Math.cos(a) * len * 0.62, topY + Math.sin(a) * len * 0.62 - 7,
          topX + Math.cos(a) * len, topY + Math.sin(a) * len + 22,
        );
        context.quadraticCurveTo(
          topX + Math.cos(a) * len * 0.45, topY + Math.sin(a) * len * 0.45 + 3,
          topX, topY,
        );
        context.fill();
      };
      for (let i = 0; i < 7; i += 1) {
        frond(-Math.PI / 2 + (i - 3) * 0.52 + sway + 0.1, 44 + ((i * 5) % 3) * 4, PALETTE.palmLeafDark);
      }
      for (let i = 0; i < 7; i += 1) {
        frond(-Math.PI / 2 + (i - 3) * 0.52 + sway, 42 + ((i * 3) % 3) * 4, PALETTE.palmLeaf);
      }
      if (node.hp < node.maxHp) drawNodeHealth(node, x, y - 84);
    } else if (node.kind === 'rock') {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.ellipse(x, y + 4, node.size, node.size * 0.62, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.ellipse(x - 4, y, node.size * 0.85, node.size * 0.55, -0.2, 0, Math.PI * 2);
      context.fill();
      if (node.hp < node.maxHp) drawNodeHealth(node, x, y - node.size - 14);
    } else if (node.kind === 'bush') {
      context.fillStyle = '#3f7038';
      context.beginPath();
      context.arc(x - 12, y, 18, 0, Math.PI * 2);
      context.arc(x + 12, y, 18, 0, Math.PI * 2);
      context.arc(x, y - 12, 20, 0, Math.PI * 2);
      context.fill();
      if (node.hp > 0) {
        context.fillStyle = PALETTE.berry;
        for (const [ox, oy] of [[-14, -6], [4, -16], [16, 2], [-2, 4]]) {
          context.beginPath();
          context.arc(x + ox, y + oy, 5, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else if (node.kind === 'drift') {
      context.save();
      context.translate(x, y);
      context.rotate(node.angle);
      context.fillStyle = '#a06835';
      context.fillRect(-34, -7, 68, 14);
      context.fillStyle = '#7a4a22';
      context.fillRect(-34, 0, 68, 7);
      context.restore();
    } else if (node.kind === 'pool') {
      context.fillStyle = 'rgba(46, 111, 126, 0.9)';
      context.beginPath();
      context.ellipse(x, y, 52, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.seaFoam;
      context.lineWidth = 2;
      context.stroke();
      for (let i = 0; i < node.fish; i += 1) {
        const fx = x - 24 + i * 22 + Math.sin(state.time * 2 + i * 2) * 4;
        const fy = y + Math.cos(state.time * 1.6 + i) * 5;
        context.fillStyle = '#7fb8c9';
        context.beginPath();
        context.ellipse(fx, fy, 9, 4.5, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawNodeHealth(node, x, y) {
    context.fillStyle = 'rgba(0,0,0,0.5)';
    context.fillRect(x - 20, y, 40, 6);
    context.fillStyle = '#ffd76a';
    context.fillRect(x - 20, y, 40 * (node.hp / node.maxHp), 6);
  }

  function drawLighthouse(state) {
    const { x, y } = LIGHTHOUSE;
    const dark = darkness(state);
    // Tower: red and white bands, a gallery and a lamp room.
    context.fillStyle = PALETTE.lighthouseWhite;
    context.fillRect(x - 26, y - 150, 52, 150);
    context.fillStyle = PALETTE.lighthouseRed;
    context.fillRect(x - 26, y - 120, 52, 22);
    context.fillRect(x - 26, y - 66, 52, 22);
    context.fillStyle = '#2c2c34';
    context.fillRect(x - 32, y - 172, 64, 24);
    context.fillStyle = dark > 0.25 ? '#ffe9a8' : '#9aa0ab';
    context.fillRect(x - 20, y - 168, 40, 16);
    context.fillStyle = '#2c2c34';
    context.beginPath();
    context.moveTo(x - 34, y - 172);
    context.lineTo(x, y - 196);
    context.lineTo(x + 34, y - 172);
    context.closePath();
    context.fill();
    // The beam sweeps the sea once the light is on.
    if (dark > 0.2) {
      const angle = state.time * 0.45;
      const beam = context.createLinearGradient(x, y - 160, x + Math.cos(angle) * 700, y - 160 + Math.sin(angle) * 700);
      beam.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
      beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(x, y - 160);
      context.arc(x, y - 160, 700, angle - 0.09, angle + 0.09);
      context.closePath();
      context.fill();
    }
  }

  function drawBuilding(state, b) {
    const { x, y } = b;
    if (b.kind === 'campfire') {
      context.fillStyle = PALETTE.rockDark;
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        context.beginPath();
        context.arc(x + Math.cos(a) * 24, y + Math.sin(a) * 12, 7, 0, Math.PI * 2);
        context.fill();
      }
      context.strokeStyle = '#6e4423';
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(x - 14, y - 8);
      context.lineTo(x + 14, y + 8);
      context.moveTo(x + 14, y - 8);
      context.lineTo(x - 14, y + 8);
      context.stroke();
      if (b.lit) {
        const flicker = Math.sin(state.time * 9 + x) * 2 + Math.sin(state.time * 23) * 1.5;
        context.fillStyle = PALETTE.fire;
        context.beginPath();
        context.moveTo(x - 12, y);
        context.quadraticCurveTo(x - 8, y - 26 - flicker, x, y - 34 - flicker);
        context.quadraticCurveTo(x + 8, y - 26 - flicker, x + 12, y);
        context.closePath();
        context.fill();
        context.fillStyle = PALETTE.fireCore;
        context.beginPath();
        context.moveTo(x - 6, y);
        context.quadraticCurveTo(x - 4, y - 14 - flicker, x, y - 20 - flicker);
        context.quadraticCurveTo(x + 4, y - 14 - flicker, x + 6, y);
        context.closePath();
        context.fill();
        // Embers drifting up.
        context.fillStyle = 'rgba(255, 154, 60, 0.8)';
        for (let i = 0; i < 4; i += 1) {
          const t = (state.time * 0.5 + i * 0.27) % 1;
          context.beginPath();
          context.arc(x + Math.sin(i * 7 + state.time) * 10, y - 10 - t * 46, 2, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else if (b.kind === 'fence') {
      context.fillStyle = '#8a5a33';
      context.fillRect(x - 26, y - 22, 8, 34);
      context.fillRect(x + 18, y - 22, 8, 34);
      context.fillStyle = '#a06835';
      context.fillRect(x - 28, y - 18, 56, 7);
      context.fillRect(x - 28, y - 4, 56, 7);
      if (b.hp < 30) {
        context.fillStyle = 'rgba(0,0,0,0.5)';
        context.fillRect(x - 28, y - 30, 56, 5);
        context.fillStyle = '#ffd76a';
        context.fillRect(x - 28, y - 30, 56 * (b.hp / 30), 5);
      }
    } else if (b.kind === 'shelter') {
      context.fillStyle = '#7a5a2e';
      context.fillRect(x - 44, y - 30, 88, 42);
      context.fillStyle = '#8a6a3a';
      context.beginPath();
      context.moveTo(x - 54, y - 28);
      context.lineTo(x, y - 78);
      context.lineTo(x + 54, y - 28);
      context.closePath();
      context.fill();
      context.strokeStyle = '#5d4423';
      context.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(x + i * 18, y - 30 - Math.abs(i) * -2 - 44 + Math.abs(i) * 9);
        context.lineTo(x + i * 18, y - 28);
        context.stroke();
      }
      context.fillStyle = '#3a2c18';
      context.fillRect(x - 12, y - 22, 24, 34);
      context.fillStyle = 'rgba(255, 215, 106, 0.9)';
      context.fillRect(x - 32, y - 18, 10, 10);
      context.fillRect(x + 22, y - 18, 10, 10);
    }
  }

  function drawGhost(state) {
    const ghost = state.ghost;
    if (!ghost) return;
    context.save();
    context.globalAlpha = 0.75;
    drawBuilding(state, { ...ghost, fuel: 100, lit: ghost.kind === 'campfire', hp: 30 });
    context.restore();
    context.strokeStyle = ghost.valid ? '#6fbf5a' : '#ff5a4b';
    context.lineWidth = 3;
    context.setLineDash([8, 6]);
    context.beginPath();
    context.arc(ghost.x, ghost.y, ghost.kind === 'shelter' ? 62 : 40, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  }

  function drawHollow(state, c) {
    const wobble = Math.sin(c.wobble) * 4;
    // A cold halo of mist around the body, so the silhouette reads even in the dark.
    const halo = context.createRadialGradient(c.x, c.y, 6, c.x, c.y, 58);
    halo.addColorStop(0, 'rgba(191, 233, 255, 0.20)');
    halo.addColorStop(1, 'rgba(191, 233, 255, 0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(c.x, c.y, 58, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = c.flash > 0 ? '#e8e4f5' : PALETTE.hollow;
    context.beginPath();
    context.ellipse(c.x, c.y + wobble * 0.4, 30 + wobble, 40 - wobble * 0.5, 0, 0, Math.PI * 2);
    context.fill();
    // Mist trailing off the body.
    context.fillStyle = 'rgba(36, 29, 51, 0.55)';
    context.beginPath();
    context.ellipse(c.x - 12, c.y + 30, 20, 11, 0, 0, Math.PI * 2);
    context.ellipse(c.x + 14, c.y + 33, 17, 10, 0, 0, Math.PI * 2);
    context.fill();
    // Two glowing eyes, fixed on the keeper, with a pale glare around each.
    const eyeDx = (state.player.x - c.x) / (Math.hypot(state.player.x - c.x, state.player.y - c.y) || 1);
    const eyeDy = (state.player.y - c.y) / (Math.hypot(state.player.x - c.x, state.player.y - c.y) || 1);
    context.fillStyle = 'rgba(191, 233, 255, 0.35)';
    context.beginPath();
    context.arc(c.x - 10 + eyeDx * 4, c.y - 9 + eyeDy * 4, 9, 0, Math.PI * 2);
    context.arc(c.x + 10 + eyeDx * 4, c.y - 9 + eyeDy * 4, 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.hollowEye;
    context.beginPath();
    context.arc(c.x - 10 + eyeDx * 4, c.y - 9 + eyeDy * 4, 5.2, 0, Math.PI * 2);
    context.arc(c.x + 10 + eyeDx * 4, c.y - 9 + eyeDy * 4, 5.2, 0, Math.PI * 2);
    context.fill();
    if (c.hp < c.maxHp) {
      context.fillStyle = 'rgba(0,0,0,0.5)';
      context.fillRect(c.x - 26, c.y - 56, 52, 6);
      context.fillStyle = PALETTE.hollowEye;
      context.fillRect(c.x - 26, c.y - 56, 52 * (c.hp / c.maxHp), 6);
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    if (p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0) return;
    const { x, y } = p;
    // Drawn larger than the collision radius so the keeper reads at a glance.
    context.save();
    context.translate(x, y);
    context.scale(1.45, 1.45);
    context.translate(-x, -y);
    const moving = p.moving;
    const step = moving ? Math.sin(state.time * 12) * 5 : 0;
    // Legs.
    context.fillStyle = '#3a2c18';
    context.fillRect(x - 9, y + 8 + step, 7, 12);
    context.fillRect(x + 2, y + 8 - step, 7, 12);
    // Yellow keeper's coat.
    context.fillStyle = PALETTE.keeperCoat;
    context.beginPath();
    context.moveTo(x - 13, y + 12);
    context.quadraticCurveTo(x - 15, y - 12, x, y - 14);
    context.quadraticCurveTo(x + 15, y - 12, x + 13, y + 12);
    context.closePath();
    context.fill();
    context.fillStyle = '#d9a400';
    context.fillRect(x - 13, y + 4, 26, 3);
    // Head and sou'wester hat.
    context.fillStyle = PALETTE.keeperSkin;
    context.beginPath();
    context.arc(x, y - 22, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.keeperHat;
    context.beginPath();
    context.arc(x, y - 26, 11, Math.PI, 0);
    context.fill();
    context.fillRect(x - 14, y - 27, 28, 4);
    // The axe, swung by the swing's progress.
    const armAngle = p.facing;
    let swingAngle = 0;
    if (p.swing > 0) {
      const duration = p.hasAxe ? 0.3 : 0.45;
      const progress = 1 - p.swing / duration;
      swingAngle = -1.1 + progress * 2.2;
    }
    const axeAngle = armAngle + swingAngle;
    const handX = x + Math.cos(armAngle) * 14;
    const handY = y - 4 + Math.sin(armAngle) * 14;
    context.strokeStyle = '#6e4423';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(handX, handY);
    context.lineTo(handX + Math.cos(axeAngle) * 26, handY + Math.sin(axeAngle) * 26);
    context.stroke();
    context.fillStyle = '#c9ced6';
    const hx = handX + Math.cos(axeAngle) * 26;
    const hy = handY + Math.sin(axeAngle) * 26;
    context.save();
    context.translate(hx, hy);
    context.rotate(axeAngle);
    context.beginPath();
    context.moveTo(-4, -3);
    context.lineTo(3, -10);
    context.quadraticCurveTo(12, -6, 12, 0);
    context.quadraticCurveTo(12, 6, 3, 10);
    context.lineTo(-4, 3);
    context.closePath();
    context.fill();
    context.restore();
    // The ember lamp, when it is lit and carried.
    if (p.lampOn) {
      context.fillStyle = '#ffd76a';
      context.beginPath();
      context.arc(x - Math.cos(armAngle) * 16, y - 4 - Math.sin(armAngle) * 16, 6, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#8a6a3a';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x - Math.cos(armAngle) * 16, y - 4 - Math.sin(armAngle) * 16, 8, 0, Math.PI * 2);
      context.stroke();
    }
    if (p.hitFlash > 0) {
      context.fillStyle = `rgba(255, 90, 75, ${Math.min(0.5, p.hitFlash)})`;
      context.beginPath();
      context.arc(x, y - 8, 24, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawPickups(state) {
    for (const p of state.pickups) {
      const t = p.t / p.duration;
      const x = p.x + (state.player.x - p.x) * t;
      const y = p.y - 20 + (state.player.y - 14 - (p.y - 20)) * t - Math.sin(t * Math.PI) * 40;
      drawItemIcon(context, p.kind, x, y, 26);
    }
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      const t = f.t / f.life;
      context.globalAlpha = 1 - t;
      text(` ${f.text} `, f.x, f.y - t * 36, 21, f.color);
      context.globalAlpha = 1;
    }
  }

  function drawSlashes(state) {
    for (const s of state.slashes) {
      const t = s.t / s.life;
      context.save();
      context.globalAlpha = 1 - t;
      context.strokeStyle = '#fff7d6';
      context.lineWidth = 7 - t * 4;
      context.beginPath();
      context.arc(s.x, s.y, 72 + t * 30, s.angle - 0.9, s.angle + 0.9);
      context.stroke();
      context.restore();
    }
  }

  function drawRain(state) {
    if (state.rain.intensity <= 0) return;
    context.save();
    context.strokeStyle = `rgba(174, 205, 230, ${0.4 * state.rain.intensity})`;
    context.lineWidth = 1.5;
    const count = Math.floor(110 * state.rain.intensity);
    for (let i = 0; i < count; i += 1) {
      const seedX = (i * 197.3) % VIEW.width;
      const seedY = (i * 311.7) % VIEW.height;
      const fall = (state.time * 900 + i * 53) % (VIEW.height + 80);
      const x = (seedX + fall * 0.18) % VIEW.width;
      const y = (seedY + fall) % (VIEW.height + 40) - 20;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 6, y + 18);
      context.stroke();
    }
    context.restore();
  }

  function drawDarkness(state) {
    const dark = darkness(state);
    if (dark <= 0.01) return;
    const lc = lightContext;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, VIEW.width, VIEW.height);
    // The night itself.
    lc.fillStyle = `rgba(8, 12, 30, ${dark * 0.87})`;
    lc.fillRect(0, 0, VIEW.width, VIEW.height);
    lc.globalCompositeOperation = 'destination-out';
    // The keeper can always see a little way around their feet.
    const zoom = state.camera.zoom ?? 1;
    const px = (state.player.x - state.camera.x) * zoom;
    const py = (state.player.y - state.camera.y) * zoom;
    let gradient = lc.createRadialGradient(px, py, 10, px, py, 140 * zoom);
    gradient.addColorStop(0, 'rgba(0,0,0,0.9)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = gradient;
    lc.beginPath();
    lc.arc(px, py, 140 * zoom, 0, Math.PI * 2);
    lc.fill();
    for (const light of lightCircles(state)) {
      const lx = (light.x - state.camera.x) * zoom;
      const ly = (light.y - state.camera.y) * zoom;
      const flicker = light.radius * zoom * (0.96 + Math.sin(state.time * 7 + light.x) * 0.03);
      gradient = lc.createRadialGradient(lx, ly, 10, lx, ly, flicker);
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = gradient;
      lc.beginPath();
      lc.arc(lx, ly, flicker, 0, Math.PI * 2);
      lc.fill();
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(lightCanvas, 0, 0, canvas.width, canvas.height);
  }

  function drawSkyTint(state) {
    const { phase, phaseT } = state;
    let color = null;
    if (phase === 'dusk') color = `rgba(255, 122, 60, ${0.1 * (phaseT / 20)})`;
    else if (phase === 'dawn') color = `rgba(255, 180, 90, ${0.1 * (1 - phaseT / 20)})`;
    else if (phase === 'night') color = 'rgba(40, 50, 120, 0.06)';
    if (!color) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  /** Paint one frame: the world through the camera, then the HUD on top. */
  function draw(state, screen, hint, cycle, phase) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const zoom = state.camera.zoom ?? 1;
    const vw = VIEW.width / zoom;
    const vh = VIEW.height / zoom;
    const ws = view.scale * zoom;
    context.setTransform(ws, 0, 0, ws, view.x - state.camera.x * ws, view.y - state.camera.y * ws);
    // The camera shows the world through a 1280x720 window (wider in shot mode).
    context.save();
    context.beginPath();
    context.rect(state.camera.x, state.camera.y, vw, vh);
    context.clip();
    drawSea(state);
    drawIsland(state);
    for (const node of state.nodes) drawNode(state, node);
    for (const b of state.buildings) drawBuilding(state, b);
    drawGhost(state);
    drawLighthouse(state);
    // Creatures and keeper, sorted so the lower one stands in front.
    const actors = [...state.creatures.map((c) => ({ y: c.y, draw: () => drawHollow(state, c) })), { y: state.player.y, draw: () => drawPlayer(state) }];
    actors.sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.draw();
    drawPickups(state);
    drawSlashes(state);
    drawFloaters(state);
    context.restore();
    drawSkyTint(state);
    drawDarkness(state);
    // Rain and HUD live in view space, above the dark.
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRain(state);
    drawHud(context, state, screen, hint, cycle, phase);
    void hint;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
