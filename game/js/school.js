/* Lanternfin Bay — the living fish population: wandering, noticing the lure, nibbling and biting */
import { FG } from './util.js';
import { daylight } from './scenery.js';

export const school = { fish: [], target: 30 };

function pickSpecies() {
  const total = FG.SPECIES.reduce((s, sp) => s + sp.weight, 0);
  let r = Math.random() * total;
  for (const sp of FG.SPECIES) { r -= sp.weight; if (r <= 0) return sp; }
  return FG.SPECIES[0];
}

/** Random home point inside the species' depth band, above the sea floor. */
function homePoint(sp, W) {
  for (let i = 0; i < 40; i++) {
    const x = FG.rand(30, W - 30);
    const top = FG.yAtDepth(sp.depth[0]), bottom = Math.min(FG.yAtDepth(sp.depth[1]), FG.floorY(x) - 18);
    if (bottom > top + 8) return { x, y: FG.rand(top, bottom) };
  }
  return null;
}

export function spawnFish(sp, W, at) {
  sp = sp || pickSpecies();
  const p = at || homePoint(sp, W);
  if (!p) return null;
  const size = Math.pow(Math.random(), 1.6);
  const f = {
    sp, x: p.x, y: p.y, vx: FG.rand(-20, 20), vy: 0, dir: Math.random() < 0.5 ? -1 : 1, angle: 0,
    size, L: FG.lerp(sp.len[0], sp.len[1], size), phase: Math.random() * 6,
    state: 'swim', tx: p.x, ty: p.y, timer: 0, calm: 0, out: 0,
  };
  school.fish.push(f);
  return f;
}

export function populateSchool(W) {
  school.fish = [];
  for (let i = 0; i < school.target; i++) spawnFish(null, W);
  // guarantee a little of everything in the deep end so the abyss never feels empty
  for (const id of ['lantern', 'moonfish', 'ember', 'lanternjaw', 'tidewarden']) spawnFish(FG.SPECIES_BY_ID[id], W);
}

export function removeFish(f) {
  const i = school.fish.indexOf(f);
  if (i >= 0) school.fish.splice(i, 1);
}

export function scareFish(f) {
  f.state = 'flee';
  f.calm = 4;
  f.vx = -Math.sign(f.vx || 1) * f.sp.speed * 1.6;
}

function confine(f, W, t) {
  const top = FG.surfaceY(f.x, t) + 12 + f.L * 0.15;
  const bottom = FG.floorY(f.x) - 8 - f.L * 0.12;
  if (f.y < top) { f.y = top; f.vy = Math.abs(f.vy) * 0.5; }
  if (f.y > bottom) { f.y = bottom; f.vy = -Math.abs(f.vy) * 0.5; }
  if (f.x < 15) { f.x = 15; f.vx = Math.abs(f.vx); }
  if (f.x > W - 15) { f.x = W - 15; f.vx = -Math.abs(f.vx); }
}

/** Where the fish's mouth is. */
export function mouthOf(f) {
  return { x: f.x + f.dir * f.L * 0.48, y: f.y + Math.sin(f.angle) * f.L * 0.1 };
}

/**
 * Move every fish. `lure` = { x, y, active, still } and `attract` = { radius, rareBonus }.
 * Returns an event: { type: 'nibble'|'bite', fish } or null.
 */
