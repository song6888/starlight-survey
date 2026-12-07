// Starlight Survey — input: keyboard thrust and scan, mouse clicks that set
// a waypoint or scan a planet in range. All listeners guard for a missing
// DOM so the game logic can be driven without a browser.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

const THRUST_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function logicalPoint(clientX, clientY) {
    if (typeof canvas.getBoundingClientRect !== 'function') return { x: FIELD.width / 2, y: FIELD.height / 2 };
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  function onKeyDown(event) {
    if (THRUST_KEYS[event.code]) {
      keys.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      actions |= ACTION_CONFIRM | ACTION_SCAN;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onClick(event) {
    click = logicalPoint(event.clientX, event.clientY);
    actions |= ACTION_CONFIRM;
  }

  function onBlur() {
    keys.clear();
  }

  if (canvas && typeof canvas.addEventListener === 'function') {
    canvas.addEventListener('click', onClick);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }

  return {
    /** Current thrust direction from held keys, as x/y components. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = THRUST_KEYS[code];
        if (dir) { x += dir[0]; y += dir[1]; }
      }
      return { x, y };
    },
    /** Actions pressed since the last read; reading clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click's logical position, if any; reading clears it. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
