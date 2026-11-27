// The ovens: hot boxes sitting on the floor. Each oven warms up (glowing, safe), then
// burns hot for a few seconds (touching it while on the ground costs a life), then goes
// cold and dark. Jump over a hot oven, or steer around it. The pool is allocated once.

import { FIELD, OVEN } from './config.js';
import { ovenIntervalForStage } from './stages.js';

export const OVEN_WARMING = 0;
export const OVEN_HOT = 1;
export const OVEN_OFF = 2;

export function createOvens(random, poolSize) {
  const ovens = [];
  for (let index = 0; index < poolSize; index += 1) {
    ovens.push({ active: false, phase: OVEN_OFF, x: 0, timer: 0, width: OVEN.width, height: OVEN.height });
  }
  let timer = OVEN.intervalFarmyard;

  function reset() {
    for (const oven of ovens) {
      oven.active = false;
      oven.phase = OVEN_OFF;
      oven.timer = 0;
    }
    timer = OVEN.intervalFarmyard;
  }

  function freeOven() {
    for (let index = 0; index < ovens.length; index += 1) {
      if (!ovens[index].active) return ovens[index];
    }
    return null;
  }

  function spawn() {
    const oven = freeOven();
    if (oven === null) return;
    oven.active = true;
    oven.phase = OVEN_WARMING;
    oven.timer = OVEN.warmupSeconds;
    oven.x = 120 + random() * (FIELD.width - 240 - oven.width);
  }

  /** Advance the ovens one step; `stage` sets how often a new one appears. */
  function step(dt, stage) {
    timer -= dt;
    if (timer <= 0) {
      spawn();
      timer += ovenIntervalForStage(stage) + random() * OVEN.intervalJitter;
    }
    for (const oven of ovens) {
      if (!oven.active) continue;
      oven.timer -= dt;
      if (oven.phase === OVEN_WARMING && oven.timer <= 0) {
        oven.phase = OVEN_HOT;
        oven.timer = OVEN.hotSeconds;
      } else if (oven.phase === OVEN_HOT && oven.timer <= 0) {
        oven.active = false;
        oven.phase = OVEN_OFF;
      }
    }
  }

  /** True when the player box touches a hot oven while on the ground. */
  function touchesHot(player, onGround) {
    if (!onGround) return false;
    for (const oven of ovens) {
      if (!oven.active || oven.phase !== OVEN_HOT) continue;
      if (player.x < oven.x + oven.width && player.x + player.width > oven.x) return true;
    }
    return false;
  }

  return { ovens, reset, step, touchesHot };
}