export function updateSchool(dt, t, W, lure, attract, hooked) {
  let event = null;
  let suitor = school.fish.find((f) => f.state === 'approach' || f.state === 'nibble');

  for (const f of school.fish) {
    if (f === hooked) continue;
    const sp = f.sp;
    f.calm = Math.max(0, f.calm - dt);

    if (f.state === 'swim' || f.state === 'flee') {
      f.timer -= dt;
      if (f.state === 'flee' && f.calm <= 0) f.state = 'swim';
      if (f.timer <= 0 || FG.dist(f.x, f.y, f.tx, f.ty) < 12) {
        const p = homePoint(sp, W);
        if (p) { f.tx = FG.clamp(f.x + FG.rand(-260, 260), 20, W - 20); f.ty = p.y; }
        f.timer = FG.rand(3, 8);
      }
      const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1;
      const sp2 = sp.speed * (f.state === 'flee' ? 1.6 : 0.45 + 0.25 * Math.sin(t * 0.7 + f.phase));
      f.vx = FG.lerp(f.vx, (dx / d) * sp2, Math.min(1, dt * 1.2));
      f.vy = FG.lerp(f.vy, (dy / d) * sp2 * 0.5, Math.min(1, dt * 1.2));

      // notice the lure
      if (!suitor && !hooked && lure.active && lure.still && f.calm <= 0 && f.state === 'swim') {
        const m = FG.depthM(lure.y);
        const inBand = m > sp.depth[0] - 12 && m < sp.depth[1] + 12;
        const d2 = FG.dist(f.x, f.y, lure.x, lure.y);
        if (inBand && d2 < attract.radius) {
          const rare = sp.weight < 2.5 ? 0.35 + attract.rareBonus : 1;
          if (Math.random() < dt * 0.55 * rare) { f.state = 'approach'; f.timer = 7; suitor = f; }
        }
      }
    } else if (f.state === 'approach' || f.state === 'nibble') {
      if (!lure.active) { f.state = 'swim'; f.calm = 2; continue; }
      f.dir = lure.x >= f.x ? 1 : -1;
      const tx = lure.x - f.dir * f.L * 0.46, ty = lure.y;
      const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.state === 'approach') {
        const v = sp.speed * 0.75;
        f.vx = FG.lerp(f.vx, (dx / d) * v, Math.min(1, dt * 2.5));
        f.vy = FG.lerp(f.vy, (dy / d) * v, Math.min(1, dt * 2.5));
        f.timer -= dt;
        if (d > attract.radius * 1.6 || f.timer < 0) { f.state = 'swim'; f.calm = 3; }
        else if (d < 6 + f.L * 0.08) { f.state = 'nibble'; f.timer = FG.rand(0.8, 2.0); event = { type: 'nibble', fish: f }; }
      } else {
        f.vx = dx * 4 + Math.sin(t * 13 + f.phase) * 8;
        f.vy = dy * 4;
        f.timer -= dt;
        if (!lure.still && d > 30) { f.state = 'swim'; f.calm = 2; }
        else if (f.timer <= 0) { event = { type: 'bite', fish: f }; f.state = 'biting'; }
      }
    } else if (f.state === 'biting') {
      const tx = lure.x - f.dir * f.L * 0.46;
      f.vx = (tx - f.x) * 6; f.vy = (lure.y - f.y) * 6;
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (Math.abs(f.vx) > 6 && f.state !== 'nibble' && f.state !== 'biting') f.dir = f.vx > 0 ? 1 : -1;
    const tilt = Math.atan2(f.vy, Math.abs(f.vx) + 20);
    f.angle = FG.lerp(f.angle, FG.clamp(tilt, -0.6, 0.6), Math.min(1, dt * 4));
    confine(f, W, t);
  }

  // keep the bay stocked
  if (school.fish.length < school.target + 5 && Math.random() < dt * 0.4) spawnFish(null, W);
  return event;
}

export function drawSchool(ctx, t, f, camY, hooked) {
  const night = 1 - daylight(f);
  const top = camY - 120, bottom = camY + FG.VIEW_H + 120;
  for (const fish of school.fish) {
    if (fish.y < top || fish.y > bottom) continue;
    const m = FG.depthM(fish.y);
    const shade = FG.clamp(m / 175 + night * 0.25, 0, 0.72) * (fish.sp.glow ? 0.75 : 1);
    const fight = fish === hooked;
    FG.drawFish(ctx, fish.sp, fish.x, fish.y, fish.L, fish.dir, t, {
      angle: fish.angle, phase: fish.phase, shade,
      wagSpeed: fight ? 22 : fish.state === 'nibble' ? 16 : 6 + Math.abs(fish.vx) * 0.06,
      glow: 0.6 + FG.clamp(m / 120, 0, 1) * 0.6,
    });
  }
}
