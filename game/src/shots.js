// Firefly Hollow — staged scenes for screenshots.
// One file, one job: put the world in a fixed, photogenic state for ?shot=NAME.
// The scene is painted by the game's own renderer, twice, then window.__shotReady
// tells the screenshot tool the frame is done. Nothing here edits the game.
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { rampPointAt } from './table.js';

function setBall(world, x, y, vx, vy) {
  world.ball.x = x;
  world.ball.y = y;
  world.ball.vx = vx;
  world.ball.vy = vy;
  world.ball.onRamp = false;
  world.ball.trail = [
    { x: x - vx * 0.02, y: y - vy * 0.02 },
    { x: x - vx * 0.04, y: y - vy * 0.04 },
    { x: x - vx * 0.06, y: y - vy * 0.06 },
    { x: x - vx * 0.08, y: y - vy * 0.08 },
    { x: x - vx * 0.10, y: y - vy * 0.10 },
  ];
}

// Stage one named scene. Returns { screen, best } for the renderer.
export function stageShot(name, world) {
  world.time = 4.2;
  world.best = 31200;
  if (name === 'start') {
    world.screen = SCREEN_TITLE;
    world.score = 0;
    world.ballsLeft = 3;
    world.multiplier = 1;
    setBall(world, 448, 766, 0, 0);
    return { screen: SCREEN_TITLE, best: world.best };
  }
  if (name === 'ramp') {
    world.screen = SCREEN_PLAY;
    world.score = 18300;
    world.ballsLeft = 2;
    world.multiplier = 2;
    world.rollovers[0].lit = true;
    world.rollovers[1].lit = true;
    world.targets[0].lit = true;
    world.targets[1].lit = true;
    world.bumpers[0].flash = 0.7;
    world.bumpers[2].flash = 0.5;
    world.ball.onRamp = true;
    world.ball.rampS = 430;
    world.ball.rampSpeed = 620;
    world.ball.rampScored = true;
    world.banner = { text: 'MOONBEAM RAMP', sub: '+1000' };
    world.bannerTime = 2.0;
    // Place the ball on the ramp path for the frame, with its trail behind it
    // along the track, so the shot reads as a ball riding the ramp.
    const p = rampPointAt(world.ball.rampS, world.rampLens);
    world.ball.x = p.x;
    world.ball.y = p.y;
    world.ball.trail = [40, 80, 120, 160, 200].map((back) => {
      const q = rampPointAt(world.ball.rampS - back, world.rampLens);
      return { x: q.x, y: q.y };
    });
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'end') {
    world.screen = SCREEN_OVER;
    world.score = 24650;
    world.ballsLeft = 0;
    world.multiplier = 3;
    world.newBest = false;
    world.best = 31200;
    setBall(world, 240, 700, 0, 0);
    return { screen: SCREEN_OVER, best: world.best };
  }
  // 'play' (default): mid-game, ball flying off the top bumper, table half-lit.
  world.screen = SCREEN_PLAY;
  world.score = 12450;
  world.ballsLeft = 2;
  world.multiplier = 2;
  world.rollovers[0].lit = true;
  world.rollovers[2].lit = true;
  world.targets[1].lit = true;
  world.bumpers[2].flash = 0.9;
  world.bumpers[0].flash = 0.4;
  setBall(world, 268, 268, 260, -420);
  return { screen: SCREEN_PLAY, best: world.best };
}
