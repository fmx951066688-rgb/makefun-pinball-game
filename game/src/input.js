// Firefly Hollow — keyboard and mouse.
// One file, one job: turn keys and clicks into game actions. The game never reads DOM input itself.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyZ', 'ShiftLeft']);
const RIGHT_KEYS = new Set(['ArrowRight', 'Slash', 'ShiftRight']);

// onAction receives (action) for confirm/pause; onFlipper(side, down) for flipper keys;
// onPlunger(down) for the plunger charge. All callbacks are the game's own.
export function createInput(canvas, hooks) {
  const state = { leftDown: false, rightDown: false, queue: [] };
  let plungerDown = false;

  function setFlipper(side, down) {
    if (side === 'left' && state.leftDown !== down) {
      state.leftDown = down;
      hooks.onFlipper('left', down);
    }
    if (side === 'right' && state.rightDown !== down) {
      state.rightDown = down;
      hooks.onFlipper('right', down);
    }
  }

  function keySide(code) {
    if (LEFT_KEYS.has(code)) return 'left';
    if (RIGHT_KEYS.has(code)) return 'right';
    return null;
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const side = keySide(e.code);
    if (side) {
      e.preventDefault();
      setFlipper(side, true);
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (!plungerDown) {
        plungerDown = true;
        if (!hooks.onPlunger(true)) state.queue.push(ACTION_CONFIRM);
      }
    }
    if (e.code === 'KeyP') state.queue.push(ACTION_PAUSE);
    if (e.code === 'KeyM') hooks.onMute();
  });

  window.addEventListener('keyup', (e) => {
    const side = keySide(e.code);
    if (side) {
      setFlipper(side, false);
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (plungerDown) {
        plungerDown = false;
        hooks.onPlunger(false);
      }
    }
  });

  function pointerSide(clientX) {
    const rect = canvas.getBoundingClientRect();
    return clientX < rect.left + rect.width / 2 ? 'left' : 'right';
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    // The plunger lane is the right edge: pressing there charges the plunger.
    if (x > 0.88 && y > 0.7) {
      plungerDown = true;
      if (!hooks.onPlunger(true)) state.queue.push(ACTION_CONFIRM);
      return;
    }
    setFlipper(pointerSide(e.clientX), true);
  });

  function pointerUp(e) {
    if (plungerDown) {
      plungerDown = false;
      hooks.onPlunger(false);
      return;
    }
    setFlipper('left', false);
    setFlipper('right', false);
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('pointerleave', () => {
    setFlipper('left', false);
    setFlipper('right', false);
  });

  // A click anywhere also confirms (start / restart) when the game asks for it.
  canvas.addEventListener('click', () => {
    if (!plungerDown) state.queue.push(ACTION_CONFIRM);
  });

  return {
    takeActions() {
      let actions = 0;
      for (const a of state.queue) actions |= a;
      state.queue.length = 0;
      return actions;
    },
    releaseAll() {
      setFlipper('left', false);
      setFlipper('right', false);
      if (plungerDown) {
        plungerDown = false;
        hooks.onPlunger(false);
      }
    },
  };
}
