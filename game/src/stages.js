// The three stages of the escape. Distance decides the stage: the farmyard, the barn,
// then the kitchen, where the ovens are thickest and the farmer is closest. Each stage
// has its own palette and its own oven pace; the world asks for those, never hard-codes them.

import { OVEN, STAGE_PALETTES } from './config.js';

export const STAGE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];
export const STAGE_DISTANCES = [0, 300, 650];

/** Stage index (0, 1 or 2) for a distance in metres. */
export function stageForDistance(distance) {
  if (distance >= STAGE_DISTANCES[2]) return 2;
  if (distance >= STAGE_DISTANCES[1]) return 1;
  return 0;
}

export function stageName(distance) {
  return STAGE_NAMES[stageForDistance(distance)];
}

export function stagePalette(distance) {
  return STAGE_PALETTES[stageForDistance(distance)];
}

/** Seconds between oven appearances in this stage. */
export function ovenIntervalForStage(stage) {
  if (stage === 2) return OVEN.intervalKitchen;
  if (stage === 1) return OVEN.intervalBarn;
  return OVEN.intervalFarmyard;
}

/** How far along the escape the turkey is, 0 to 1. */
export function escapeProgress(distance, escapeDistance) {
  return Math.min(1, Math.max(0, distance / escapeDistance));
}
