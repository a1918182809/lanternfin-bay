/* Lanternfin Bay — the layered sea floor: reef, coral, kelp forest, abyssal vents, drifting particles */
import { FG } from './util.js';

const bed = { rocks: [], corals: [], kelp: [], grass: [], vents: [], spires: [], snow: [], bubbles: [], glows: [] };

export function initSeabed(W) {
  const rng = FG.seeded(4242);
  bed.rocks = []; bed.corals = []; bed.kelp = []; bed.grass = []; bed.vents = []; bed.spires = []; bed.snow = [];
  for (let x = 10; x < W; x += 34 + rng() * 50) {
    const y = FG.floorY(x);
    const m = FG.depthM(y);
    if (rng() < 0.55) bed.rocks.push({ x, y, r: 10 + rng() * (m > 60 ? 34 : 20), s: rng(), tone: m });
    if (m < 34 && rng() < 0.85) bed.corals.push({ x: x + rng() * 20, y: FG.floorY(x + 10), kind: Math.floor(rng() * 4), s: 0.7 + rng() * 0.7, hue: rng() });
    if (m < 40) for (let k = 0; k < 3; k++) bed.grass.push({ x: x + rng() * 40, h: 10 + rng() * 22, p: rng() * 6 });
  }
  for (let x = 0; x < W; x += 14 + rng() * 26) {
    const y = FG.floorY(x), m = FG.depthM(y);
    if (m > 30 && m < 84) bed.kelp.push({ x, y, h: 180 + rng() * 260, p: rng() * 6, front: rng() < 0.18, w: 0.8 + rng() * 0.5 });
  }
  bed.glows = [];
  for (let x = 0; x < W; x += 18 + rng() * 40) {
    const y = FG.floorY(x), m = FG.depthM(y);
    if (m > 85) bed.glows.push({ x, y: y + 2, h: 8 + rng() * 18, p: rng() * 6, c: ['#55f0ff', '#b98cff', '#7dffd0', '#ff9ad6'][Math.floor(rng() * 4)] });
  }
  for (let x = W * 0.72; x < W; x += 90 + rng() * 120) bed.vents.push({ x, y: FG.floorY(x), h: 26 + rng() * 34, p: rng() * 6 });
  for (let i = 0; i < 14; i++) {
    const x = rng() * W;
    bed.spires.push({ x, w: 40 + rng() * 120, h: 120 + rng() * 380, y: FG.floorY(x) + 40 + rng() * 60, p: rng() });
  }
  for (let i = 0; i < 170; i++) bed.snow.push({ x: rng() * W, y: FG.WL + 40 + rng() * (FG.WORLD_H - FG.WL), s: 0.6 + rng() * 1.6, v: 4 + rng() * 9, p: rng() * 6 });
}

export function spawnBubbles(x, y, n, size) {
  for (let i = 0; i < n; i++) {
    bed.bubbles.push({ x: x + FG.rand(-4, 4), y: y + FG.rand(-4, 4), r: FG.rand(1, 3) * (size || 1), v: FG.rand(30, 70), p: Math.random() * 6, life: 0 });
  }
}

export function updateSeabed(dt, t, W) {
  for (const s of bed.snow) {
    s.y += s.v * dt;
    s.x += Math.sin(t * 0.4 + s.p) * 4 * dt;
    if (s.y > FG.floorY(s.x)) { s.y = FG.WL + 30 + Math.random() * 300; s.x = Math.random() * W; }
  }
  for (const v of bed.vents) if (Math.random() < dt * 3) spawnBubbles(v.x, v.y - v.h, 1, 1.1);
  for (const k of bed.kelp) if (Math.random() < dt * 0.15) spawnBubbles(k.x, k.y - k.h * 0.6, 1, 0.8);
  for (let i = bed.bubbles.length - 1; i >= 0; i--) {
    const b = bed.bubbles[i];
    b.life += dt;
    b.y -= b.v * dt;
    b.x += Math.sin(b.life * 6 + b.p) * 12 * dt;
    if (b.y < FG.surfaceY(b.x, t) + 2) bed.bubbles.splice(i, 1);
  }
}

