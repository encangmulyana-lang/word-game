// Word Reactor: keyboard and mouse. Click tiles to chain them, type letters
// to extend the chain, Enter to submit, Backspace to undo, Esc to clear.
// The buttons on screen (start, submit, restart) are real hit areas, so the
// game is fully playable with the mouse alone.
import { GRID_COLS, GRID_ROWS, GRID_X, GRID_Y, TILE, TILE_GAP } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

/** The tile under canvas point (x, y), or null when the point is no tile. */
export function tileAt(x, y) {
  const pitch = TILE + TILE_GAP;
  const col = Math.floor((x - GRID_X) / pitch);
  const row = Math.floor((y - GRID_Y) / pitch);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  const withinX = x - GRID_X - col * pitch;
  const withinY = y - GRID_Y - row * pitch;
  if (withinX > TILE || withinY > TILE) return null;
  return row * GRID_COLS + col;
}

/**
 * Wire the canvas and keyboard to `world` and the `screen` callbacks.
 * `screen` carries the buttons the current screen shows: { submit, start,
 * restart }, each { x, y, width, height } in canvas pixels, or null.
 * Returns a detach function.
 */
export function attachInput(canvas, world, screen) {
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function inside(point, box) {
    return box && point.x >= box.x && point.x <= box.x + box.width
      && point.y >= box.y && point.y <= box.y + box.height;
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    if (world.phase === PHASE_TITLE && inside(point, screen.startButton)) {
      world.start();
      return;
    }
    if (world.phase === PHASE_OVER && inside(point, screen.restartButton)) {
      world.start();
      return;
    }
    if (world.phase === PHASE_PLAY) {
      if (inside(point, screen.submitButton) && world.selection.length > 0) {
        world.submit();
        return;
      }
      const tile = tileAt(point.x, point.y);
      if (tile !== null) world.select(tile);
    }
  }

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (world.phase === PHASE_TITLE && (key === 'Enter' || key === ' ')) {
      world.start();
      event.preventDefault();
      return;
    }
    if (world.phase === PHASE_OVER && (key === 'Enter' || key === 'r' || key === 'R')) {
      world.start();
      event.preventDefault();
      return;
    }
    if (world.phase !== PHASE_PLAY) return;
    if (key === 'Enter') {
      world.submit();
      event.preventDefault();
    } else if (key === 'Backspace') {
      world.undo();
      event.preventDefault();
    } else if (key === 'Escape') {
      world.clearSelection();
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      world.selectLetter(key);
      event.preventDefault();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}
