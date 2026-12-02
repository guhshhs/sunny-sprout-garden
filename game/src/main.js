// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and season complete.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON, EVENT_WATER, EVENT_WEED } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SEASON_END_DAY = 28;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit only */ }
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.season(), world.seasonDay());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  // Logical-coordinate mapping for mouse clicks (renderer scales the field).
  let scale = 1, offX = 0, offY = 0;
  function measure() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.width / ratio, h = canvas.height / ratio;
    scale = Math.min(w / 1280, h / 720);
    offX = (w - 1280 * scale) / 2; offY = (h - 720 * scale) / 2;
  }
  const toLogical = (px, py) => ({ x: (px - offX) / scale, y: (py - offY) / scale });
  const input = createInput(canvas, toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }
  function playEvent(ev) {
    if (ev === EVENT_PLANT) audio.plant();
    else if (ev === EVENT_WATER) audio.water();
    else if (ev === EVENT_HARVEST) audio.harvest();
    else if (ev === EVENT_COIN) audio.coin();
    else if (ev === EVENT_WEED) audio.weed();
    else if (ev === EVENT_SEASON) audio.season();
  }

  function startGame() {
    world.reset(); accumulator = 0; screen = SCREEN_PLAY;
    announce('Playing. Hoe a bed, plant a seed, water it.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.harvestedTotal > best) { best = world.state.harvestedTotal; saveBest(best); }
    announce(`Season complete. Harvested ${world.state.harvestedTotal} crops.`);
  }

  function applyClick(click) {
    const s = world.state;
    if (click.move) { s.cursor = { x: click.x, y: click.y }; return; }
    audio.unlock();
    s.cursor = { x: click.x, y: click.y };
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
    if (screen !== SCREEN_PLAY) return;
    const hit = input.classify(click.x, click.y);
    if (hit.kind === 'tool') { s.tool = hit.tool; s.message = `Tool: ${hit.tool}.`; return; }
    if (hit.kind === 'seed') { s.selectedCrop = hit.crop; s.tool = 'plant'; s.message = `Selected ${hit.crop} seeds — click a tilled bed to plant.`; return; }
    if (hit.kind === 'sell') { playEvent(world.sellAll()); return; }
    if (hit.kind === 'tile') {
      const ev = s.tool === 'plant' ? world.plant(hit.col, hit.row)
        : s.tool === 'water' ? world.water(hit.col, hit.row)
        : s.tool === 'harvest' ? world.harvest(hit.col, hit.row)
        : world.hoe(hit.col, hit.row);
      playEvent(ev);
    }
  }

  function handleInput() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    if (toolKey) world.state.tool = toolKey;
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) playEvent(world.sellAll());
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    for (const click of input.takeClicks()) applyClick(click);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    measure();
    handleInput();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const ev = world.step(STEP);
        if (ev) playEvent(ev);
        accumulator -= STEP;
        if (world.state.day > SEASON_END_DAY) { endSeason(); break; }
      }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best, world.season(), world.seasonDay());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('Sunny Sprout Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
