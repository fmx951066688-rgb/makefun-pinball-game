// Firefly Hollow — boot and the one loop.
// Input is read every frame, the world advances in fixed 1/120 s steps, and the
// renderer paints what is there. Screens: title, play, paused, game over.
//
// ?seed=N fixes the random drift. ?shot=start|play|ramp|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, startGame, stepGame, pressPlunger, releasePlunger, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, STEP } from './game.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

world.best = readBest();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    onFlipper(side, down) {
      if (side === 'left') world.flipperL.pressed = down;
      else world.flipperR.pressed = down;
      if (down) sound.play('flipper');
    },
    onPlunger(down) {
      if (down) return pressPlunger(world);
      const launched = releasePlunger(world);
      if (launched) sound.play('launch');
      return launched;
    },
    onMute() {
      sound.toggleMute();
    },
  });
  let screen = SCREEN_TITLE;
  let paused = false;
  let accumulator = 0;
  let last = performance.now();

  // A read-only handle for automated play-testing (screenshots, health checks):
  // the page's own state, exposed so a test driver can watch the ball and score.
  window.__firefly = {
    world,
    screen: () => screen,
    paused: () => paused,
  };

  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    startGame(world);
    screen = SCREEN_PLAY;
    paused = false;
    accumulator = 0;
    announce(`Playing. 3 balls. Good luck.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.score > world.best) {
      world.best = world.score;
      saveBest(world.best);
    }
    announce(`Game over. Score ${world.score}. Best ${world.best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) begin();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    }
  }

  function step() {
    const sounds = stepGame(world, STEP);
    for (const s of sounds) sound.play(s);
    if (world.screen === SCREEN_OVER && screen === SCREEN_PLAY) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY && !paused) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, paused);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY && !paused) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Firefly Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
