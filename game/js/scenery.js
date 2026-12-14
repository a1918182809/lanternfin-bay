/* Lanternfin Bay — everything above the water: sky, sun, clouds, hills, gulls, the lighthouse isle */
import { FG } from './util.js';

const SKY_TOP = [[0, '#27325f'], [0.1, '#4a7cc2'], [0.5, '#3b8ed8'], [0.78, '#5675bd'], [0.92, '#3b2f6c'], [1, '#161735']];
const SKY_BOT = [[0, '#f4a473'], [0.1, '#d3e8f1'], [0.5, '#c6e7f7'], [0.78, '#f6d397'], [0.92, '#f07757'], [1, '#6c3f73']];

const sky = { clouds: [], stars: [], birds: [], hills: [[], []] };

export function skyColors(f) {
  return { top: FG.keyColor(SKY_TOP, f), bot: FG.keyColor(SKY_BOT, f) };
}

/** 0 at night, 1 at noon: how much sunlight reaches the bay. */
export function daylight(f) {
  return FG.clamp(Math.sin(Math.PI * FG.clamp(f * 1.05, 0, 1)) * 1.4, 0.18, 1);
}

export function sunPosition(W, f) {
  return { x: W * (0.1 + 0.8 * f), y: FG.WL - 20 - Math.sin(Math.PI * f) * 185 };
}

function makeCloud(rng, W) {
  const puffs = [];
  const n = 5 + Math.floor(rng() * 5);
  const w = 90 + rng() * 140;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    puffs.push({ x: (u - 0.5) * w, y: -Math.sin(u * Math.PI) * (14 + rng() * 16), r: 16 + rng() * 20 * Math.sin(u * Math.PI + 0.3) + 8 });
  }
  return { x: rng() * W, y: 40 + rng() * 120, speed: 4 + rng() * 9, scale: 0.6 + rng() * 0.6, puffs, w };
}

export function initScenery(W) {
  const rng = FG.seeded(1234);
  sky.clouds = [];
  for (let i = 0; i < 7; i++) sky.clouds.push(makeCloud(rng, W));
  sky.stars = [];
  for (let i = 0; i < 90; i++) sky.stars.push({ x: rng() * W, y: rng() * (FG.WL - 40), r: 0.4 + rng() * 1.3, p: rng() * 6 });
  sky.birds = [];
  for (let i = 0; i < 4; i++) sky.birds.push({ x: rng() * W, y: 60 + rng() * 90, v: 26 + rng() * 22, p: rng() * 6, s: 0.7 + rng() * 0.5 });
  for (let layer = 0; layer < 2; layer++) {
    const pts = [];
    const r2 = FG.seeded(77 + layer * 9);
    for (let x = 0; x <= W + 60; x += 40) {
      pts.push([x, FG.WL - (layer === 0 ? 34 : 18) - Math.abs(Math.sin(x * 0.004 + layer * 2)) * (layer === 0 ? 46 : 22) - r2() * 8]);
    }
    sky.hills[layer] = pts;
  }
}

