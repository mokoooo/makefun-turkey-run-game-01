// The farmer who chases the turkey. He is a gap, not a sprite position: 100 means far
// behind, 0 means caught. He closes in steadily, faster in later stages; the turkey
// pushes him back by keeping moving, by eating corn and by dodging knives. A knife or
// oven hit stumbles the turkey and lets him close in fast.

import { FARMER } from './config.js';

export function createFarmer() {
  const state = { gap: FARMER.gapStart };

  function reset() {
    state.gap = FARMER.gapStart;
  }

  /** One step: `moving` is true while the turkey runs to the right, `stage` is 0..2. */
  function step(dt, moving, stage) {
    state.gap -= (FARMER.closePerSecond + FARMER.closePerStage * stage) * dt;
    if (moving) state.gap += FARMER.pushbackMoving * dt;
    if (state.gap > 100) state.gap = 100;
    if (state.gap < 0) state.gap = 0;
  }

  function onCorn() {
    state.gap = Math.min(100, state.gap + FARMER.pushbackCorn);
  }

  function onDodge() {
    state.gap = Math.min(100, state.gap + FARMER.pushbackDodge);
  }

  function onKnifeHit() {
    state.gap = Math.max(0, state.gap - FARMER.penaltyKnifeHit);
  }

  function onOvenHit() {
    state.gap = Math.max(0, state.gap - FARMER.penaltyOvenHit);
  }

  /** True when the farmer's hand is on the turkey. */
  function caught() {
    return state.gap <= 0;
  }

  /** 0..1, how close the farmer is: 1 means on top of the turkey. */
  function closeness() {
    return 1 - state.gap / 100;
  }

  return { state, reset, step, onCorn, onDodge, onKnifeHit, onOvenHit, caught, closeness };
}
