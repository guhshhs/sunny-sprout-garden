// Fallback screenshot renderer: runs the real game code in Node with
// node-canvas providing a genuine Canvas 2D context, plus a minimal DOM stub.
// The pixels come from the game's own render.js — nothing is mocked or drawn twice.
import { createCanvas } from 'canvas';
import fs from 'node:fs';

const GAME = '/home/hatch/workspace/goals/make-fun/gardening-game/game/src/main.js';
const OUT = '/home/hatch/workspace/goals/make-fun/gardening-game/screenshots';
const SHOTS = [
  ['1-start.jpg', '?shot=start&seed=1'],
  ['2-play.jpg', '?shot=play&seed=1'],
  ['3-play2.jpg', '?shot=play&seed=7'],
  ['4-end.jpg', '?shot=end&seed=1'],
];

const canvasEl = createCanvas(1280, 720);
canvasEl.addEventListener = () => {};
canvasEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
canvasEl.style = {};

const statusEl = { textContent: '' };
const rafQueue = [];
let rafId = 0;

globalThis.window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { search: '' },
  localStorage: { getItem: () => null, setItem: () => {} },
  addEventListener: () => {},
  requestAnimationFrame: (cb) => { rafQueue.push(cb); return ++rafId; },
  AudioContext: undefined, webkitAudioContext: undefined,
};
globalThis.document = {
  getElementById: (id) => (id === 'game' ? canvasEl : statusEl),
  addEventListener: () => {},
};
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;
globalThis.localStorage = globalThis.window.localStorage;

function pump(frames) {
  for (let i = 0; i < frames; i += 1) {
    const cbs = rafQueue.splice(0);
    for (const cb of cbs) cb(performance.now() + i * 16);
  }
}

for (const [name, q] of SHOTS) {
  // Fresh module state per shot: bust the import cache.
  const url = `${GAME}?shot=${encodeURIComponent(name)}&t=${Date.now()}${Math.random()}`;
  globalThis.window.location.search = q;
  globalThis.window.__shotReady = false;
  rafQueue.length = 0;
  await import(url);
  pump(10);
  const ready = globalThis.window.__shotReady === true;
  const buf = canvasEl.toBuffer('image/jpeg', { quality: 0.8 });
  fs.writeFileSync(`${OUT}/${name}`, buf);
  console.log(name, buf.length, 'bytes, shotReady:', ready);
}
console.log('done');
