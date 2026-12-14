/* Lanternfin Bay — splashes, ripples and floating text */
import { FG } from './util.js';

const fx = { drops: [], ripples: [], texts: [] };

export function splash(x, y, power) {
  const n = Math.round(10 + power * 22);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + FG.rand(-0.9, 0.9);
    const v = FG.rand(60, 170) * (0.5 + power);
    fx.drops.push({ x: x + FG.rand(-6, 6), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: FG.rand(1, 2.6), life: 0, max: FG.rand(0.5, 1) });
  }
  ripple(x, power);
  ripple(x, power * 0.6, 0.18);
}

export function ripple(x, power, delay) {
  fx.ripples.push({ x, r: 2, max: 30 + power * 50, life: -(delay || 0) });
}

export function floatText(x, y, text, color, size) {
  fx.texts.push({ x, y, text, color: color || '#fff', size: size || 18, life: 0 });
}

export function updateEffects(dt) {
  for (let i = fx.drops.length - 1; i >= 0; i--) {
    const d = fx.drops[i];
    d.life += dt; d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.life > d.max) fx.drops.splice(i, 1);
  }
  for (let i = fx.ripples.length - 1; i >= 0; i--) {
    const r = fx.ripples[i];
    r.life += dt;
    if (r.life > 0) r.r += (r.max - r.r) * Math.min(1, dt * 2.5);
    if (r.life > 1.4) fx.ripples.splice(i, 1);
  }
  for (let i = fx.texts.length - 1; i >= 0; i--) {
    const t = fx.texts[i];
    t.life += dt; t.y -= 26 * dt;
    if (t.life > 1.8) fx.texts.splice(i, 1);
  }
}

export function drawEffects(ctx, t) {
  for (const r of fx.ripples) {
    if (r.life <= 0) continue;
    const a = Math.max(0, 0.7 - r.life * 0.5);
    ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(r.x, FG.surfaceY(r.x, t) + 1, r.r, r.r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,250,255,0.9)';
  for (const d of fx.drops) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.textAlign = 'center';
  for (const tx of fx.texts) {
    const a = FG.clamp(1.8 - tx.life, 0, 1);
    ctx.font = 'bold ' + tx.size + 'px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,15,30,' + (a * 0.8).toFixed(3) + ')';
    ctx.strokeText(tx.text, tx.x, tx.y);
    ctx.fillStyle = tx.color; ctx.globalAlpha = a;
    ctx.fillText(tx.text, tx.x, tx.y);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}
