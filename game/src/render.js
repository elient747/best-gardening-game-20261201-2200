// Sproutkeeper rendering: one canvas, flat shapes, no images, no network.
// Everything is drawn from the world state, so a screenshot is exactly
// what live play looks like at that moment.
import { CROPS, CROP_ORDER, LAYOUT, SEASONS, STAGE, bedCenterX, bedRect } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, world) {
  const season = world.yearDone ? SEASONS[3] : world.season;
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(1, season.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun and drifting clouds.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1150, 90, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const drift = (world.elapsed * 6) % 1400;
  for (const cx of [200 + drift, 700 + drift, 1100 + drift]) {
    const x = ((cx % 1400) + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.ellipse(x, 110, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40, 118, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground.
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 280, 1280, 440);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 280, 1280, 6);
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(20,32,20,0.82)';
  ctx.fillRect(0, 0, 1280, LAYOUT.topBar);
  text(ctx, '🌱 SPROUTKEEPER', 24, 42, 28, '#f5f1de');
  text(ctx, 'a four-season garden', 340, 40, 15, '#cfe3c0', 'left', '500');

  // Season calendar: four chips, the current one lit, with the day count.
  const chipW = 108;
  const x0 = 560;
  SEASONS.forEach((season, i) => {
    const x = x0 + i * (chipW + 10);
    const current = !world.yearDone && world.seasonIndex === i;
    const past = world.seasonIndex > i || world.yearDone;
    ctx.fillStyle = current ? season.accent : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, 12, chipW, 40, 10);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#fff6d6';
      ctx.lineWidth = 2;
      roundRect(ctx, x, 12, chipW, 40, 10);
      ctx.stroke();
    }
    text(ctx, season.short, x + chipW / 2, 30, 14, current ? '#fff' : past ? '#d8d2b8' : '#e8e2c8', 'center');
    text(ctx, current ? `Day ${world.day}/10` : past ? 'done' : '—', x + chipW / 2, 46, 12, current ? '#ffe9a8' : '#b9b39a', 'center', '500');
  });

  // Coins (the score) top right.
  text(ctx, `🪙 ${world.coins}`, 1240, 42, 26, '#ffd94d', 'right');
  text(ctx, `Year 1 · ${world.totalHarvested} harvested`, 1240, 58, 12, '#d8d2b8', 'right', '500');
}

