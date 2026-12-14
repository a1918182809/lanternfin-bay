/* Lanternfin Bay — the water column: depth gradient, sun shafts, caustics, rippling surface and glints */
import { FG } from './util.js';
import { skyColors, daylight, sunPosition } from './scenery.js';

const water = { glints: [], rays: [] };

export function initWater(W) {
  const rng = FG.seeded(555);
  water.glints = [];
  for (let i = 0; i < 90; i++) water.glints.push({ x: rng() * W, p: rng() * 10, rate: 1.5 + rng() * 3, s: 1.5 + rng() * 3.5 });
  water.rays = [];
  for (let i = 0; i < 8; i++) water.rays.push({ x: (i + 0.3 + rng() * 0.4) * (W / 8), w: 30 + rng() * 60, p: rng() * 6, len: 420 + rng() * 380 });
}

/** Surface polygon helper: walks the wave from left to right. */
function surfacePath(ctx, W, t, offset) {
  ctx.moveTo(-4, FG.surfaceY(-4, t) + offset);
  for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, FG.surfaceY(x, t) + offset);
}

export function drawWaterBody(ctx, W, t, f) {
  const { bot } = skyColors(f);
  const day = daylight(f);
  const top = FG.mixArr(FG.mixArr('#2a9fbd', bot, 0.22), '#123a5a', 1 - day);
  const g = ctx.createLinearGradient(0, FG.WL, 0, FG.WORLD_H);
  g.addColorStop(0, FG.css(top));
  g.addColorStop(0.1, FG.mix('#1b7398', '#0e3352', 1 - day));
  g.addColorStop(0.3, FG.mix('#10456f', '#0a2340', 1 - day));
  g.addColorStop(0.55, '#0c2a52');
  g.addColorStop(0.78, '#081a3c');
  g.addColorStop(1, '#040b20');
  ctx.fillStyle = g;
  ctx.beginPath();
  surfacePath(ctx, W, t, 0);
  ctx.lineTo(W + 8, FG.WORLD_H + 10);
  ctx.lineTo(-4, FG.WORLD_H + 10);
  ctx.closePath();
  ctx.fill();
}

export function drawLightShafts(ctx, W, t, f) {
  const day = daylight(f);
  const sun = sunPosition(W, f);
  const slant = (sun.x - W / 2) / W * -0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of water.rays) {
    const a = (0.075 + Math.sin(t * 0.5 + r.p) * 0.035) * day;
    if (a <= 0.005) continue;
    const x0 = r.x + Math.sin(t * 0.3 + r.p) * 20;
    const g = ctx.createLinearGradient(0, FG.WL, 0, FG.WL + r.len);
    g.addColorStop(0, 'rgba(210,245,255,' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(210,245,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - r.w * 0.3, FG.WL);
    ctx.lineTo(x0 + r.w * 0.3, FG.WL);
    ctx.lineTo(x0 + r.w + slant * r.len, FG.WL + r.len);
    ctx.lineTo(x0 - r.w + slant * r.len, FG.WL + r.len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Dancing net of light just under the surface. */
export function drawCaustics(ctx, W, t, f) {
  const day = daylight(f);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 7; row++) {
    const y0 = FG.WL + 14 + row * 17;
    const a = (0.09 - row * 0.011) * day;
    if (a <= 0) continue;
    ctx.strokeStyle = 'rgba(200,250,255,' + a.toFixed(3) + ')';
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) {
      const y = y0 + Math.sin(x * 0.035 + t * 1.3 + row) * 5 + Math.sin(x * 0.11 - t * 2.1 + row * 2) * 2.5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSurface(ctx, W, t, f) {
  const day = daylight(f);
  const { bot } = skyColors(f);
  // sky reflected in the top skin of the water
  const skin = ctx.createLinearGradient(0, FG.WL - 8, 0, FG.WL + 34);
  skin.addColorStop(0, FG.css(FG.mixArr(bot, '#ffffff', 0.25), 0.55));
  skin.addColorStop(1, FG.css(bot, 0));
  ctx.fillStyle = skin;
  ctx.beginPath();
  surfacePath(ctx, W, t, 0);
  ctx.lineTo(W + 8, FG.WL + 36);
  ctx.lineTo(-4, FG.WL + 36);
  ctx.closePath();
  ctx.fill();

  // sun glitter path on the water
  const sun = sunPosition(W, f);
  const warm = FG.mixArr('#ffd39a', '#fffbe8', day);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const yy = FG.WL + 3 + i * 1.6;
    const spread = 18 + i * 7;
    const x = sun.x + Math.sin(t * 2.4 + i * 1.7) * spread;
    const a = (0.5 - i * 0.017) * (0.5 + 0.5 * Math.sin(t * 5 + i * 2.3));
    if (a <= 0.02) continue;
    ctx.fillStyle = FG.css(warm, a);
    ctx.fillRect(x - (10 + i), yy + FG.wave(x, t), 20 + i * 2, 1.4);
  }
  // twinkling glints across the bay
  for (const g of water.glints) {
    const k = Math.pow(Math.max(0, Math.sin(t * g.rate + g.p)), 10) * (0.35 + day * 0.65);
    if (k < 0.05) continue;
    const y = FG.surfaceY(g.x, t) + 1;
    ctx.fillStyle = 'rgba(255,255,255,' + k.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(g.x - g.s * 2, y); ctx.lineTo(g.x, y - g.s * 0.6); ctx.lineTo(g.x + g.s * 2, y); ctx.lineTo(g.x, y + g.s * 0.6);
    ctx.fill();
  }
  ctx.restore();

  // crisp surface line
  ctx.strokeStyle = 'rgba(235,252,255,' + (0.45 + day * 0.35).toFixed(3) + ')';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); surfacePath(ctx, W, t, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath(); surfacePath(ctx, W, t * 1.3 + 2, 6); ctx.stroke();
}

/** Foam where the hull meets the water. */
export function drawFrontWater(ctx, W, t, f, x0, x1) {
  const cx = (x0 + x1) / 2;
  for (let x = x0 + 20; x <= x1 - 20; x += 5) {
    const a = 0.75 * Math.pow(1 - Math.abs(x - cx) / ((x1 - x0) / 2 - 20), 0.6) * (0.6 + 0.4 * Math.sin(t * 3 + x * 0.2));
    if (!(a > 0.03)) continue;
    ctx.fillStyle = 'rgba(245,253,255,' + a.toFixed(3) + ')';
    ctx.fillRect(x, FG.surfaceY(x, t) - 0.5, 4, 2);
  }
}

/** Darkens everything with depth and adds a soft vignette; drawn in screen space. */
export function drawDepthFog(ctx, vw, vh, camY, f) {
  const night = 1 - daylight(f);
  const deep = FG.clamp((camY - 100) / 900, 0, 1);
  const g = ctx.createRadialGradient(vw / 2, vh * 0.45, vh * 0.35, vw / 2, vh * 0.5, vh * 0.95);
  g.addColorStop(0, 'rgba(2,6,18,0)');
  g.addColorStop(1, 'rgba(2,6,18,' + (0.32 + deep * 0.35 + night * 0.15).toFixed(3) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);
}
