// The game's rules and state, with no drawing and no browser in it: the player's turkey
// (run, steer and jump), the pool of falling knives and corn cobs, the ovens on the floor,
// the farmer closing in behind, the distance to the woods, score, lives, level and stage.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.

import { CORN, ESCAPE_DISTANCE, FIELD, KNIFE, LEVEL, LIVES, OVEN_POOL_SIZE, PLAYER, POOL_SIZE, RUN_SPEED } from './config.js';
import { createFarmer } from './farmer.js';
import { createOvens } from './oven.js';
import { stageForDistance } from './stages.js';

export const KIND_KNIFE = 0;
export const KIND_CORN = 1;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;

export const END_CAUGHT_FARMER = 'farmer';
export const END_CAUGHT_KNIVES = 'knives';
export const END_ESCAPED = 'escaped';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: 0, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  }
  const farmer = createFarmer();
  const ovens = createOvens(random, OVEN_POOL_SIZE);
  const state = {
    player, items, farmer: farmer.state, ovens: ovens.ovens,
    score: 0, lives: LIVES, level: 1, stage: 0, elapsed: 0,
    distance: 0, knifeTimer: 0, cornTimer: 0, endReason: null,
  };

  function reset() {
    player.x = (FIELD.width - player.width) / 2;
    player.y = FIELD.groundY - player.height;
    player.vy = 0;
    player.onGround = true;
    player.invulnerable = 0;
    for (const item of items) item.active = false;
    farmer.reset();
    ovens.reset();
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.stage = 0;
    state.elapsed = 0;
    state.distance = 0;
    state.endReason = null;
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = CORN.interval;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnKnife() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.width = KNIFE.minWidth + random() * (KNIFE.maxWidth - KNIFE.minWidth);
    item.height = KNIFE.height;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = KNIFE.speed + KNIFE.speedPerLevel * (state.level - 1) + random() * KNIFE.speedJitter;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = CORN.speed + CORN.speedPerLevel * (state.level - 1);
  }

  function knifeInterval() {
    return Math.max(KNIFE.minInterval, KNIFE.interval * KNIFE.intervalScale ** (state.level - 1));
  }

  /** A hit costs a life and lets the farmer close in; at zero lives the run is over. */
  function takeHit(fromOven) {
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    if (fromOven) farmer.onOvenHit();
    else farmer.onKnifeHit();
    if (state.lives <= 0) {
      state.endReason = END_CAUGHT_KNIVES;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right); `jump` asks for a jump
   * this step. With `harmless` set (the title screen's backdrop) things fall but nothing
   * touches the player and nothing scores.
   */
  function step(dt, direction, jump, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    state.stage = stageForDistance(state.distance);

    // The turkey is always running forwards: distance grows every step of play.
    if (!harmless) {
      state.distance += (RUN_SPEED + state.level * 1.5) * dt;
      state.score += 0;
    }

    player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * dt));
    if (jump && player.onGround && !harmless) {
      player.vy = -PLAYER.jumpVelocity;
      player.onGround = false;
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - player.height) {
      player.y = FIELD.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // The farmer closes in unless the turkey keeps moving right.
    if (!harmless) farmer.step(dt, direction === 1, state.stage);
    ovens.step(dt, state.stage);

    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer += knifeInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_KNIFE && !harmless) {
          state.score += KNIFE.dodgePoints;
          farmer.onDodge();
        }
        continue;
      }
      if (harmless || !overlaps(item, player)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += CORN.points;
        farmer.onCorn();
        events |= EVENT_CORN;
      } else if (player.invulnerable === 0) {
        item.active = false;
        events |= takeHit(false);
        if (events & EVENT_OVER) return events;
      }
    }

    if (!harmless && player.invulnerable === 0 && ovens.touchesHot(player, player.onGround)) {
      events |= takeHit(true);
      if (events & EVENT_OVER) return events;
    }

    if (!harmless && farmer.caught()) {
      state.endReason = END_CAUGHT_FARMER;
      events |= EVENT_OVER;
      return events;
    }
    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      state.endReason = END_ESCAPED;
      state.score += 100;
      events |= EVENT_ESCAPED | EVENT_OVER;
      return events;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
