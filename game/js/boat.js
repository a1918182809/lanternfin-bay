/* Lanternfin Bay — the skiff "Wren", its angler, the bending rod, the line and the lure */
import { FG } from './util.js';
import { daylight } from './scenery.js';

export const boat = { x: 470, vx: 0, y: FG.WL, rot: 0, facing: 1 };

const ROD_BASE = [26, -46];
const ROD_LEN = 104;
const ROD_REST_ANGLE = -0.92;

export function updateBoat(dt, t, move, W) {
  boat.vx = FG.lerp(boat.vx, move * 120, Math.min(1, dt * 3));
  boat.x = FG.clamp(boat.x + boat.vx * dt, 200, W - 110);
  boat.y = FG.surfaceY(boat.x, t) - 1;
  const slope = (FG.surfaceY(boat.x + 30, t) - FG.surfaceY(boat.x - 30, t)) / 60;
  boat.rot = FG.lerp(boat.rot, Math.atan(slope) * 0.85, Math.min(1, dt * 4));
}

/** Boat-local point -> world point (local x is mirrored when the angler faces left). */
export function boatToWorld(lx, ly) {
  const c = Math.cos(boat.rot), s = Math.sin(boat.rot);
  const x = lx * boat.facing;
  return { x: boat.x + x * c - ly * s, y: boat.y + x * s + ly * c };
}

/**
 * Rod geometry in world space. `pullBack` 0..1 winds the rod back while charging a cast;
 * `bend` 0..1 and `toward` (a world point) bend the tip toward a fighting fish.
 */
export function rodGeometry(pullBack, bend, toward) {
  const a = ROD_REST_ANGLE - pullBack * 0.85;
  const base = boatToWorld(ROD_BASE[0], ROD_BASE[1]);
  const tipL = [ROD_BASE[0] + Math.cos(a) * ROD_LEN, ROD_BASE[1] + Math.sin(a) * ROD_LEN];
  const midL = [ROD_BASE[0] + Math.cos(a) * ROD_LEN * 0.55, ROD_BASE[1] + Math.sin(a) * ROD_LEN * 0.55];
  const straightTip = boatToWorld(tipL[0], tipL[1]);
  const ctrl = boatToWorld(midL[0], midL[1]);
  let tip = straightTip;
  if (bend > 0 && toward) {
    const dx = toward.x - straightTip.x, dy = toward.y - straightTip.y, d = Math.hypot(dx, dy) || 1;
    const k = bend * 34;
    tip = { x: straightTip.x + (dx / d) * k, y: straightTip.y + (dy / d) * k * 1.2 };
  }
  return { base, ctrl, tip };
}

function drawHull(ctx, night) {
  // hull body
  const hull = ctx.createLinearGradient(0, -18, 0, 26);
  hull.addColorStop(0, '#8a5530'); hull.addColorStop(0.5, '#6b3f22'); hull.addColorStop(1, '#3d2213');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-82, -16);
  ctx.lineTo(70, -16);
  ctx.quadraticCurveTo(88, -22, 96, -32);
  ctx.quadraticCurveTo(92, 2, 58, 20);
  ctx.quadraticCurveTo(0, 30, -62, 22);
  ctx.quadraticCurveTo(-80, 14, -84, -6);
  ctx.closePath();
  ctx.fill();
  // planks
  ctx.strokeStyle = 'rgba(30,15,6,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-82, -4 + i * 9);
    ctx.quadraticCurveTo(0, 6 + i * 9, 90 - i * 10, -18 + i * 12);
    ctx.stroke();
  }
  // painted stripe and name
  ctx.strokeStyle = '#2e8f8c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-83, -11); ctx.lineTo(70, -11); ctx.quadraticCurveTo(86, -16, 95, -27); ctx.stroke();
  ctx.fillStyle = '#f1e6c8';
  ctx.font = 'bold 9px Georgia, serif';
  ctx.fillText('WREN', 38, 4);
  // gunwale
  ctx.fillStyle = '#b07a46';
  ctx.fillRect(-84, -19, 156, 4);
  // little highlight on the bow
  ctx.fillStyle = 'rgba(255,230,190,0.25)';
  ctx.beginPath(); ctx.moveTo(72, -16); ctx.quadraticCurveTo(88, -22, 96, -32); ctx.quadraticCurveTo(84, -16, 72, -12); ctx.fill();
  // stern lantern pole
  ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-74, -18); ctx.lineTo(-74, -86); ctx.quadraticCurveTo(-74, -92, -66, -92); ctx.stroke();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-66, -92); ctx.lineTo(-66, -84); ctx.stroke();
  const glow = 0.35 + night * 0.65;
  ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-71, -84, 10, 2);
  ctx.fillStyle = FG.mix('#f8e6a8', '#ffc85a', night, 1); ctx.fillRect(-70, -82, 8, 11);
  ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-71, -71, 10, 2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(-66, -76, 0, -66, -76, 46 + night * 40);
  g.addColorStop(0, 'rgba(255,200,100,' + (0.55 * glow).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = g; ctx.fillRect(-160, -170, 190, 190);
  ctx.restore();
}

