// Sunny Sprout Garden — every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'sunny-sprout-garden.best';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Garden grid: 6 beds across, 4 down. */
export const GRID = { cols: 6, rows: 4, x: 292, y: 118, tile: 112, gap: 10 };

/** Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature. */
export const STAGES = ['empty', 'seed', 'sprout', 'growing', 'mature'];

export const CROPS = {
  tomato:    { name: 'Tomato',    emoji: '🍅', seed: 6,  sell: 14, growDays: 2, water: 55, bonus: 'summer', color: '#e5533d', leaf: '#3f9e4d' },
  carrot:    { name: 'Carrot',    emoji: '🥕', seed: 4,  sell: 10, growDays: 2, water: 45, bonus: 'spring', color: '#f28c28', leaf: '#4caf50' },
  pumpkin:   { name: 'Pumpkin',   emoji: '🎃', seed: 10, sell: 26, growDays: 4, water: 65, bonus: 'autumn', color: '#f57c00', leaf: '#2e7d32' },
  strawberry:{ name: 'Strawberry',emoji: '🍓', seed: 8,  sell: 20, growDays: 3, water: 60, bonus: 'spring', color: '#e91e63', leaf: '#43a047' },
  corn:      { name: 'Corn',      emoji: '🌽', seed: 7,  sell: 16, growDays: 3, water: 50, bonus: 'summer', color: '#fdd835', leaf: '#558b2f' },
  sunflower: { name: 'Sunflower', emoji: '🌻', seed: 5,  sell: 12, growDays: 2, water: 40, bonus: 'summer', color: '#ffca28', leaf: '#689f38' },
};
export const CROP_KEYS = Object.keys(CROPS);

export const TOOLS = {
  plant:   { name: 'Plant',   key: '1', hint: 'Click a tilled bed to plant the selected seed' },
  water:   { name: 'Water',   key: '2', hint: 'Click a crop to water it — watered crops grow' },
  harvest: { name: 'Harvest', key: '3', hint: 'Click a ripe crop to harvest it for coins' },
  hoe:     { name: 'Hoe / Clear', key: '4', hint: 'Click a bed to till it, or clear weeds and pests' },
};

export const SEASONS = [
  { name: 'Spring', emoji: '🌸', sky: '#bfe8ff', grass: '#7ec850', growth: 1.0 },
  { name: 'Summer', emoji: '☀️', sky: '#ffe9a8', grass: '#5da83c', growth: 1.25 },
  { name: 'Autumn', emoji: '🍂', sky: '#ffd9a0', grass: '#c98a3d', growth: 0.9 },
  { name: 'Winter', emoji: '❄️', sky: '#dfe9f5', grass: '#a8c6a0', growth: 0.6 },
];
export const DAYS_PER_SEASON = 7;
export const DAY_SECONDS = 45;

export const PALETTE = {
  sky: '#aee3ff', grass: '#7ec850', dirt: '#8a5a33', dirtDark: '#6e4525',
  bed: '#9c6b3f', panel: '#fff8e7', panelEdge: '#e8c98a', text: '#3d2b1f',
  muted: '#7a6a58', accent: '#e8873a', green: '#3f9e4d', blue: '#3aa7e0',
  gold: '#f2b705', red: '#e5533d', white: '#ffffff',
};
