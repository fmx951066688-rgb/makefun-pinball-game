// Firefly Hollow — the table itself: walls, bumpers, slings, targets, rollovers, ramp.
// One file, one job: pure geometry. Physics reads it, the renderer draws it.
// Coordinates: 480 x 800, y grows downward. The top of the table is a round arch.
import { TABLE_W, LANE_X, LANE_FLOOR_Y } from './config.js';

// A wall is a segment {x1,y1,x2,y2,rest} the ball bounces off. rest = restitution.
export function buildWalls() {
  const walls = [];
  const add = (x1, y1, x2, y2, rest = 0.35) => walls.push({ x1, y1, x2, y2, rest });
  // Left outer wall, top of the arch down to the left guide.
  add(16, 200, 16, 660);
  // Left guide: slopes down onto the left flipper's surface (it meets the flipper
  // a quarter of the way along, so a ball rolling down it lands on the flipper
  // and can never wedge between the guide's end and the pivot).
  add(16, 660, 163, 743, 0.25);
  // Right outer wall (the plunger lane's outer edge), arch down to the lane floor.
  add(TABLE_W - 16, 200, TABLE_W - 16, LANE_FLOOR_Y);
  // Lane floor: the ball rests here before a plunge.
  add(LANE_X, LANE_FLOOR_Y, TABLE_W - 16, LANE_FLOOR_Y, 0.2);
  // Lane divider: separates the plunger lane from the playfield.
  add(LANE_X, 200, LANE_X, 620);
  // Right guide: slopes down onto the right flipper's surface, like the left.
  add(LANE_X, 660, 317, 743, 0.25);
  return walls;
}

// The round arch over the top: the ball stays inside this circle while above y = 200.
export const ARCH = { x: 240, y: 200, r: 224, rest: 0.4 };

// Three glowcap mushrooms. A hit kicks the ball away and scores.
export function buildBumpers() {
  return [
    { x: 170, y: 300, r: 26, flash: 0, hue: '#ff9d5c' },
    { x: 310, y: 300, r: 26, flash: 0, hue: '#ff6b8a' },
    { x: 240, y: 208, r: 26, flash: 0, hue: '#ffb84d' },
  ];
}

// Slingshots above the flippers: the face segment kicks the ball and scores.
export function buildSlings() {
  return [
    {
      name: 'left',
      face: { x1: 148, y1: 622, x2: 216, y2: 648, rest: 1.0 },
      body: [[140, 612], [224, 640], [156, 706]],
      cooldown: 0,
    },
    {
      name: 'right',
      face: { x1: 332, y1: 622, x2: 264, y2: 648, rest: 1.0 },
      body: [[340, 612], [256, 640], [324, 706]],
      cooldown: 0,
    },
  ];
}

// Three firefly jars on the left wall: light all three for the set bonus.
export function buildTargets() {
  return [
    { x: 46, y: 392, w: 12, h: 26, lit: false, flash: 0 },
    { x: 46, y: 428, w: 12, h: 26, lit: false, flash: 0 },
    { x: 46, y: 464, w: 12, h: 26, lit: false, flash: 0 },
  ];
}

// Three rollover stars across the top: light G-L-O to raise the multiplier.
export function buildRollovers() {
  return [
    { x: 150, y: 150, r: 14, letter: 'G', lit: false },
    { x: 240, y: 122, r: 14, letter: 'L', lit: false },
    { x: 330, y: 150, r: 14, letter: 'O', lit: false },
  ];
}

// The Moonbeam Ramp: a raised track the ball rides from the lower left, over the
// top of the table, and out on the right. Points along the path, in order.
export const RAMP_PATH = [
  { x: 62, y: 566 },
  { x: 46, y: 452 },
  { x: 58, y: 336 },
  { x: 116, y: 238 },
  { x: 210, y: 182 },
  { x: 310, y: 184 },
  { x: 392, y: 240 },
  { x: 404, y: 306 },
  { x: 368, y: 352 },
];
export const RAMP_ENTER = { x: 62, y: 566, r: 24 };
export const RAMP_WIDTH = 34;

// Precomputed arc lengths along the ramp, so the ball can ride it at its own speed.
export function rampLengths() {
  const lens = [0];
  for (let i = 1; i < RAMP_PATH.length; i++) {
    const a = RAMP_PATH[i - 1];
    const b = RAMP_PATH[i];
    lens.push(lens[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return lens;
}

export function rampPointAt(s, lens) {
  const total = lens[lens.length - 1];
  const clamped = Math.max(0, Math.min(total, s));
  let i = 1;
  while (i < lens.length - 1 && lens[i] < clamped) i++;
  const a = RAMP_PATH[i - 1];
  const b = RAMP_PATH[i];
  const span = lens[i] - lens[i - 1] || 1;
  const t = (clamped - lens[i - 1]) / span;
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x, y, tx: (b.x - a.x) / len, ty: (b.y - a.y) / len, s: clamped, total };
}