function drawCrate(ctx, count, t) {
  // fish poking out of the catch crate
  const shown = Math.min(count, 5);
  for (let i = 0; i < shown; i++) {
    const x = -52 + i * 6, y = -26 - (i % 2) * 3;
    ctx.fillStyle = ['#e09a2e', '#7f9cab', '#a9552b', '#2f8a58', '#c9344f'][i];
    ctx.beginPath(); ctx.ellipse(x, y, 3, 8, 0.25 * (i - 2) + Math.sin(t * 3 + i) * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 4, y - 10); ctx.lineTo(x, y - 6); ctx.lineTo(x + 4, y - 10); ctx.fill();
  }
  ctx.fillStyle = '#c49a5e';
  ctx.fillRect(-60, -30, 32, 14);
  ctx.strokeStyle = '#7d5a2e'; ctx.lineWidth = 1;
  ctx.strokeRect(-60, -30, 32, 14);
  ctx.beginPath(); ctx.moveTo(-60, -23); ctx.lineTo(-28, -23); ctx.stroke();
}

function drawAngler(ctx, t, pose) {
  const breathe = Math.sin(t * 2) * 0.6;
  // legs / seat
  ctx.fillStyle = '#3d4a5c';
  ctx.fillRect(-4, -28, 22, 10);
  // body: yellow oilskin
  ctx.fillStyle = '#e3a82b';
  ctx.beginPath();
  ctx.moveTo(-6, -20); ctx.lineTo(-4, -52 + breathe); ctx.quadraticCurveTo(6, -60 + breathe, 16, -52 + breathe); ctx.lineTo(18, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(-5, -30, 22, 3);
  // head
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(8, -64 + breathe, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4b2a'; // beard
  ctx.beginPath(); ctx.arc(10, -60 + breathe, 6, 0.1, Math.PI - 0.4); ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath(); ctx.arc(12, -66 + breathe, 1.2, 0, Math.PI * 2); ctx.fill();
  // sou'wester hat
  ctx.fillStyle = '#d19a20';
  ctx.beginPath(); ctx.ellipse(8, -70 + breathe, 13, 3.4, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -70 + breathe); ctx.quadraticCurveTo(7, -84 + breathe, 15, -70 + breathe); ctx.fill();
  // arms toward the rod grip
  const hand = [ROD_BASE[0] - 2 + pose.reach, ROD_BASE[1] + 2];
  ctx.strokeStyle = '#d99c22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -48 + breathe); ctx.quadraticCurveTo(18, -38, hand[0], hand[1]); ctx.stroke();
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(hand[0], hand[1], 3.2, 0, Math.PI * 2); ctx.fill();
}

/** Draw boat, angler and rod. `rod` comes from rodGeometry; `reelSpin` animates the reel. */
export function drawBoat(ctx, t, f, rod, info) {
  const night = 1 - daylight(f);
  // soft shadow/reflection on the water
  ctx.fillStyle = 'rgba(10,30,50,0.25)';
  ctx.beginPath(); ctx.ellipse(boat.x, boat.y + 18, 96, 8, 0, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(boat.x, boat.y);
  ctx.rotate(boat.rot);
  ctx.scale(boat.facing, 1);
  drawCrate(ctx, info.crate, t);
  drawAngler(ctx, t, { reach: info.reeling ? Math.sin(t * 20) * 1.5 : 0 });
  drawHull(ctx, night);
  ctx.restore();

  // rod (world space so it can bend toward the fish)
  ctx.strokeStyle = '#2a1a10';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(rod.base.x, rod.base.y); ctx.lineTo(FG.lerp(rod.base.x, rod.ctrl.x, 0.35), FG.lerp(rod.base.y, rod.ctrl.y, 0.35)); ctx.stroke();
  const rg = ctx.createLinearGradient(rod.base.x, rod.base.y, rod.tip.x, rod.tip.y);
  rg.addColorStop(0, '#5a3a1e'); rg.addColorStop(1, '#c8a46a');
  ctx.strokeStyle = rg;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(rod.base.x, rod.base.y); ctx.quadraticCurveTo(rod.ctrl.x, rod.ctrl.y, rod.tip.x, rod.tip.y); ctx.stroke();
  // reel
  const reel = { x: FG.lerp(rod.base.x, rod.ctrl.x, 0.18), y: FG.lerp(rod.base.y, rod.ctrl.y, 0.18) + 5 };
  ctx.fillStyle = '#9aa4ad';
  ctx.beginPath(); ctx.arc(reel.x, reel.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 1.2;
  const sp = info.reelAngle;
  ctx.beginPath(); ctx.moveTo(reel.x, reel.y); ctx.lineTo(reel.x + Math.cos(sp) * 6, reel.y + Math.sin(sp) * 6); ctx.stroke();
  // guides
  ctx.fillStyle = '#ddd';
  for (const k of [0.45, 0.7, 0.9]) {
    const x = (1 - k) * (1 - k) * rod.base.x + 2 * (1 - k) * k * rod.ctrl.x + k * k * rod.tip.x;
    const y = (1 - k) * (1 - k) * rod.base.y + 2 * (1 - k) * k * rod.ctrl.y + k * k * rod.tip.y;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}

/** The fishing line: sags when slack, snaps straight under tension. */
export function drawLine(ctx, tip, end, tension, t, danger) {
  const dx = end.x - tip.x, dy = end.y - tip.y;
  const d = Math.hypot(dx, dy);
  const sag = (1 - FG.clamp(tension, 0, 1)) * Math.min(80, d * 0.22);
  const mx = (tip.x + end.x) / 2 + Math.sin(t * 1.3) * 3, my = (tip.y + end.y) / 2 + sag;
  const vib = danger ? Math.sin(t * 60) * 1.6 : 0;
  ctx.strokeStyle = danger ? 'rgba(255,170,150,0.95)' : 'rgba(240,240,230,0.85)';
  ctx.lineWidth = danger ? 1.6 : 1.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mx + vib, my + vib, end.x, end.y);
  ctx.stroke();
}

export function drawLure(ctx, lure, t, glowLevel) {
  ctx.save();
  ctx.translate(lure.x, lure.y);
  ctx.rotate(Math.sin(t * 4) * 0.4);
  if (glowLevel > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 + glowLevel * 10);
    g.addColorStop(0, 'rgba(160,255,230,' + (0.25 + glowLevel * 0.15).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(160,255,230,0)');
    ctx.fillStyle = g; ctx.fillRect(-40, -40, 80, 80);
    ctx.globalCompositeOperation = 'source-over';
  }
  // spoon body
  const g2 = ctx.createLinearGradient(-5, 0, 5, 0);
  g2.addColorStop(0, '#d7dde3'); g2.addColorStop(0.5, '#ffffff'); g2.addColorStop(1, '#8e98a2');
  ctx.fillStyle = g2;
  ctx.beginPath(); ctx.ellipse(0, 3, 3.6, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e04a3a';
  ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, Math.PI * 2); ctx.fill();
  // hook
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, 13); ctx.arc(-2.5, 13, 2.5, 0, Math.PI, false); ctx.stroke();
  ctx.restore();
}