function drawCloud(ctx, c, light, shadow) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.scale, c.scale);
  ctx.fillStyle = shadow;
  for (const p of c.puffs) { ctx.beginPath(); ctx.arc(p.x + 4, p.y + 7, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = light;
  for (const p of c.puffs) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const p of c.puffs) { ctx.beginPath(); ctx.arc(p.x - p.r * 0.25, p.y - p.r * 0.3, p.r * 0.55, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawGull(ctx, b, t) {
  const flap = Math.sin(t * 7 + b.p) * 6 * b.s;
  ctx.strokeStyle = 'rgba(30,35,50,0.75)';
  ctx.lineWidth = 1.6 * b.s;
  ctx.beginPath();
  ctx.moveTo(b.x - 11 * b.s, b.y - flap);
  ctx.quadraticCurveTo(b.x - 5 * b.s, b.y - 4 * b.s, b.x, b.y);
  ctx.quadraticCurveTo(b.x + 5 * b.s, b.y - 4 * b.s, b.x + 11 * b.s, b.y - flap);
  ctx.stroke();
}

export function updateScenery(dt, W) {
  for (const c of sky.clouds) {
    c.x += c.speed * dt;
    if (c.x - c.w > W + 40) c.x = -c.w - 60;
  }
  for (const b of sky.birds) {
    b.x += b.v * dt;
    if (b.x > W + 30) { b.x = -30; b.y = 50 + Math.random() * 100; }
  }
}

export function drawSky(ctx, W, t, f) {
  const { top, bot } = skyColors(f);
  const g = ctx.createLinearGradient(0, 0, 0, FG.WL);
  g.addColorStop(0, FG.css(top));
  g.addColorStop(1, FG.css(bot));
  ctx.fillStyle = g;
  ctx.fillRect(0, -400, W, FG.WL + 420);

  const night = 1 - daylight(f);
  if (night > 0.35) {
    for (const s of sky.stars) {
      ctx.fillStyle = 'rgba(255,250,230,' + ((night - 0.35) * 1.4 * (0.5 + 0.5 * Math.sin(t * 2 + s.p))).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
  }

  // sun with halo
  const sun = sunPosition(W, f);
  const sunCol = FG.mixArr('#ffb36b', '#fff6d6', FG.clamp(Math.sin(Math.PI * f) * 1.6, 0, 1));
  const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 190);
  halo.addColorStop(0, FG.css(sunCol, 0.55));
  halo.addColorStop(0.25, FG.css(sunCol, 0.18));
  halo.addColorStop(1, FG.css(sunCol, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 190, sun.y - 190, 380, 380);
  ctx.fillStyle = FG.css(sunCol);
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 22, 0, Math.PI * 2); ctx.fill();

  // distant hills, hazed toward the horizon colour
  for (let layer = 0; layer < 2; layer++) {
    const col = FG.mixArr(FG.css(bot) === '' ? '#000' : bot, layer === 0 ? '#3d4e73' : '#2c3c5a', layer === 0 ? 0.45 : 0.62);
    ctx.fillStyle = FG.css(col);
    ctx.beginPath();
    ctx.moveTo(0, FG.WL + 4);
    for (const p of sky.hills[layer]) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(W + 60, FG.WL + 4);
    ctx.closePath();
    ctx.fill();
  }

  const cl = FG.mixArr('#ffffff', bot, 0.35 + night * 0.3);
  const cs = FG.mixArr(top, bot, 0.5);
  for (const c of sky.clouds) drawCloud(ctx, c, FG.css(cl, 0.92), FG.css(cs, 0.55));
  for (const b of sky.birds) drawGull(ctx, b, t);
}

/** The little isle on the left with its striped lighthouse; the beam sweeps at dawn and dusk. */
export function drawLighthouseIsle(ctx, t, f) {
  const night = 1 - daylight(f);
  const base = FG.WL + 6;
  // rocky isle
  const rock = ctx.createLinearGradient(0, base - 80, 0, base);
  rock.addColorStop(0, '#5d6a52');
  rock.addColorStop(0.35, '#4a4a3c');
  rock.addColorStop(1, '#2a2b26');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(-10, base);
  ctx.lineTo(-10, base - 70);
  ctx.quadraticCurveTo(40, base - 92, 92, base - 74);
  ctx.quadraticCurveTo(132, base - 60, 150, base - 24);
  ctx.quadraticCurveTo(168, base - 6, 186, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6f8a4e';
  ctx.beginPath();
  ctx.moveTo(-10, base - 70);
  ctx.quadraticCurveTo(40, base - 94, 92, base - 76);
  ctx.quadraticCurveTo(70, base - 70, 40, base - 74);
  ctx.quadraticCurveTo(10, base - 70, -10, base - 64);
  ctx.fill();

  // tower
  const lx = 52, ly = base - 84, th = 118;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(lx - 15, ly); ctx.lineTo(lx - 10, ly - th); ctx.lineTo(lx + 10, ly - th); ctx.lineTo(lx + 15, ly); ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f2ede1' : '#c2403a';
    ctx.fillRect(lx - 16, ly - th + i * (th / 6), 32, th / 6 + 1);
  }
  const shade = ctx.createLinearGradient(lx - 15, 0, lx + 15, 0);
  shade.addColorStop(0, 'rgba(255,255,255,0.15)'); shade.addColorStop(0.6, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = shade; ctx.fillRect(lx - 16, ly - th, 32, th);
  ctx.restore();
  // gallery and lamp room
  ctx.fillStyle = '#2b2f36';
  ctx.fillRect(lx - 16, ly - th - 4, 32, 5);
  ctx.fillStyle = FG.mix('#fff2c2', '#ffd36b', night, 0.95);
  ctx.fillRect(lx - 8, ly - th - 20, 16, 16);
  ctx.strokeStyle = '#2b2f36'; ctx.lineWidth = 1.5;
  ctx.strokeRect(lx - 8, ly - th - 20, 16, 16);
  ctx.fillStyle = '#c2403a';
  ctx.beginPath(); ctx.moveTo(lx - 11, ly - th - 20); ctx.lineTo(lx, ly - th - 33); ctx.lineTo(lx + 11, ly - th - 20); ctx.fill();
  // keeper's cottage
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(lx + 20, ly - 20, 30, 20);
  ctx.fillStyle = '#7d3b2e';
  ctx.beginPath(); ctx.moveTo(lx + 17, ly - 20); ctx.lineTo(lx + 35, ly - 34); ctx.lineTo(lx + 53, ly - 20); ctx.fill();
  ctx.fillStyle = night > 0.4 ? '#ffd36b' : '#5d7a99';
  ctx.fillRect(lx + 30, ly - 14, 7, 7);

  // beam
  if (night > 0.3) {
    const a = (night - 0.3) * 1.2;
    const ang = Math.sin(t * 0.6) * 0.5 + 0.05;
    const cx = lx, cy = ly - th - 12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(cx, cy, cx + 700, cy);
    beam.addColorStop(0, 'rgba(255,236,170,' + (0.5 * a).toFixed(3) + ')');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(700, -70); ctx.lineTo(700, 70); ctx.lineTo(0, 3); ctx.fill();
    ctx.restore();
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 46);
    glow.addColorStop(0, 'rgba(255,230,150,' + (0.9 * a).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 46, cy - 46, 92, 92);
  }
}