/** Far-away reef silhouettes that scroll slower than the camera for depth. */
export function drawReefBackdrop(ctx, W, camY) {
  ctx.save();
  ctx.translate(0, camY * 0.35);
  for (const s of bed.spires) {
    const y = s.y - camY * 0.35;
    ctx.fillStyle = 'rgba(6,24,52,' + (0.25 + s.p * 0.2).toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(s.x - s.w, y);
    ctx.quadraticCurveTo(s.x - s.w * 0.3, y - s.h * 0.5, s.x - s.w * 0.1, y - s.h);
    ctx.quadraticCurveTo(s.x + s.w * 0.15, y - s.h * 0.7, s.x + s.w * 0.25, y - s.h * 0.82);
    ctx.quadraticCurveTo(s.x + s.w * 0.5, y - s.h * 0.4, s.x + s.w, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, r) {
  const dark = FG.clamp(r.tone / 140, 0, 1);
  const c1 = FG.mixArr('#7c7766', '#20233a', dark), c2 = FG.mixArr('#4d4a40', '#0d0f1e', dark);
  const g = ctx.createLinearGradient(r.x, r.y - r.r, r.x, r.y + 4);
  g.addColorStop(0, FG.css(c1)); g.addColorStop(1, FG.css(c2));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(r.x - r.r * 1.3, r.y + 6);
  ctx.quadraticCurveTo(r.x - r.r * 1.1, r.y - r.r * (0.7 + r.s * 0.4), r.x - r.r * 0.1, r.y - r.r);
  ctx.quadraticCurveTo(r.x + r.r * 0.9, r.y - r.r * 0.9, r.x + r.r * 1.3, r.y + 6);
  ctx.closePath();
  ctx.fill();
  if (r.tone < 50) {
    ctx.fillStyle = 'rgba(110,150,80,0.45)';
    ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.2, r.y - r.r * 0.85, r.r * 0.6, r.r * 0.18, -0.2, 0, Math.PI * 2); ctx.fill();
  }
}

const CORAL = ['#ff7d6b', '#ffb35c', '#e86fb0', '#8f7dff', '#ffd76b'];

function drawCoral(ctx, c, t) {
  const col = CORAL[Math.floor(c.hue * CORAL.length)];
  ctx.save();
  ctx.translate(c.x, c.y + 2);
  ctx.scale(c.s, c.s);
  if (c.kind === 0) { // branching
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    const branch = (x, y, a, len, w, d) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      if (d > 0) { branch(x2, y2, a - 0.45, len * 0.72, w * 0.7, d - 1); branch(x2, y2, a + 0.4, len * 0.7, w * 0.7, d - 1); }
    };
    branch(0, 0, -Math.PI / 2 + Math.sin(t * 0.7 + c.hue * 6) * 0.04, 16, 5, 3);
  } else if (c.kind === 1) { // fan
    ctx.fillStyle = FG.rgba(col, 0.75);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-30, -26, -18, -44); ctx.quadraticCurveTo(0, -56, 18, -44); ctx.quadraticCurveTo(30, -26, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,20,40,0.35)'; ctx.lineWidth = 0.8;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(i * 5, -46 + Math.abs(i) * 2); ctx.stroke(); }
  } else if (c.kind === 2) { // brain dome
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,10,0.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 17 - i * 4, 11 - i * 3, 0, Math.PI, 0); ctx.stroke(); }
  } else { // tube cluster
    for (let i = 0; i < 5; i++) {
      const h = 14 + ((i * 7) % 11) + Math.sin(t + i) * 1.2, x = (i - 2) * 6;
      ctx.fillStyle = col; ctx.fillRect(x - 2.5, -h, 5, h);
      ctx.fillStyle = 'rgba(40,10,20,0.6)'; ctx.beginPath(); ctx.ellipse(x, -h, 2.5, 1.2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawKelp(ctx, k, t) {
  const segs = 12;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    pts.push([k.x + Math.sin(t * 0.8 + k.p + u * 2.4) * 26 * u * u * k.w, k.y - u * k.h]);
  }
  ctx.strokeStyle = k.front ? '#1f4a2c' : '#2b6a3c';
  ctx.lineWidth = 4 * k.w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= segs; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  for (let i = 2; i <= segs; i++) {
    const p = pts[i], side = i % 2 ? 1 : -1;
    const sway = Math.sin(t * 1.1 + k.p + i) * 0.25;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(side * 0.9 + sway - 0.2);
    const g = ctx.createLinearGradient(0, 0, 26, 0);
    g.addColorStop(0, k.front ? '#2a5a2e' : '#3b8a48');
    g.addColorStop(1, k.front ? '#3f7a3a' : '#86c060');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(13 * k.w, 0, 15 * k.w, 4.5 * k.w, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (i % 3 === 0) { ctx.fillStyle = '#c2b45a'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5 * k.w, 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawVent(ctx, v, t) {
  ctx.fillStyle = '#15121f';
  ctx.beginPath();
  ctx.moveTo(v.x - 18, v.y + 6); ctx.lineTo(v.x - 6, v.y - v.h); ctx.lineTo(v.x + 6, v.y - v.h); ctx.lineTo(v.x + 18, v.y + 6);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(v.x, v.y - v.h, 0, v.x, v.y - v.h, 40);
  g.addColorStop(0, 'rgba(255,140,60,' + (0.4 + Math.sin(t * 3 + v.p) * 0.12).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g; ctx.fillRect(v.x - 40, v.y - v.h - 40, 80, 80);
  // tube worms
  for (let i = 0; i < 6; i++) {
    const x = v.x - 26 + i * 10 + (i > 2 ? 12 : 0), h = 10 + (i * 5) % 9;
    ctx.strokeStyle = 'rgba(240,230,220,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, v.y + 4); ctx.lineTo(x + Math.sin(t + i) * 1.5, v.y - h); ctx.stroke();
    ctx.fillStyle = 'rgba(255,70,90,0.85)'; ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 1.5, v.y - h, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawSeabed(ctx, W, t) {
  // floor body
  const g = ctx.createLinearGradient(0, FG.WL + 150, 0, FG.WORLD_H);
  g.addColorStop(0, '#d9c393');
  g.addColorStop(0.14, '#8f8062');
  g.addColorStop(0.28, '#3b3b4e');
  g.addColorStop(0.45, '#1b1b2c');
  g.addColorStop(1, '#06060e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-4, FG.WORLD_H + 10);
  for (let x = -4; x <= W + 8; x += 8) ctx.lineTo(x, FG.floorY(x));
  ctx.lineTo(W + 8, FG.WORLD_H + 10);
  ctx.closePath();
  ctx.fill();
  // rim light along the floor's edge
  ctx.strokeStyle = 'rgba(150,175,220,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -4; x <= W + 8; x += 8) { const y = FG.floorY(x) + 1; x === -4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  // sand ripples
  ctx.strokeStyle = 'rgba(255,240,200,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W * 0.45; x += 22) {
    const y = FG.floorY(x) + 8 + Math.sin(x * 0.2) * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 3, x + 16, y); ctx.stroke();
  }
  for (const k of bed.kelp) if (!k.front) drawKelp(ctx, k, t);
  for (const r of bed.rocks) drawRock(ctx, r);
  for (const c of bed.corals) drawCoral(ctx, c, t);
  ctx.strokeStyle = '#5c9a4a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const s of bed.grass) {
    const y = FG.floorY(s.x) + 3;
    ctx.beginPath(); ctx.moveTo(s.x, y); ctx.quadraticCurveTo(s.x + Math.sin(t * 1.4 + s.p) * 6, y - s.h * 0.6, s.x + Math.sin(t * 1.4 + s.p) * 9, y - s.h); ctx.stroke();
  }
  for (const v of bed.vents) drawVent(ctx, v, t);
  drawGlowingAnemones(ctx, t);
}

/** Bioluminescent polyps that dot the abyssal floor. */
function drawGlowingAnemones(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const a of bed.glows) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 1.7 + a.p);
    const g = ctx.createRadialGradient(a.x, a.y - a.h, 0, a.x, a.y - a.h, 26);
    g.addColorStop(0, FG.rgba(a.c, 0.45 * pulse));
    g.addColorStop(1, FG.rgba(a.c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(a.x - 26, a.y - a.h - 26, 52, 52);
    ctx.strokeStyle = FG.rgba(a.c, 0.7 * pulse);
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(a.x + i * 2, a.y);
      ctx.quadraticCurveTo(a.x + i * 4 + Math.sin(t * 2 + a.p + i) * 3, a.y - a.h * 0.6, a.x + i * 5 + Math.sin(t * 2 + a.p + i) * 4, a.y - a.h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Kelp fronds in front of the fish, for a sense of depth. */
export function drawForegroundKelp(ctx, t) {
  for (const k of bed.kelp) if (k.front) drawKelp(ctx, k, t);
}

export function drawParticles(ctx, t, camY) {
  const top = camY - 20, bottom = camY + FG.VIEW_H + 20;
  for (const s of bed.snow) {
    if (s.y < top || s.y > bottom) continue;
    const deep = FG.clamp(FG.depthM(s.y) / 120, 0.15, 1);
    ctx.fillStyle = 'rgba(220,235,255,' + (0.35 * deep * (0.6 + 0.4 * Math.sin(t * 2 + s.p))).toFixed(3) + ')';
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 0.9;
  for (const b of bed.bubbles) {
    if (b.y < top || b.y > bottom) continue;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(b.x - b.r * 0.4, b.y - b.r * 0.5, 1, 1);
  }
}
