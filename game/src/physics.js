// Firefly Hollow — ball physics in fixed 1/120 s steps.
// One file, one job: move the ball, bounce it off the table, ride the ramp, spot the drain.
// It reads the table geometry and returns events; scoring lives in game.js.
import {
  BALL_R, GRAVITY, MAX_SPEED, DRAIN_Y, LANE_X, LANE_FLOOR_Y,
  FLIPPER_LEN, FLIPPER_R, FLIPPER_LEFT, FLIPPER_RIGHT,
  FLIPPER_UP_SPEED, FLIPPER_DOWN_SPEED, PLUNGE_MIN, PLUNGE_MAX,
} from './config.js';
import { ARCH, RAMP_ENTER, rampLengths, rampPointAt } from './table.js';

export const STEP = 1 / 120;

export function createBall() {
  return { x: 448, y: LANE_FLOOR_Y - BALL_R, vx: 0, vy: 0, onRamp: false, rampS: 0, rampSpeed: 0, rampScored: false, trail: [] };
}

export function createFlipper(def) {
  return { x: def.x, y: def.y, rest: def.rest, active: def.active, angle: def.rest, angVel: 0, pressed: false };
}

export function flipperTip(f) {
  return { x: f.x + Math.cos(f.angle) * FLIPPER_LEN, y: f.y + Math.sin(f.angle) * FLIPPER_LEN };
}

function clampSpeed(ball) {
  const s = Math.hypot(ball.vx, ball.vy);
  if (s > MAX_SPEED) {
    ball.vx = (ball.vx / s) * MAX_SPEED;
    ball.vy = (ball.vy / s) * MAX_SPEED;
  }
}

function closestOnSegment(px, py, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - s.x1) * dx + (py - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: s.x1 + dx * t, y: s.y1 + dy * t };
}

// Bounce the ball off one segment. Returns true when a bounce happened.
function collideSegment(ball, s) {
  const c = closestOnSegment(ball.x, ball.y, s);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = Math.hypot(dx, dy);
  if (d >= BALL_R || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * BALL_R;
  ball.y = c.y + ny * BALL_R;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + s.rest) * vn * nx;
    ball.vy -= (1 + s.rest) * vn * ny;
    ball.vx *= 0.995;
    ball.vy *= 0.995;
  }
  return true;
}

// Bounce the ball off one flipper. The flipper's own swing adds its speed to the ball.
function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const c = closestOnSegment(ball.x, ball.y, { x1: f.x, y1: f.y, x2: tip.x, y2: tip.y });
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = Math.hypot(dx, dy);
  if (d >= BALL_R + FLIPPER_R || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = c.x + nx * (BALL_R + FLIPPER_R);
  ball.y = c.y + ny * (BALL_R + FLIPPER_R);
  // Surface speed of the flipper at the contact point: omega x r.
  const rx = c.x - f.x;
  const ry = c.y - f.y;
  const svx = -f.angVel * ry;
  const svy = f.angVel * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    ball.vx -= 1.3 * vn * nx;
    ball.vy -= 1.3 * vn * ny;
    // A rising flipper throws the ball: keep some of the swing in the ball.
    ball.vx += svx * 0.35;
    ball.vy += svy * 0.35;
  }
  return true;
}

export function updateFlipper(f, dt) {
  const prev = f.angle;
  const target = f.pressed ? f.active : f.rest;
  const speed = f.pressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED;
  const diff = target - f.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
  f.angle = prev + step;
  f.angVel = dt > 0 ? (f.angle - prev) / dt : 0;
}

