// One-shot renderer: node render-one.mjs <name.jpg> <?shot=...&seed=N>
// Runs the real game code in Node with node-canvas + a minimal DOM stub.
import { createCanvas } from 'canvas';
import fs from 'node:fs';

const GAME = '/home/hatch/workspace/goals/make-fun/gardening-game/game/src/main.js';
const OUT = '/home/hatch/workspace/goals/make-fun/gardening-game/screenshots';
const [name, query] = process.argv.slice(2);

const canvasEl = createCanvas(1280, 720);
canvasEl.addEventListener = () => {};
canvasEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
canvasEl.style = {};
const statusEl = { textContent: '' };
const rafQueue = [];
let rafId = 0;

globalThis.window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { search: query },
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

await import(GAME);
for (let i = 0; i < 10; i += 1) {
  const cbs = rafQueue.splice(0);
  for (const cb of cbs) cb(performance.now() + i * 16);
}
const buf = canvasEl.toBuffer('image/jpeg', { quality: 0.8 });
fs.writeFileSync(`${OUT}/${name}`, buf);
console.log(name, buf.length, 'bytes, shotReady:', globalThis.window.__shotReady === true);
