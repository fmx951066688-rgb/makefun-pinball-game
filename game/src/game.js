// Firefly Hollow — the game itself: screens, score, balls, multiplier, banners.
// One file, one job: rules and state. Physics moves the ball, the renderer draws it.
import { BALLS_PER_GAME, LANE_FLOOR_Y, BALL_R, SCORE } from './config.js';
import { buildWalls, buildBumpers, buildSlings, buildTargets, buildRollovers, rampLengths } from './table.js';
import { createBall, createFlipper, stepPhysics, plunge, STEP } from './physics.js';
import { FLIPPER_LEFT, FLIPPER_RIGHT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(random) {
  return {
    random,
    walls: buildWalls(),
    bumpers: buildBumpers(),
    slings: buildSlings(),
    targets: buildTargets(),
    rollovers: buildRollovers(),
    rampLens: rampLengths(),
    ball: createBall(),
    flipperL: createFlipper(FLIPPER_LEFT),
    flipperR: createFlipper(FLIPPER_RIGHT),
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    ballsLeft: BALLS_PER_GAME,
    multiplier: 1,
    banner: null,
    bannerTime: 0,
    drained: false, // set while the lost ball is still falling, so one drain counts once
    plunger: 0, // 0 = not charging, else charge 0..1
    plungerHeld: false,
    plungerRising: true,
    newBest: false,
    time: 0,
    fireflies: [],
  };
}

export function resetBall(world) {
  world.ball = createBall();
  world.ball.x = 448;
  world.ball.y = LANE_FLOOR_Y - BALL_R;
  world.drained = false;
  world.plunger = 0;
  world.plungerHeld = false;
}

export function resetTableLights(world) {
  for (const t of world.targets) { t.lit = false; t.flash = 0; }
  for (const r of world.rollovers) r.lit = false;
  world.multiplier = 1;
}

export function startGame(world) {
  world.score = 0;
  world.ballsLeft = BALLS_PER_GAME;
  world.newBest = false;
  resetTableLights(world);
  resetBall(world);
  world.screen = SCREEN_PLAY;
}

function showBanner(world, text, sub = '') {
  world.banner = { text, sub };
  world.bannerTime = 2.2;
}

function addScore(world, base, label) {
  const gained = base * world.multiplier;
  world.score += gained;
  return gained;
}

// Score one physics event. Returns a sound name for the event, or ''.
export function handleEvent(world, ev) {
  switch (ev.type) {
    case 'bumper': {
      addScore(world, SCORE.bumper);
      return 'bumper';
    }
    case 'sling': {
      addScore(world, SCORE.sling);
      return 'sling';
    }
    case 'target': {
      addScore(world, SCORE.target);
      if (world.targets.every((t) => t.lit)) {
        addScore(world, SCORE.targetSet);
        showBanner(world, 'FIREFLY JACKPOT', `+${SCORE.targetSet * world.multiplier}`);
        for (const t of world.targets) t.lit = false;
        return 'jackpot';
      }
      return 'target';
    }
    case 'rollover': {
      addScore(world, SCORE.rollover);
      if (world.rollovers.every((r) => r.lit)) {
        world.multiplier = Math.min(5, world.multiplier + 1);
        addScore(world, SCORE.rolloverSet);
        showBanner(world, 'G-L-O COMPLETE', `Multiplier x${world.multiplier}`);
        for (const r of world.rollovers) r.lit = false;
        return 'glow';
      }
      return 'rollover';
    }
    case 'ramp': {
      const gained = addScore(world, SCORE.ramp);
      showBanner(world, 'MOONBEAM RAMP', `+${gained}`);
      return 'ramp';
    }
    case 'rampEnter':
      return 'rampEnter';
    case 'drain':
      return 'drain';
    default:
      return '';
  }
}

// Advance the world one fixed step while playing. Returns sound names to play.
export function stepGame(world, dt) {
  world.time += dt;
  if (world.bannerTime > 0) {
    world.bannerTime -= dt;
    if (world.bannerTime <= 0) world.banner = null;
  }
  // The plunger charge swings up and down while held.
  if (world.plungerHeld) {
    const rate = dt * 1.4;
    world.plunger += world.plungerRising ? rate : -rate;
    if (world.plunger >= 1) { world.plunger = 1; world.plungerRising = false; }
    if (world.plunger <= 0) { world.plunger = 0; world.plungerRising = true; }
  }
  const events = [];
  stepPhysics(world, dt, events);
  const sounds = [];
  for (const ev of events) {
    const sound = handleEvent(world, ev);
    if (sound) sounds.push(sound);
    if (ev.type === 'drain') {
      if (world.drained) continue; // the lost ball is still falling: count it once
      world.drained = true;
      world.ballsLeft -= 1;
      if (world.ballsLeft > 0) {
        showBanner(world, `BALL ${BALLS_PER_GAME - world.ballsLeft + 1}`, 'Firefly lost — next ball up');
        resetBall(world);
      } else {
        world.screen = SCREEN_OVER;
        if (world.score > world.best) {
          world.best = world.score;
          world.newBest = true;
        }
      }
    }
  }
  return sounds;
}

// The plunger: hold to charge, release to launch. Only when the ball rests in the lane.
export function ballInLane(world) {
  const b = world.ball;
  return b.x > 432 && b.y >= LANE_FLOOR_Y - BALL_R - 2 && Math.abs(b.vy) < 80 && !b.onRamp;
}

export function pressPlunger(world) {
  if (world.screen === SCREEN_PLAY && ballInLane(world)) {
    world.plungerHeld = true;
    world.plungerRising = true;
    return true;
  }
  return false;
}

export function releasePlunger(world) {
  if (!world.plungerHeld) return false;
  world.plungerHeld = false;
  if (world.screen === SCREEN_PLAY && ballInLane(world)) {
    plunge(world.ball, Math.max(0.15, world.plunger));
    world.plunger = 0;
    return true;
  }
  world.plunger = 0;
  return false;
}

export { STEP };
