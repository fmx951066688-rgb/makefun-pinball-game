// Firefly Hollow — table constants.
// One file, one job: every number the table, the physics and the renderer agree on.
// The table lives in a 480 x 800 box; the renderer scales it to the window.
export const TABLE_W = 480;
export const TABLE_H = 800;

export const BALL_R = 9;
export const GRAVITY = 1500;
export const MAX_SPEED = 1700;
export const BALLS_PER_GAME = 3;

export const FLIPPER_LEN = 62;
export const FLIPPER_R = 9;

// Left flipper pivot, right flipper pivot; rest/active angles in radians
// (0 = pointing right, positive = clockwise, y grows downward).
export const FLIPPER_LEFT = { x: 150, y: 735, rest: 0.56, active: -0.5 };
export const FLIPPER_RIGHT = { x: 330, y: 735, rest: Math.PI - 0.56, active: Math.PI + 0.5 };
export const FLIPPER_UP_SPEED = 24;
export const FLIPPER_DOWN_SPEED = 11;

// Plunger lane: the right-hand lane, x from LANE_X to the right wall.
export const LANE_X = 432;
export const LANE_FLOOR_Y = 775;
export const PLUNGE_MIN = 800;
export const PLUNGE_MAX = 1500;

export const DRAIN_Y = 795;

export const SCORE = {
  bumper: 100,
  sling: 50,
  target: 150,
  targetSet: 1000,
  rollover: 250,
  rolloverSet: 500,
  ramp: 500,
};

// Seeded play: ?seed=N in the URL fixes the firefly drift and bumper wobble.
export const BEST_KEY = 'firefly-hollow-best';
