// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat autumn shapes (a turkey, the farmer, ovens, carving knives, corn cobs),
// canvas text for the HUD and the panels. Text that holds a number is rebuilt only when
// the number changes, so a frame allocates nothing.
import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE } from './config.js';
import { KIND_CORN } from './world.js';
import { OVEN_HOT, OVEN_WARMING } from './oven.js';
import { escapeProgress, stageName, stagePalette } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 140, line: 34, bottom: 76 };
const LIFE_SIZE = 20;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('Distance ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  /** A falling carving knife, point down: a flat blade over a brown handle, as wide as its box. */
  function drawKnife(item) {
    const handle = item.height * 0.35;
    context.fillStyle = PALETTE.handle;
    context.fillRect(item.x + item.width * 0.4, item.y, item.width * 0.2, handle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + handle);
    context.lineTo(item.x + item.width, item.y + handle);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
  }

  /** The turkey: a flat brown body under a fan of three tail colours, a small head and a red wattle. */
  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.arc(cx, base - 10, player.width * (0.62 - index * 0.12), Math.PI, 0);
      context.fill();
    }
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - 12, player.width * 0.32, player.height * 0.75, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.head;
    context.fillRect(cx - 7, base - 46, 14, 18);
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 2, base - 32, 6, 10);
    // Beak and eye, so the turkey reads at a glance.
    context.fillStyle = '#e8913a';
    context.beginPath();
    context.moveTo(cx - 7, base - 40);
    context.lineTo(cx - 16, base - 36);
    context.lineTo(cx - 7, base - 33);
    context.closePath();
    context.fill();
    context.fillStyle = '#14100c';
    context.fillRect(cx - 3, base - 42, 3, 3);
  }

  /** The farmer, chasing from the left: hat, face, shirt and a reaching arm. His x is set
   * by how close he is: far behind he is off-screen, close and he looms over the turkey. */
  function drawFarmer(state) {
    const closeness = 1 - state.farmer.gap / 100;
    if (closeness < 0.25) return;
    const x = -40 + closeness * (state.player.x + 60);
    const base = FIELD.groundY;
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 18, base - 96, 56, 96);
    context.fillStyle = PALETTE.farmerSkin;
    context.fillRect(x + 24, base - 132, 44, 40);
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 14, base - 146, 64, 16);
    context.fillRect(x + 26, base - 168, 40, 24);
    // Reaching arm towards the turkey.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 70, base - 96, 46, 14);
    context.fillStyle = PALETTE.farmerSkin;
    context.fillRect(x + 112, base - 96, 14, 14);
    if (closeness > 0.6) {
      text('HE\'S RIGHT BEHIND YOU!', x + 46, base - 186, 22, PALETTE.ovenHot, 'center');
    }
  }

  /** A floor oven: a dark box with a door; warming it glows orange, hot it burns red.
   * The glow pulses on the game clock (state.elapsed), never on wall time, so a shot
   * scene renders the same frame for the same seed. */
  function drawOven(oven, elapsed) {
    const top = FIELD.groundY - oven.height;
    context.fillStyle = PALETTE.ovenBody;
    context.fillRect(oven.x, top, oven.width, oven.height);
    context.fillStyle = '#2e2e34';
    context.fillRect(oven.x + 10, top + 12, oven.width - 20, oven.height - 24);
    if (oven.phase === OVEN_WARMING) {
      context.fillStyle = PALETTE.ovenGlow;
      context.globalAlpha = 0.45 + 0.25 * Math.sin(elapsed * 5.6);
      context.fillRect(oven.x + 10, top + 12, oven.width - 20, oven.height - 24);
      context.globalAlpha = 1;
      text('WARMING UP…', oven.x + oven.width / 2, top - 10, 18, PALETTE.ovenGlow, 'center');
    } else if (oven.phase === OVEN_HOT) {
      context.fillStyle = PALETTE.ovenHot;
      context.globalAlpha = 0.7 + 0.3 * Math.sin(elapsed * 8.4);
      context.fillRect(oven.x + 10, top + 12, oven.width - 20, oven.height - 24);
      context.globalAlpha = 1;
      text('HOT! JUMP IT!', oven.x + oven.width / 2, top - 10, 20, PALETTE.ovenHot, 'center');
    }
    context.fillStyle = PALETTE.text;
    context.fillRect(oven.x + oven.width / 2 - 16, top + oven.height - 8, 32, 4);
  }

  /** The stage backdrop: autumn sky, ground, and a silhouette that says where we are —
   * a fence in the farmyard, barn planks in the barn, kitchen tiles in the kitchen. */
  function drawBackdrop(state) {
    const palette = stagePalette(state.distance);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.sky);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun.
    context.fillStyle = '#f7e3a1';
    context.beginPath();
    context.arc(1120, 110, 44, 0, Math.PI * 2);
    context.fill();
    if (state.stage === 0) {
      // Fence posts and rails across the farmyard.
      context.fillStyle = palette.accent;
      for (let x = 40; x < FIELD.width; x += 160) {
        context.fillRect(x, FIELD.groundY - 90, 14, 90);
      }
      context.fillRect(0, FIELD.groundY - 78, FIELD.width, 10);
      context.fillRect(0, FIELD.groundY - 44, FIELD.width, 10);
      // Hay bales.
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.arc(180, FIELD.groundY - 24, 34, Math.PI, 0);
      context.fill();
      context.beginPath();
      context.arc(1080, FIELD.groundY - 24, 34, Math.PI, 0);
      context.fill();
    } else if (state.stage === 1) {
      // Barn planks and a hayloft door.
      context.fillStyle = palette.accent;
      for (let x = 0; x < FIELD.width; x += 96) {
        context.fillRect(x, 120, 8, FIELD.groundY - 120);
      }
      context.fillStyle = '#3a2a1c';
      context.fillRect(560, 180, 160, 220);
      context.fillStyle = PALETTE.text;
      text('BARN', 640, 300, 28, PALETTE.text, 'center');
    } else {
      // Kitchen: tiled wall and a counter along the back.
      context.fillStyle = palette.accent;
      for (let y = 60; y < FIELD.groundY - 120; y += 64) {
        context.fillRect(0, y, FIELD.width, 3);
      }
      for (let x = 0; x < FIELD.width; x += 64) {
        context.fillRect(x, 60, 3, FIELD.groundY - 180);
      }
      context.fillStyle = '#5a3a30';
      context.fillRect(0, FIELD.groundY - 150, FIELD.width, 30);
    }
    // Ground.
    const groundGradient = context.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    groundGradient.addColorStop(0, palette.groundTop);
    groundGradient.addColorStop(1, palette.ground);
    context.fillStyle = groundGradient;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    // Escape progress: a little woods at the far end of the bar is drawn in the HUD.
  }

  function drawField(state) {
    drawBackdrop(state);
    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_CORN) {
        context.fillStyle = PALETTE.corn;
        context.beginPath();
        context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 2, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#b98a1e';
        context.fillRect(item.x + item.width / 2 - 1, item.y + 2, 2, item.height - 4);
      } else {
        drawKnife(item);
      }
    }
    for (const oven of state.ovens) {
      if (oven.active) drawOven(oven, state.elapsed);
    }
    drawFarmer(state);
    const player = state.player;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) drawTurkey(player);
  }

  function drawHud(state) {
    // A dark strip behind the HUD so score, distance and lives read on any backdrop.
    context.fillStyle = 'rgba(20, 16, 12, 0.45)';
    context.fillRect(0, 0, FIELD.width, 92);
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 20, 28, PALETTE.text, 'left');
    text(distanceLabel(Math.floor(state.distance)) + 'm / ' + ESCAPE_DISTANCE + 'm', FIELD.width / 2, 20, 28, PALETTE.text, 'center');
    text(stageName(state.distance) + '  Lv ' + state.level, FIELD.width / 2, 54, 20, PALETTE.muted, 'center');
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('Lives', firstLife - 12, 20, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.wattle : '#3a3230';
      context.fillRect(firstLife + life * (LIFE_SIZE + LIFE_GAP), 24, LIFE_SIZE, LIFE_SIZE);
    }
    // Farmer gap bar: the red bar is how close he is.
    const barWidth = 260;
    const barX = 24;
    const barY = 62;
    context.fillStyle = '#3a3230';
    context.fillRect(barX, barY, barWidth, 16);
    const closeness = 1 - state.farmer.gap / 100;
    context.fillStyle = closeness > 0.7 ? PALETTE.ovenHot : closeness > 0.4 ? PALETTE.ovenGlow : '#7a9a4a';
    context.fillRect(barX, barY, barWidth * closeness, 16);
    text('FARMER', barX + barWidth + 10, barY - 4, 18, PALETTE.text, 'left');
    // Escape progress bar along the bottom.
    const progress = escapeProgress(state.distance, ESCAPE_DISTANCE);
    context.fillStyle = '#3a3230';
    context.fillRect(0, FIELD.height - 10, FIELD.width, 10);
    context.fillStyle = '#7a9a4a';
    context.fillRect(0, FIELD.height - 10, FIELD.width * progress, 10);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.corn;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and you are the dinner.',
    'Outrun the farmer, dodge the carving knives,',
    'jump the hot ovens. Reach the woods, 1000m away.',
    'Move ← → or A D · Jump ↑ / W / Space · Pause P · Mute M',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits for no turkey. Well — this once.'];
  const ESCAPED_LINES = ['', '', 'The woods are safe. Happy Thanksgiving — yours, not his.'];
  const CAUGHT_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to run for your life');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      if (state.endReason === 'escaped') {
        ESCAPED_LINES[0] = finalLabel(state.score);
        ESCAPED_LINES[1] = bestLabel(best);
        drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again');
      } else {
        CAUGHT_LINES[0] = finalLabel(state.score);
        CAUGHT_LINES[1] = bestLabel(best);
        CAUGHT_LINES[2] = state.endReason === 'farmer'
          ? 'The farmer caught you. Dinner is served.'
          : 'The knives (and the oven) got you. Dinner is served.';
        drawPanel('CAUGHT FOR DINNER', CAUGHT_LINES, 'Press Space or click to run again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
