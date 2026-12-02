// Keyboard + mouse input for the garden. Clicks are queued with their logical
// playfield position; one-shot keys (start, pause, sell, tool switch) are queued
// as bit flags and taken once by the loop, so a press is never lost or double-counted.
import { FIELD, GRID, CROP_KEYS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SELL = 4;

const TOOL_KEYS = { Digit1: 'plant', Digit2: 'water', Digit3: 'harvest', Digit4: 'hoe' };

export function createInput(canvas, toLogical) {
  let actions = 0;
  let toolKey = null;
  let seedKey = null;
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (TOOL_KEYS[event.code]) { toolKey = TOOL_KEYS[event.code]; event.preventDefault(); return; }
    if (event.code === 'Space' || event.code === 'Enter') { if (!event.repeat) actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (event.code === 'KeyP' || event.code === 'Escape') { if (!event.repeat) actions |= ACTION_PAUSE; event.preventDefault(); }
    else if (event.code === 'KeyS') { if (!event.repeat) actions |= ACTION_SELL; }
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const p = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    if (p) clicks.push({ x: p.x, y: p.y, move: true });
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const p = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    if (p) clicks.push({ x: p.x, y: p.y, move: false });
  });

  /** Convert a click point into what it hit: a tool, a seed, the sell button, or a bed. */
  function classify(x, y) {
    for (let i = 0; i < 4; i += 1) {
      if (x >= 24 && x <= 260 && y >= 116 + i * 40 && y <= 148 + i * 40) return { kind: 'tool', tool: ['plant', 'water', 'harvest', 'hoe'][i] };
    }
    for (let i = 0; i < CROP_KEYS.length; i += 1) {
      if (x >= 24 && x <= 260 && y >= 312 + i * 30 && y <= 342 + i * 30) return { kind: 'seed', crop: CROP_KEYS[i] };
    }
    if (x >= 24 && x <= 260 && y >= 640 && y <= 680) return { kind: 'sell' };
    const col = Math.floor((x - GRID.x) / (GRID.tile + GRID.gap));
    const row = Math.floor((y - GRID.y) / (GRID.tile + GRID.gap));
    if (col >= 0 && col < GRID.cols && row >= 0 && row < GRID.rows) {
      const lx = x - GRID.x - col * (GRID.tile + GRID.gap);
      const ly = y - GRID.y - row * (GRID.tile + GRID.gap);
      if (lx >= 0 && lx <= GRID.tile && ly >= 0 && ly <= GRID.tile) return { kind: 'tile', col, row };
    }
    return { kind: 'none' };
  }

  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeToolKey() { const t = toolKey; toolKey = null; return t; },
    takeSeedKey() { const s = seedKey; seedKey = null; return s; },
    takeClicks() { const c = clicks.splice(0); return c; },
    classify,
    markMove(x, y) { /* cursor position is tracked by the caller via takeClicks */ },
  };
}
