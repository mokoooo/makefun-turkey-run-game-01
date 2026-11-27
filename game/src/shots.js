// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (look ahead each way the turkey could move, keep clear of knives, jump a hot oven,
// chase the lowest corn when that is safe), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { OVEN_HOT } from './oven.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play scene's
 * pilot looks well ahead and keeps all its lives; the end scene's looks only a moment ahead
 * and never jumps, so it is caught out once the knives speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the turkey and a knife. */
const MARGIN = 10;

/** Seconds until moving in `direction` (-1, 0, 1) runs the turkey into a knife; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== KIND_KNIFE) continue;
      const y = item.y + item.speed * t;
      if (y + item.height > player.y && y < player.y + player.height && item.x < x + player.width + MARGIN && item.x + item.width > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** True when a hot oven sits just ahead of the turkey on the ground: time to jump. */
function ovenAhead(state) {
  const player = state.player;
  if (!player.onGround) return false;
  for (const oven of state.ovens) {
    if (!oven.active || oven.phase !== OVEN_HOT) continue;
    const gap = oven.x - (player.x + player.width);
    if (gap > -20 && gap < 150) return true;
  }
  return false;
}

/** Of the safe ways to move, the one toward the lowest corn (or the centre); else the one that is hit last.
 * When the farmer is close, the pilot runs right no matter what: standing still or drifting
 * left is how the farmer catches a turkey. */
function autopilot(state, horizon, canJump) {
  const player = state.player;
  const farmerClose = 1 - state.farmer.gap / 100 > 0.45;
  let corn = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind !== KIND_KNIFE && (corn === null || item.y > corn.y)) corn = item;
  }
  const target = corn === null ? FIELD.width / 2 : corn.x + corn.width / 2;
  const centre = player.x + player.width / 2;
  const wanted = farmerClose ? 1 : target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return { direction: best, jump: canJump && ovenAhead(state) };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const canJump = name !== 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    const move = autopilot(world.state, horizon, canJump);
    // The end scene's pilot dawdles: it stands still, so the farmer catches it.
    const direction = name === 'end' ? 0 : move.direction;
    if (world.step(STEP, direction, move.jump, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0 || world.state.endReason !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
