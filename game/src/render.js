// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window. All art is drawn in
// code (vector shapes) — no external images, so the game loads offline.
import { CROPS, CROP_KEYS, DAYS_PER_SEASON, FIELD, FONT, GRID, PALETTE, SEASONS, TOOLS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * ratio);
    const h = Math.round(window.innerHeight * ratio);
    canvas.width = w; canvas.height = h;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(v, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(v), x, y);
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function leaf(x, y, s, color, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  /** One crop plant at (cx, baseY), size s, growth stage 1-4. */
  function drawCrop(cropKey, stage, cx, baseY, s) {
    const c = CROPS[cropKey];
    if (stage === 1) {
      circle(cx - 8, baseY - 4, 3, '#5d4037'); circle(cx + 6, baseY - 6, 3, '#5d4037'); circle(cx, baseY - 2, 3, '#6d4c41');
      return;
    }
    const stemH = stage === 2 ? 12 * s : stage === 3 ? 22 * s : 28 * s;
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - stemH); ctx.stroke();
    leaf(cx - 8 * s, baseY - stemH * 0.5, 8 * s, c.leaf, -0.6);
    leaf(cx + 8 * s, baseY - stemH * 0.55, 8 * s, c.leaf, 0.6);
    if (stage === 2) return;
    const fy = baseY - stemH - 4;
    if (stage === 3) { circle(cx, fy, 5 * s, c.color); return; }
    if (cropKey === 'tomato') { circle(cx - 8, fy, 8, c.color); circle(cx + 8, fy - 4, 8, c.color); circle(cx, fy + 4, 7, '#d63d2a'); }
    else if (cropKey === 'carrot') { leaf(cx - 6, fy - 6, 7, '#66bb6a', -0.8); leaf(cx + 6, fy - 6, 7, '#66bb6a', 0.8); ctx.fillStyle = c.color; ctx.beginPath(); ctx.moveTo(cx - 7, fy); ctx.lineTo(cx + 7, fy); ctx.lineTo(cx, fy + 16); ctx.closePath(); ctx.fill(); }
    else if (cropKey === 'pumpkin') { circle(cx, fy + 2, 13, c.color); ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, fy - 10); ctx.lineTo(cx, fy - 16); ctx.stroke(); }
    else if (cropKey === 'strawberry') { circle(cx - 7, fy, 6, c.color); circle(cx + 7, fy - 3, 6, '#d81b60'); circle(cx, fy + 5, 6, c.color); }
    else if (cropKey === 'corn') { ctx.fillStyle = c.color; rr(ctx, cx - 6, fy - 18, 12, 22, 5); ctx.fill(); ctx.fillStyle = '#fff176'; ctx.fillRect(cx - 3, fy - 14, 2, 14); ctx.fillRect(cx + 2, fy - 14, 2, 14); }
    else { // sunflower
      for (let p = 0; p < 8; p += 1) { const a = (p / 8) * Math.PI * 2; leaf(cx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 6, '#ffca28', a); }
      circle(cx, fy, 8, '#6d4c41');
    }
  }

  function drawWateringCan(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#3aa7e0'; rr(ctx, -16, -14, 32, 26, 6); ctx.fill();
    ctx.fillStyle = '#2b8bc4'; ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(30, -20); ctx.lineTo(34, -14); ctx.lineTo(18, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b8bc4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-18, -2, 10, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#7ec8f0'; circle(34, -20, 4, '#7ec8f0');
    ctx.fillStyle = '#4fc3f7';
    for (const [dx, dy] of [[38, -6], [44, 2], [36, 8]]) circle(dx, dy, 2.5, '#4fc3f7');
    ctx.restore();
  }

  function drawWeatherIcon(kind, x, y) {
    if (kind === 'sunny') { circle(x, y, 12, '#ffd54f'); ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2; for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); ctx.lineTo(x + Math.cos(a) * 21, y + Math.sin(a) * 21); ctx.stroke(); } }
    else if (kind === 'rainy') { ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.ellipse(x, y - 2, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4fc3f7'; for (const dx of [-8, 0, 8]) { ctx.fillRect(x + dx - 1, y + 10, 2, 8); } }
    else { ctx.fillStyle = '#b0bec5'; ctx.beginPath(); ctx.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); circle(x - 8, y - 4, 8, '#cfd8dc'); }
  }

  function drawTopBar(state, season, seasonDay) {
    ctx.fillStyle = PALETTE.panel; ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, 64, FIELD.width, 3);
    text('Sunny Sprout Garden', 18, 40, 24, PALETTE.text, 'left', true);
    text(`Coins  ${state.coins}`, 360, 40, 22, '#b8860b', 'left', true);
    circle(352, 32, 9, PALETTE.gold); text('¢', 352, 36, 13, '#7a5a00', 'center', true);
    text(`Level ${state.level}`, 500, 40, 20, PALETTE.text, 'left', true);
    text(`Harvest ${state.harvestedTotal}`, 600, 40, 20, PALETTE.text, 'left', true);
    // Season calendar: season name + 7 day cells.
    text(`${season.name}  •  Day ${seasonDay} / ${DAYS_PER_SEASON}`, 760, 26, 18, PALETTE.text, 'left', true);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const x = 760 + d * 34;
      ctx.fillStyle = d + 1 === seasonDay ? PALETTE.gold : '#f3e2b8';
      rr(ctx, x, 34, 28, 22, 5); ctx.fill();
      if (d + 1 < seasonDay) { ctx.fillStyle = '#8d6e63'; ctx.beginPath(); ctx.moveTo(x + 9, 45); ctx.lineTo(x + 14, 50); ctx.lineTo(x + 20, 40); ctx.stroke(); }
      text(d + 1, x + 14, 50, 13, PALETTE.text, 'center', d + 1 === seasonDay);
    }
    drawWeatherIcon(state.weather, 1020, 34);
    text(state.weather, 1040, 40, 18, PALETTE.muted, 'left');
    text('P pause', 1180, 40, 16, PALETTE.muted, 'left');
  }

  function drawLeftPanel(state) {
    ctx.fillStyle = PALETTE.panel; rr(ctx, 12, 76, 260, 624, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; rr(ctx, 12, 76, 260, 624, 14); ctx.stroke();
    text('TOOLS  (keys 1-4)', 28, 104, 16, PALETTE.muted, 'left', true);
    const tools = [['plant', '🌱 Plant'], ['water', '💧 Water'], ['harvest', '🧺 Harvest'], ['hoe', '⛏ Hoe']];
    tools.forEach(([key, label], i) => {
      const y = 116 + i * 40;
      const active = state.tool === key;
      ctx.fillStyle = active ? '#ffe0b2' : '#fdf3d8';
      rr(ctx, 24, y, 236, 32, 8); ctx.fill();
      if (active) { ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 2; rr(ctx, 24, y, 236, 32, 8); ctx.stroke(); }
      text(label, 36, y + 22, 17, PALETTE.text, 'left', active);
      text(TOOLS[key].key, 240, y + 22, 15, PALETTE.muted, 'center');
    });
    text('SEED SHOP — click to buy', 28, 300, 16, PALETTE.muted, 'left', true);
    CROP_KEYS.forEach((key, i) => {
      const y = 312 + i * 30;
      const c = CROPS[key];
      text(c.name, 28, y + 20, 16, PALETTE.text, 'left');
      text(`own ${state.seeds[key]}`, 130, y + 20, 15, PALETTE.muted, 'left');
      ctx.fillStyle = '#fff3c4'; rr(ctx, 184, y + 2, 56, 24, 6); ctx.fill();
      text(`${c.seed}c`, 212, y + 20, 15, '#b8860b', 'center', true);
      drawCrop(key, 4, 256, y + 22, 0.5);
    });
    text('HARVEST BASKET', 28, 516, 16, PALETTE.muted, 'left', true);
    let hy = 528;
    CROP_KEYS.forEach((key) => {
      if (!state.harvest[key]) return;
      text(`${CROPS[key].name}  × ${state.harvest[key]}`, 28, hy + 16, 16, PALETTE.text, 'left');
      hy += 22;
    });
    if (hy === 528) text('Nothing harvested yet.', 28, 544, 15, PALETTE.muted, 'left');
    ctx.fillStyle = PALETTE.accent; rr(ctx, 24, 640, 236, 40, 10); ctx.fill();
    text('SELL ALL HARVEST  (S)', 142, 666, 17, '#ffffff', 'center', true);
  }

  function drawRightPanel(state, season, seasonDay) {
    ctx.fillStyle = PALETTE.panel; rr(ctx, 1026, 76, 242, 624, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; rr(ctx, 1026, 76, 242, 624, 14); ctx.stroke();
    text('SEASON', 1042, 104, 16, PALETTE.muted, 'left', true);
    text(season.name, 1042, 140, 30, PALETTE.text, 'left', true);
    drawWeatherIcon(state.weather, 1220, 126);
    text(`Day ${seasonDay} of ${DAYS_PER_SEASON}`, 1042, 168, 17, PALETTE.text, 'left');
    text(`Growth speed  ×${season.growth}`, 1042, 194, 17, PALETTE.text, 'left');
    text(state.weather === 'rainy' ? 'Rain waters all crops!' : state.weather === 'sunny' ? 'Sunny — crops love it.' : 'Cloudy — steady growth.', 1042, 220, 15, PALETTE.muted, 'left');
    const next = SEASONS[(state.seasonIndex + 1) % SEASONS.length];
    text(`Next: ${next.name}`, 1042, 246, 15, PALETTE.muted, 'left');
    text('GOALS', 1042, 292, 16, PALETTE.muted, 'left', true);
    const goal = 6 * state.level;
    text(`Harvest ${Math.min(state.harvestedTotal, goal)} / ${goal}  →  Level ${state.level + 1}`, 1042, 320, 16, PALETTE.text, 'left');
    text(`Coins earned  ${state.earnedTotal}`, 1042, 348, 16, PALETTE.text, 'left');
    text(`Weeds pulled  ${state.weedsPulled}`, 1042, 376, 16, PALETTE.text, 'left');
    ctx.fillStyle = '#e8f5d8'; rr(ctx, 1042, 392, 210, 10, 5); ctx.fill();
    ctx.fillStyle = PALETTE.green; rr(ctx, 1042, 392, 210 * Math.min(1, state.harvestedTotal / goal), 10, 5); ctx.fill();
    text('HOW TO PLAY', 1042, 452, 16, PALETTE.muted, 'left', true);
    const lines = ['1 Hoe a bed, then plant a seed', '2 Water it — watered crops grow', '3 Harvest when it is ripe', '4 Sell the basket, buy more seeds', '5 Weeds & pests — hoe them off', 'Keys: 1-4 tools · S sell · P pause', 'Mouse: click beds and shop'];
    lines.forEach((l, i) => text(l, 1042, 480 + i * 26, 15, PALETTE.text, 'left'));
  }

  function drawGarden(state) {
    // Grass + fence.
    ctx.fillStyle = SEASONS[state.seasonIndex].grass; ctx.fillRect(284, 76, 734, 624);
    ctx.fillStyle = '#f5e6c8'; ctx.fillRect(284, 76, 734, 8);
    for (let x = 292; x < 1010; x += 44) { ctx.fillStyle = '#d9b380'; ctx.fillRect(x, 76, 8, 8); }
    state.tiles.forEach((t, i) => {
      const col = i % GRID.cols, row = Math.floor(i / GRID.cols);
      const x = GRID.x + col * (GRID.tile + GRID.gap);
      const y = GRID.y + row * (GRID.tile + GRID.gap);
      ctx.fillStyle = t.tilled ? PALETTE.dirt : '#a9805a';
      rr(ctx, x, y, GRID.tile, GRID.tile, 12); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let f = 0; f < 3; f += 1) ctx.fillRect(x + 10, y + 24 + f * 30, GRID.tile - 20, 5);
      if (t.crop) {
        drawCrop(t.crop, t.stage, x + GRID.tile / 2, y + GRID.tile - 22, 1);
        // Water bar.
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; rr(ctx, x + 12, y + GRID.tile - 12, GRID.tile - 24, 6, 3); ctx.fill();
        ctx.fillStyle = t.water > 20 ? '#4fc3f7' : '#e57373';
        rr(ctx, x + 12, y + GRID.tile - 12, (GRID.tile - 24) * (t.water / 100), 6, 3); ctx.fill();
        if (t.stage === 4) {
          text('RIPE!', x + GRID.tile / 2, y + 20, 13, '#fff176', 'center', true);
          circle(x + GRID.tile - 14, y + 16, 5, '#fff176');
        }
        if (t.weed) { ctx.fillStyle = '#2e7d32'; for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(x + GRID.tile / 2 + dx, y + GRID.tile - 6); ctx.lineTo(x + GRID.tile / 2 + dx - 5, y + GRID.tile - 22); ctx.lineTo(x + GRID.tile / 2 + dx + 5, y + GRID.tile - 22); ctx.closePath(); ctx.fill(); } }
        if (t.pest) { circle(x + 16, y + 18, 6, '#4a2c2a'); circle(x + 12, y + 14, 2, '#fff'); circle(x + 20, y + 14, 2, '#fff'); }
      } else if (!t.tilled) {
        text('hoe me', x + GRID.tile / 2, y + GRID.tile / 2 + 5, 14, 'rgba(255,255,255,0.75)', 'center');
      }
    });
    // Watering can in hand at the cursor when the water tool is active.
    if (state.tool === 'water') drawWateringCan(state.cursor.x, state.cursor.y - 30, 1.1);
    else if (state.tool === 'plant') { ctx.fillStyle = 'rgba(255,255,255,0.9)'; circle(state.cursor.x, state.cursor.y - 30, 12, 'rgba(255,255,255,0.9)'); text(CROPS[state.selectedCrop].name, state.cursor.x, state.cursor.y - 52, 13, '#ffffff', 'center', true); }
    // Day progress + message bar under the garden.
    ctx.fillStyle = 'rgba(255,248,231,0.95)'; rr(ctx, 284, 612, 734, 88, 12); ctx.fill();
    text(`Day ${state.day}  •  ${state.weather}  •  ${Math.round((state.dayTimer / 45) * 100)}% through the day`, 300, 640, 15, PALETTE.muted, 'left');
    ctx.fillStyle = '#e8f5d8'; rr(ctx, 300, 650, 300, 8, 4); ctx.fill();
    ctx.fillStyle = PALETTE.green; rr(ctx, 300, 650, 300 * Math.min(1, state.dayTimer / 45), 8, 4); ctx.fill();
    text(state.message, 300, 688, 17, PALETTE.text, 'left');
  }

  function drawPanel(title, lines, prompt, accent) {
    const w = 640; const h = 150 + lines.length * 34 + 60;
    const x = (FIELD.width - w) / 2; const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(40,30,20,0.45)'; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel; rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 18); ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 44, accent || PALETTE.text, 'center', true);
    lines.forEach((l, i) => text(l, FIELD.width / 2, y + 112 + i * 34, 21, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 36, 22, PALETTE.accent, 'center', true);
  }

  function draw(state, screen, best, season, seasonDay) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#8ec9ee'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Sky.
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.sky); grad.addColorStop(1, '#e8f7d8');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    circle(1140, 110, 34, '#ffd54f');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(220, 100, 60, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(560, 70, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
    drawTopBar(state, season, seasonDay);
    drawLeftPanel(state);
    drawRightPanel(state, season, seasonDay);
    drawGarden(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('Sunny Sprout Garden', [
        'Hoe a bed, plant a seed, water it, harvest it.',
        'Sell your harvest, buy more seeds, grow through',
        'Spring, Summer, Autumn and Winter.',
        `Best harvest so far: ${best} crops`,
      ], 'Press Space or click to start', PALETTE.green);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['Your crops are waiting patiently.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      drawPanel(`Season ${season.name} complete!`, [
        `Harvested ${state.harvestedTotal} crops  •  Earned ${state.earnedTotal} coins`,
        `Level ${state.level} gardener  •  Weeds pulled ${state.weedsPulled}`,
        `Best harvest so far: ${best} crops`,
      ], 'Press Space or click to play again', PALETTE.accent);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
