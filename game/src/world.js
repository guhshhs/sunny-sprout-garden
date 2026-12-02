// Garden world: beds, crops, water, weeds, pests, seasons, shop and coins.
// Pure state + rules — no drawing here. Every action returns a small event
// string the loop turns into a sound and a status message.
import { CROPS, CROP_KEYS, DAYS_PER_SEASON, DAY_SECONDS, GRID, SEASONS } from './config.js';

export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_COIN = 'coin';
export const EVENT_WEED = 'weed';
export const EVENT_SEASON = 'season';

function emptyTile() {
  return { crop: null, stage: 0, growth: 0, water: 0, weed: false, pest: false, tilled: false };
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      coins: 40, day: 1, seasonIndex: 0, dayTimer: 0, weather: 'sunny',
      selectedCrop: 'tomato', tool: 'water',
      seeds: { tomato: 4, carrot: 4, pumpkin: 2, strawberry: 3, corn: 3, sunflower: 3 },
      harvest: { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0, corn: 0, sunflower: 0 },
      harvestedTotal: 0, earnedTotal: 0, level: 1, weedsPulled: 0,
      tiles: Array.from({ length: GRID.cols * GRID.rows }, emptyTile),
      message: 'Welcome to Sunny Sprout Garden!',
      cursor: { x: GRID.x + 2 * (GRID.tile + GRID.gap) + 56, y: GRID.y + 56 },
      paused: false,
    };
  }

  function season() { return SEASONS[state.seasonIndex]; }
  function seasonDay() { return ((state.day - 1) % DAYS_PER_SEASON) + 1; }
  function tileAt(col, row) { return state.tiles[row * GRID.cols + col]; }

  function plant(col, row) {
    const t = tileAt(col, row);
    const key = state.selectedCrop;
    if (!t.tilled) { state.message = 'Hoe the bed first (tool 4), then plant.'; return null; }
    if (t.crop) { state.message = 'That bed already has a crop.'; return null; }
    if (state.seeds[key] <= 0) { state.message = `${CROPS[key].name} seeds are out — buy more in the shop!`; return null; }
    state.seeds[key] -= 1;
    t.crop = key; t.stage = 1; t.growth = 0; t.water = 50;
    state.message = `Planted ${CROPS[key].name}. Water it to help it grow!`;
    return EVENT_PLANT;
  }

  function water(col, row) {
    const t = tileAt(col, row);
    if (!t.crop) { state.message = 'Nothing to water here — plant a seed first.'; return null; }
    if (t.stage >= 4) { state.message = 'It is ripe! Harvest it (tool 3).'; return null; }
    t.water = 100;
    state.message = `Watered the ${CROPS[t.crop].name}.`;
    return EVENT_WATER;
  }

  function harvest(col, row) {
    const t = tileAt(col, row);
    if (!t.crop || t.stage < 4) { state.message = 'Not ripe yet — wait for it to grow.'; return null; }
    const key = t.crop;
    const bonus = CROPS[key].bonus === season().name.toLowerCase() ? 4 : 0;
    const value = CROPS[key].sell + bonus;
    state.harvest[key] += 1; state.harvestedTotal += 1;
    state.coins += value; state.earnedTotal += value;
    state.level = 1 + Math.floor(state.harvestedTotal / 6);
    Object.assign(t, emptyTile(), { tilled: true });
    state.message = `Harvested ${CROPS[key].name} +${value} coins!${bonus ? ' Season bonus!' : ''}`;
    return EVENT_HARVEST;
  }

  function hoe(col, row) {
    const t = tileAt(col, row);
    if (t.weed || t.pest) {
      t.weed = false; t.pest = false; state.weedsPulled += 1;
      state.message = 'Cleared weeds and pests. The bed is safe again.';
      return EVENT_WEED;
    }
    if (t.crop) { state.message = 'That bed has a growing crop — leave it be.'; return null; }
    t.tilled = !t.tilled;
    state.message = t.tilled ? 'Bed tilled and ready for seeds.' : 'Bed left fallow.';
    return EVENT_PLANT;
  }

  function buySeed(key) {
    const c = CROPS[key];
    if (state.coins < c.seed) { state.message = `Not enough coins for ${c.name} seeds (${c.seed}c).`; return null; }
    state.coins -= c.seed; state.seeds[key] += 1;
    state.message = `Bought 1 ${c.name} seed for ${c.seed} coins.`;
    return EVENT_COIN;
  }

  function sellAll() {
    let total = 0;
    for (const k of CROP_KEYS) { total += state.harvest[k] * CROPS[k].sell; state.harvest[k] = 0; }
    if (!total) { state.message = 'Nothing in the harvest basket to sell yet.'; return null; }
    state.coins += total; state.earnedTotal += total;
    state.message = `Sold the harvest basket for ${total} coins!`;
    return EVENT_COIN;
  }

  function rollWeather() {
    const r = random();
    state.weather = r < 0.55 ? 'sunny' : r < 0.8 ? 'cloudy' : 'rainy';
    if (state.weather === 'rainy') for (const t of state.tiles) if (t.crop) t.water = 100;
  }

  function advanceDay() {
    state.day += 1; state.dayTimer = 0;
    const newSeason = Math.floor((state.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
    const changed = newSeason !== state.seasonIndex;
    state.seasonIndex = newSeason;
    rollWeather();
    for (const t of state.tiles) {
      if (!t.crop || t.stage >= 4) continue;
      const rate = season().growth * (t.water > 20 ? 1 : 0.25) / CROPS[t.crop].growDays;
      t.growth += rate;
      t.water = Math.max(0, t.water - 35);
      if (t.growth >= 1) { t.stage = 4; t.growth = 1; }
      else if (t.growth >= 0.66) t.stage = 3;
      else if (t.growth >= 0.33) t.stage = 2;
      if (random() < 0.12) t.weed = true;
      if (random() < 0.07) t.pest = true;
    }
    state.message = changed
      ? `A new season: ${season().name}! Crops grow ${season().growth}x fast.`
      : `Day ${state.day} — ${state.weather === 'rainy' ? 'Rain watered everything!' : state.weather}.`;
    return changed ? EVENT_SEASON : null;
  }

  /** Advance the clock; growth happens at day boundaries. Returns an event or null. */
  function step(dt) {
    state.dayTimer += dt;
    if (state.dayTimer >= DAY_SECONDS) return advanceDay();
    return null;
  }

  /** Demo garden for screenshots: beds at every growth stage, watered, ready. */
  function stageDemoGarden() {
    const plan = [
      ['tomato', 4], ['carrot', 4], ['pumpkin', 3], ['strawberry', 4], ['corn', 2], ['sunflower', 3],
      ['tomato', 2], ['carrot', 3], ['pumpkin', 4], ['strawberry', 1], ['corn', 4], ['sunflower', 2],
      ['tomato', 1], ['carrot', 2], ['pumpkin', 2], ['strawberry', 3], ['corn', 1], ['sunflower', 4],
      ['tomato', 3], ['carrot', 1], ['pumpkin', 1], ['strawberry', 2], ['corn', 3], ['sunflower', 1],
    ];
    state.tiles.forEach((t, i) => {
      const [crop, stage] = plan[i];
      Object.assign(t, { crop, stage, growth: stage / 4, water: 70 + (i % 3) * 10, tilled: true, weed: false, pest: false });
    });
    state.tiles[7].weed = true;
    state.coins = 128; state.day = 5; state.seasonIndex = 0; state.weather = 'sunny';
    state.seeds = { tomato: 5, carrot: 6, pumpkin: 2, strawberry: 4, corn: 3, sunflower: 5 };
    state.harvest = { tomato: 6, carrot: 8, pumpkin: 1, strawberry: 3, corn: 2, sunflower: 4 };
    state.harvestedTotal = 24; state.earnedTotal = 186; state.level = 5;
    state.tool = 'water'; state.selectedCrop = 'tomato';
    state.cursor = { x: GRID.x + 2 * (GRID.tile + GRID.gap) + 56, y: GRID.y + 56 };
    state.message = 'Water the thirsty crops, then harvest the ripe ones!';
  }

  function reset() {
    const fresh = freshState();
    Object.keys(state).forEach((k) => { state[k] = fresh[k]; });
    state.tiles.forEach((t) => Object.assign(t, emptyTile()));
  }

  return {
    state, season, seasonDay, tileAt, plant, water, harvest, hoe,
    buySeed, sellAll, step, advanceDay, stageDemoGarden, reset,
  };
}
