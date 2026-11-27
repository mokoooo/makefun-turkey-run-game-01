// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// Turkey Run: a turkey flees the farmyard, through the barn, to the kitchen door and out
// to the woods. Distance is the escape meter: reach ESCAPE_DISTANCE metres and the turkey
// is free. The farmer closes in behind; knives fall from above; ovens glow hot on the floor.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Metres of running that mean the turkey reached the woods and escaped. */
export const ESCAPE_DISTANCE = 1000;

/** Base running speed in metres per second; the turkey is always running forwards. */
export const RUN_SPEED = 24;

export const PLAYER = {
  width: 72,
  height: 56,
  speed: 560,
  jumpVelocity: 880,
  gravity: 2600,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const KNIFE = {
  minWidth: 40,
  maxWidth: 110,
  height: 36,
  speed: 250,
  speedPerLevel: 32,
  speedJitter: 90,
  interval: 0.55,
  intervalScale: 0.88,
  minInterval: 0.14,
  dodgePoints: 1,
};

export const CORN = {
  size: 24,
  speed: 190,
  speedPerLevel: 14,
  interval: 1.4,
  intervalJitter: 0.8,
  points: 10,
};

/** The farmer's gap: 100 means far behind, 0 means his hand is on the turkey. */
export const FARMER = {
  gapStart: 70,
  closePerSecond: 2.2,
  closePerStage: 0.7,
  pushbackMoving: 7.0,
  pushbackCorn: 6,
  pushbackDodge: 1.5,
  penaltyKnifeHit: 8,
  penaltyOvenHit: 12,
};

/** An oven on the floor: it glows while warming up, then burns while hot. */
export const OVEN = {
  width: 132,
  height: 74,
  warmupSeconds: 0.9,
  hotSeconds: 3.6,
  intervalFarmyard: 6.5,
  intervalBarn: 4.5,
  intervalKitchen: 2.8,
  intervalJitter: 1.6,
};

/** Seconds of play per level; speeds and spawn rates stop growing at the last level. */
export const LEVEL = { seconds: 12, max: 12 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 64;
export const OVEN_POOL_SIZE = 3;

export const PALETTE = {
  backdrop: '#14100c',
  panel: '#2b1d12',
  text: '#f7ead2',
  muted: '#c9a98a',
  player: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#f2e6cf',
  wattle: '#e5534b',
  knife: '#c9ced6',
  handle: '#7a4a26',
  corn: '#f2c94c',
  farmerHat: '#5b4636',
  farmerShirt: '#3e6b8e',
  farmerSkin: '#e8b98a',
  ovenBody: '#4a4a52',
  ovenGlow: '#ff7a2a',
  ovenHot: '#ff3b1f',
};

/** Autumn palettes for the three stages of the escape: farmyard, barn, kitchen. */
export const STAGE_PALETTES = [
  { sky: '#e8913a', skyTop: '#f7c46c', ground: '#7a5a34', groundTop: '#a9804e', accent: '#5d7a3a' },
  { sky: '#b06a2e', skyTop: '#d99a4e', ground: '#6b4a2e', groundTop: '#8a6240', accent: '#8a5a2a' },
  { sky: '#7a3a28', skyTop: '#a85a3a', ground: '#4a3230', groundTop: '#6b4a42', accent: '#c9c2b2' },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