// One fixed step. `w` is the world (see game.js); `events` collects what happened.
export function stepPhysics(w, dt, events) {
  const ball = w.ball;
  updateFlipper(w.flipperL, dt);
  updateFlipper(w.flipperR, dt);

  // The ramp carries the ball: no gravity, no collisions, just the track.
  if (ball.onRamp) {
    ball.rampSpeed *= Math.pow(0.55, dt);
    ball.rampS += ball.rampSpeed * dt;
    const lens = w.rampLens;
    const p = rampPointAt(ball.rampS, lens);
    ball.x = p.x;
    ball.y = p.y;
    ball.vx = p.tx * ball.rampSpeed;
    ball.vy = p.ty * ball.rampSpeed;
    if (!ball.rampScored && ball.rampS > p.total * 0.45) {
      ball.rampScored = true;
      events.push({ type: 'ramp' });
    }
    if (ball.rampS >= p.total) {
      ball.onRamp = false;
      ball.vx = p.tx * ball.rampSpeed * 0.9;
      ball.vy = Math.abs(p.ty * ball.rampSpeed * 0.9) + 120;
      events.push({ type: 'rampExit' });
    }
    pushTrail(ball);
    return;
  }

  ball.vy += GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  clampSpeed(ball);

  // The round arch over the top: stay inside the circle while above its centre line.
  if (ball.y < ARCH.y) {
    const dx = ball.x - ARCH.x;
    const dy = ball.y - ARCH.y;
    const d = Math.hypot(dx, dy);
    const maxD = ARCH.r - BALL_R;
    if (d > maxD && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      ball.x = ARCH.x + nx * maxD;
      ball.y = ARCH.y + ny * maxD;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn > 0) {
        ball.vx -= (1 + ARCH.rest) * vn * nx;
        ball.vy -= (1 + ARCH.rest) * vn * ny;
      }
    }
  }

  for (const wall of w.walls) collideSegment(ball, wall);

  for (let i = 0; i < w.bumpers.length; i++) {
    const b = w.bumpers[i];
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < b.r + BALL_R && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      ball.x = b.x + nx * (b.r + BALL_R);
      ball.y = b.y + ny * (b.r + BALL_R);
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= 2.1 * vn * nx;
        ball.vy -= 2.1 * vn * ny;
      }
      // A bumper always throws the ball clear at a healthy speed.
      const s = Math.hypot(ball.vx, ball.vy);
      if (s < 430) {
        ball.vx = nx * 430;
        ball.vy = ny * 430;
      }
      b.flash = 1;
      events.push({ type: 'bumper', index: i });
    }
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 4);
  }

  for (const sling of w.slings) {
    if (sling.cooldown > 0) sling.cooldown -= dt;
    if (collideSegment(ball, sling.face) && sling.cooldown <= 0) {
      sling.cooldown = 0.12;
      // Kick away from the table's centre line, slightly downward-out.
      const away = sling.name === 'left' ? -1 : 1;
      ball.vx += away * 260;
      ball.vy -= 60;
      events.push({ type: 'sling', name: sling.name });
    }
  }

  for (let i = 0; i < w.targets.length; i++) {
    const t = w.targets[i];
    const cx = t.x + 6;
    const cy = t.y + t.h / 2;
    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < 15 + BALL_R && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      ball.x = cx + nx * (15 + BALL_R);
      ball.y = cy + ny * (15 + BALL_R);
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= 1.6 * vn * nx;
        ball.vy -= 1.6 * vn * ny;
      }
      if (!t.lit) {
        t.lit = true;
        t.flash = 1;
        events.push({ type: 'target', index: i });
      }
    }
    if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 3);
  }

  collideFlipper(ball, w.flipperL);
  collideFlipper(ball, w.flipperR);

  // Rollover stars: sensors, not walls.
  for (let i = 0; i < w.rollovers.length; i++) {
    const r = w.rollovers[i];
    if (!r.lit && Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + BALL_R) {
      r.lit = true;
      events.push({ type: 'rollover', index: i });
    }
  }

  // The Moonbeam Ramp mouth: a fast ball moving up the left side rides the ramp.
  if (!ball.onRamp && ball.vy < -60 && Math.hypot(ball.x - RAMP_ENTER.x, ball.y - RAMP_ENTER.y) < RAMP_ENTER.r) {
    ball.onRamp = true;
    ball.rampS = 0;
    ball.rampSpeed = Math.max(520, Math.hypot(ball.vx, ball.vy));
    ball.rampScored = false;
    events.push({ type: 'rampEnter' });
  }

  // Resting in the plunger lane: sit on the lane floor until launched.
  if (ball.x > LANE_X && ball.y >= LANE_FLOOR_Y - BALL_R - 1) {
    ball.y = LANE_FLOOR_Y - BALL_R;
    if (Math.abs(ball.vy) < 60) {
      ball.vy = 0;
      ball.vx *= 0.85;
    }
  }

  // A ball that somehow stops dead in play gets a hard nudge, never a stall:
  // track how far it actually moved, not just its speed (a wedged ball can have
  // speed while going nowhere).
  if (!ball.onRamp && ball.x < LANE_X) {
    const moved = Math.hypot(ball.x - (w.lastX ?? ball.x), ball.y - (w.lastY ?? ball.y));
    w.stallTime = (w.stallTime || 0) + dt;
    if (w.stallTime >= 1 && moved < 3) {
      ball.vy = -320;
      ball.vx = ball.x < 240 ? 160 : -160;
      w.stallTime = 0;
    } else if (moved >= 3) {
      w.stallTime = 0;
    }
    w.lastX = ball.x;
    w.lastY = ball.y;
  } else {
    w.stallTime = 0;
    w.lastX = ball.x;
    w.lastY = ball.y;
  }

  // The drain: below the flippers, between the guides.
  if (ball.y - BALL_R > DRAIN_Y && ball.x < LANE_X - 4) {
    events.push({ type: 'drain' });
  } else if (ball.y > 900) {
    events.push({ type: 'drain' });
  }

  pushTrail(ball);
}

function pushTrail(ball) {
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}

// Launch the resting lane ball upward. power is 0..1 from the plunger charge.
export function plunge(ball, power) {
  const p = Math.max(0, Math.min(1, power));
  ball.vy = -(PLUNGE_MIN + (PLUNGE_MAX - PLUNGE_MIN) * p);
  ball.vx = 0;
}