function drawPanel(ctx, world, selectedCrop) {
  const p = LAYOUT.panel;
  ctx.fillStyle = 'rgba(20,32,20,0.72)';
  roundRect(ctx, p.x + 10, p.y + 10, p.w - 20, p.h - 20, 14);
  ctx.fill();
  text(ctx, 'SEED PACKETS', 26, p.y + 38, 15, '#f5f1de');
  text(ctx, 'press 1–4 or click', 26, p.y + 58, 12, '#b9b39a', 'left', '500');

  CROP_ORDER.forEach((name, i) => {
    const crop = CROPS[name];
    const y = p.y + 78 + i * 92;
    const selected = selectedCrop === name;
    ctx.fillStyle = selected ? 'rgba(255,233,168,0.25)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, 22, y, 164, 78, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 2;
      roundRect(ctx, 22, y, 164, 78, 10);
      ctx.stroke();
    }
    // Seed packet: a little bag with the crop's fruit colour.
    ctx.fillStyle = '#f5f1de';
    roundRect(ctx, 34, y + 12, 44, 54, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(56, y + 40, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(56, y + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `[${crop.key}] ${crop.name}`, 90, y + 28, 16, '#f5f1de');
    text(ctx, `${world.seeds[name]} seeds`, 90, y + 48, 13, '#cfe3c0', 'left', '500');
    const inSeason = !world.yearDone && world.seasonIndex === crop.season;
    text(ctx, inSeason ? '★ in season ×2' : `${SEASONS[crop.season].name} crop`, 90, y + 66, 11, inSeason ? '#ffd94d' : '#b9b39a', 'left', '500');
  });

  const hy = p.y + 78 + 4 * 92 + 6;
  text(ctx, 'HARVEST', 26, hy, 15, '#f5f1de');
  CROP_ORDER.forEach((name, i) => {
    const crop = CROPS[name];
    const y = hy + 22 + i * 26;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(36, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name}`, 52, y + 2, 14, '#e8e2c8', 'left', '500');
    text(ctx, `× ${world.harvested[name]}`, 178, y + 2, 14, '#ffd94d', 'right');
  });
  text(ctx, 'Water: Space / click a bed', 26, hy + 22 + 4 * 26 + 18, 12, '#b9b39a', 'left', '500');
  text(ctx, 'Harvest: H · Clear wilt: C', 26, hy + 22 + 4 * 26 + 38, 12, '#b9b39a', 'left', '500');
  text(ctx, 'Shoo snail: X · Pause: P', 26, hy + 22 + 4 * 26 + 58, 12, '#b9b39a', 'left', '500');
}

function drawPlant(ctx, bed, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 26;
  if (bed.stage === STAGE.EMPTY) {
    text(ctx, 'empty — plant a seed', cx, base - 6, 13, 'rgba(255,255,255,0.55)', 'center', '500');
    return;
  }
  const crop = CROPS[bed.crop];
  const sway = Math.sin(bed.progress * 20 + cx) * 2;
  if (bed.stage === STAGE.SEED) {
    // A fresh mound with the seeds just tucked in.
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.ellipse(cx, base - 2, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.arc(cx - 8, base - 8, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 2, base - 11, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 10, base - 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - 34, cx + sway * 2, base - 58);
  ctx.stroke();
  if (bed.stage === STAGE.SPROUT) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 12, base - 30, 12, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, base - 38, 12, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const [lx, ly, r] of [[-20, -44, 13], [20, -50, 13], [-8, -62, 11], [12, -66, 11]]) {
    ctx.beginPath();
    ctx.ellipse(cx + lx + sway, base + ly, r, r * 0.55, lx > 0 ? 0.5 : -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (bed.stage === STAGE.GROWING) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx + sway, base - 74, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (bed.stage === STAGE.READY) {
    // Ripe fruit, glowing so the player sees it is ready.
    ctx.fillStyle = 'rgba(255,233,168,0.35)';
    ctx.beginPath();
    ctx.arc(cx + sway, base - 78, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx - 10 + sway, base - 76, 11, 0, Math.PI * 2);
    ctx.arc(cx + 12 + sway, base - 80, 12, 0, Math.PI * 2);
    ctx.arc(cx + sway, base - 62, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY!  press H', cx, base - 96);
    return;
  }
  // Wilted: brown, drooping.
  ctx.strokeStyle = '#7a5c40';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + 14, base - 20, cx + 4, base - 34);
  ctx.stroke();
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath();
  ctx.ellipse(cx + 2, base - 36, 10, 4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('wilted — press C', cx, base - 96);
}

function drawBed(ctx, world, index) {
  const bed = world.beds[index];
  const rect = bedRect(index);
  const selected = world.gardener.bed === index;
  // Soil.
  ctx.fillStyle = selected ? '#6b4a2f' : '#5d3f27';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 3; i += 1) {
    roundRect(ctx, rect.x + 14, rect.y + 18 + i * 30, rect.w - 28, 12, 6);
    ctx.fill();
  }
  drawPlant(ctx, bed, rect);
  // Moisture bar.
  const barY = rect.y + rect.h - 14;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, rect.x + 14, barY, rect.w - 28, 8, 4);
  ctx.fill();
  ctx.fillStyle = bed.moisture > 0.5 ? '#4db2ff' : bed.moisture > 0.15 ? '#7fb8d8' : '#c98a4b';
  if (bed.moisture > 0.02) {
    roundRect(ctx, rect.x + 14, barY, (rect.w - 28) * bed.moisture, 8, 4);
    ctx.fill();
  }
  text(ctx, bed.moisture <= 0.05 && bed.stage !== STAGE.EMPTY ? 'DRY — water me!' : '', rect.x + rect.w / 2, rect.y - 8, 12, '#e4572e', 'center');
  // Snail.
  if (bed.snail) {
    const sx = rect.x + rect.w - 44;
    const sy = rect.y + 26;
    ctx.fillStyle = '#b08968';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 8, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d3f27';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 2, 5, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'snail! press X', sx - 6, sy - 20, 12, '#5d3f27', 'center');
  }
}

function drawGardener(ctx, world) {
  const x = world.gardener.x;
  const y = LAYOUT.gardenerY;
  const watering = world.gardener.watering > 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 52, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and body.
  ctx.fillStyle = '#3d5a80';
  roundRect(ctx, x - 14, y + 18, 12, 32, 5);
  ctx.fill();
  roundRect(ctx, x + 2, y + 18, 12, 32, 5);
  ctx.fill();
  ctx.fillStyle = '#e07a5f';
  roundRect(ctx, x - 18, y - 12, 36, 34, 10);
  ctx.fill();
  // Arms: one holds the watering can out in front.
  ctx.fillStyle = '#e07a5f';
  ctx.beginPath();
  ctx.arc(x + 22, y - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 26, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9b949';
  ctx.beginPath();
  ctx.ellipse(x, y - 34, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 10, y - 46, 20, 12);
  // The watering can, in hand.
  const canX = x + 30;
  const canY = y - 6 + (watering ? 4 : 0);
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(watering ? -0.5 : -0.12);
  ctx.fillStyle = '#4d96a9';
  roundRect(ctx, -12, -10, 26, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#3d7f92';
  ctx.fillRect(8, -4, 18, 5);
  ctx.beginPath();
  ctx.arc(28, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Water droplets while watering.
  if (watering) {
    const t = 1 - world.gardener.watering / 0.8;
    ctx.fillStyle = '#4db2ff';
    for (let i = 0; i < 7; i += 1) {
      const dx = 34 + i * 7 + Math.sin(i * 2.4) * 4;
      const dy = y + 6 + ((t * 90 + i * 13) % 70);
      ctx.beginPath();
      ctx.arc(x + dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,32,20,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '🌱', 640, 190, 90, '#fff', 'center');
  text(ctx, 'SPROUTKEEPER', 640, 280, 72, '#f5f1de', 'center');
  text(ctx, 'a four-season garden game', 640, 322, 24, '#ffe9a8', 'center', '500');
  text(ctx, 'Plant seeds · water the beds · harvest before they wilt', 640, 372, 19, '#e8e2c8', 'center', '500');
  text(ctx, 'Each crop loves one season — in season it grows twice as fast and pays double.', 640, 400, 19, '#e8e2c8', 'center', '500');
  text(ctx, 'Shoo the snails. Finish the year with the fullest basket.', 640, 428, 19, '#e8e2c8', 'center', '500');
  text(ctx, '← → move   ·   1–4 plant   ·   SPACE water   ·   H harvest', 640, 492, 18, '#ffd94d', 'center');
  text(ctx, 'PRESS SPACE OR CLICK TO START', 640, 548, 22, '#fff', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,32,20,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'PAUSED', 640, 360, 56, '#f5f1de', 'center');
  text(ctx, 'press P to keep gardening', 640, 400, 20, '#cfe3c0', 'center', '500');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,32,20,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(245,241,222,0.96)';
  roundRect(ctx, 340, 150, 600, 400, 18);
  ctx.fill();
  text(ctx, 'THE YEAR IS DONE', 640, 214, 36, '#3d5a2e', 'center');
  text(ctx, `Final score  🪙 ${world.coins}`, 640, 272, 30, '#8c5a1f', 'center');
  text(ctx, `${world.totalHarvested} crops harvested · ${world.stats.wilted} wilted · ${world.stats.snailsShooed} snails shooed`, 640, 312, 17, '#5d6b52', 'center', '500');
  const best = CROP_ORDER.reduce((a, b) => (world.harvested[a] >= world.harvested[b] ? a : b));
  text(ctx, `Best crop: ${CROPS[best].name} × ${world.harvested[best]}`, 640, 344, 17, '#5d6b52', 'center', '500');
  text(ctx, `Planted ${world.stats.planted} · watered ${world.stats.watered} times`, 640, 376, 17, '#5d6b52', 'center', '500');
  text(ctx, 'PRESS R TO PLANT AGAIN', 640, 452, 20, '#3d5a2e', 'center');
  text(ctx, 'Thanks for playing Sproutkeeper!', 640, 500, 15, '#8a8a72', 'center', '500');
}

export function draw(ctx, world, screen, selectedCrop) {
  drawSky(ctx, world);
  drawTopBar(ctx, world);
  drawPanel(ctx, world, selectedCrop);
  for (let i = 0; i < 4; i += 1) drawBed(ctx, world, i);
  drawGardener(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (screen === SCREEN_OVER) drawOver(ctx, world);
}
