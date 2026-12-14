/* Lanternfin Bay — the rig: charge & cast, sink the lure, strike on the bite, fight on tension, land the fish */
import { FG } from './util.js';
import { boat, rodGeometry } from './boat.js';
import { gearStat, progress } from './progress.js';
import { updateSchool, removeFish, scareFish, school, mouthOf } from './school.js';

export const TENSION_SWEET = [0.3, 0.82];
export const TENSION_DANGER = 0.9;

export const rig = {
  mode: 'idle',           // idle | charging | flying | sinking | bite | fight | landing | caught
  charge: 0, chargeDir: 1,
  lure: { x: 0, y: 0, vx: 0, vy: 0 },
  rod: null,
  hooked: null,
  tension: 0, lineLen: 0, snapT: 0, slackT: 0,
  biteT: 0, biteMax: 1,
  land: null,
  reeling: false, reelAngle: 0,
  still: 0,
};

const events = [];
function emit(type, data) { events.push(Object.assign({ type }, data || {})); }

export function takeRigEvents() {
  return events.splice(0, events.length);
}

export function maxLineDepthY(x) {
  return Math.min(FG.yAtDepth(gearStat('line')), FG.floorY(x) - 8);
}

/** Primary action pressed (mouse button or Space). */
export function pressAction(aimX) {
  if (rig.mode === 'idle') {
    boat.facing = aimX >= boat.x ? 1 : -1;
    rig.mode = 'charging';
    rig.charge = 0; rig.chargeDir = 1;
  } else if (rig.mode === 'bite') {
    strike();
  }
}

/** Primary action released. */
export function releaseAction() {
  if (rig.mode === 'charging') cast();
}

function cast() {
  const p = 0.18 + rig.charge * 0.82;
  const tip = rig.rod.tip;
  rig.lure.x = tip.x; rig.lure.y = tip.y;
  rig.lure.vx = boat.facing * (150 + p * 470);
  rig.lure.vy = -(160 + p * 170);
  rig.mode = 'flying';
  emit('cast', { power: p });
}

function strike() {
  const f = school.fish.find((x) => x.state === 'biting');
  if (!f) { rig.mode = 'sinking'; return; }
  rig.hooked = f;
  f.state = 'hooked';
  f.stamina = 1;
  f.surge = true;
  f.surgeT = FG.rand(0.6, 1.1);
  f.pullAngle = Math.atan2(f.y - rig.rod.tip.y, f.x - rig.rod.tip.x);
  f.surgeAngle = f.pullAngle + FG.rand(-0.5, 0.5);
  rig.tension = 0.45;
  rig.lineLen = FG.dist(rig.rod.tip.x, rig.rod.tip.y, f.x, f.y);
  rig.snapT = 0; rig.slackT = 0;
  rig.mode = 'fight';
  emit('hook', { fish: f });
}

function resetToIdle() {
  rig.mode = 'idle';
  rig.hooked = null;
  rig.tension = 0;
}

export function dismissCatch() {
  if (rig.mode === 'caught') resetToIdle();
}

/** Abandon whatever is on the line (used by shots and day's end). */
export function cutLine() {
  if (rig.hooked) { scareFish(rig.hooked); rig.hooked.state = 'flee'; }
  resetToIdle();
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function updateFight(dt, t, W, input) {
  const f = rig.hooked, sp = f.sp, tip = rig.rod.tip;
  const tol = gearStat('rod');
  const reelSpeed = gearStat('reel') * 1.35;
  const maxLine = (gearStat('line') + 25) * FG.PX_PER_M * 1.5;

  // the fish alternates between hard surges and short rests
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surge = !f.surge;
    f.surgeT = f.surge ? FG.rand(0.5, 1.3) * (0.5 + 0.5 * f.stamina) * (0.8 + sp.strength * 0.4) : FG.rand(0.9, 2.2) * (1.4 - f.stamina * 0.5);
    if (f.surge) {
      f.surgeAngle = Math.atan2(f.y - tip.y, f.x - tip.x) + FG.rand(-0.9, 0.9);
      emit('thrash', { fish: f });
    }
  }
  const pull = sp.strength * (f.surge ? 1.0 : 0.38) * (0.3 + 0.7 * f.stamina);
  rig.reeling = !!input.hold;

  let target = rig.reeling ? 0.2 + (pull * 0.85) / tol : (pull * 0.3) / tol;
  if (!rig.reeling && rig.lineLen >= maxLine) target += 0.35;
  const rate = rig.reeling ? 1.7 : 2.6;
  rig.tension += (target - rig.tension) * Math.min(1, rate * dt);
  rig.tension += (Math.random() - 0.5) * 0.02 + (f.surge && rig.reeling ? 0.16 * dt : 0);
  rig.tension = FG.clamp(rig.tension, 0, 1.08);

  // stamina drains while the line is kept in the sweet spot
  if (rig.tension >= TENSION_SWEET[0] && rig.tension <= 0.96) {
    f.stamina -= (dt * (0.09 + 0.13 * rig.tension)) / (0.45 + sp.strength * 0.65);
  } else if (rig.tension < 0.15) {
    f.stamina = Math.min(1, f.stamina + dt * 0.035);
  }
  f.stamina = FG.clamp(f.stamina, 0, 1);

  // line in / out
  if (rig.reeling) {
    rig.lineLen -= reelSpeed * dt * (f.surge ? 0.18 : 1) * (0.55 + 0.45 * (1 - f.stamina));
    rig.reelAngle += dt * 22;
  } else {
    rig.lineLen += pull * 75 * dt * (f.surge ? 1 : 0.25);
  }
  rig.lineLen = FG.clamp(rig.lineLen, 20, maxLine);

  // swim on the end of the line
  let ang = Math.atan2(f.y - tip.y, f.x - tip.x);
  ang += angleDiff(f.surgeAngle, ang) * dt * (f.surge ? 2.2 : 0.4);
  f.x = tip.x + Math.cos(ang) * rig.lineLen;
  f.y = tip.y + Math.sin(ang) * rig.lineLen;
  const surf = FG.surfaceY(f.x, t) + 8;
  if (f.y < surf) { f.y = surf; if (Math.random() < dt * 3) emit('thrash', { fish: f, surface: true }); }
  f.y = Math.min(f.y, FG.floorY(f.x) - 8);
  f.x = FG.clamp(f.x, 12, W - 12);
  rig.lineLen = Math.min(rig.lineLen, FG.dist(tip.x, tip.y, f.x, f.y) + 2);
  f.dir = Math.cos(ang) >= 0 ? 1 : -1;
  f.angle = FG.clamp(Math.atan2(Math.sin(ang), Math.abs(Math.cos(ang))) * 0.5 + Math.sin(t * 18) * 0.12, -0.7, 0.7);
  const m = mouthOf(f);
  rig.lure.x = m.x; rig.lure.y = m.y;

  // outcomes
  if (rig.tension >= 1) rig.snapT += dt; else rig.snapT = Math.max(0, rig.snapT - dt * 2);
  if (rig.tension < 0.08) rig.slackT += dt; else rig.slackT = Math.max(0, rig.slackT - dt);
  if (rig.snapT > 0.5) {
    emit('snap', { fish: f });
    progress.lost += 1;
    scareFish(f); resetToIdle(); return;
  }
  if (rig.slackT > 2.6) {
    emit('escape', { fish: f });
    progress.lost += 1;
    scareFish(f); resetToIdle(); return;
  }
  const landDist = FG.surfaceY(f.x, t) - tip.y + 46;
  if (rig.lineLen <= landDist && Math.abs(f.x - boat.x) < 190) {
    rig.mode = 'landing';
    rig.land = { fish: f, t: 0, from: { x: f.x, y: f.y } };
    rig.reeling = false;
    emit('splash', { x: f.x, power: 0.9 });
  }
}

/**
 * Advance the rig one frame. input = { hold, up, down, aimX }.
 * Returns nothing; read takeRigEvents() for what happened.
 */
export function updateRig(dt, t, W, input) {
  const L = rig.lure;
  const fighting = rig.mode === 'fight' && rig.hooked;
  rig.rod = rodGeometry(rig.mode === 'charging' ? rig.charge : 0, fighting ? FG.clamp(rig.tension, 0, 1) : rig.mode === 'bite' ? 0.35 : 0, fighting ? rig.hooked : L);
  const tip = rig.rod.tip;
  rig.reeling = false;

  switch (rig.mode) {
    case 'idle':
      L.x = tip.x; L.y = tip.y + 18 + Math.sin(t * 3) * 2;
      break;
    case 'charging':
      rig.charge += rig.chargeDir * dt * 1.25;
      if (rig.charge >= 1) { rig.charge = 1; rig.chargeDir = -1; }
      if (rig.charge <= 0) { rig.charge = 0; rig.chargeDir = 1; }
      L.x = tip.x; L.y = tip.y + 12;
      break;
    case 'flying':
      L.vy += 520 * dt;
      L.x += L.vx * dt; L.y += L.vy * dt;
      if (L.x < 12 || L.x > W - 12) { L.vx = -L.vx * 0.3; L.x = FG.clamp(L.x, 12, W - 12); }
      if (L.vy > 0 && L.y >= FG.surfaceY(L.x, t)) {
        L.y = FG.surfaceY(L.x, t) + 2; L.vx *= 0.1; L.vy = 0;
        rig.mode = 'sinking'; rig.still = 0;
        emit('splash', { x: L.x, power: 0.45 });
      }
      break;
    case 'sinking': {
      const maxY = maxLineDepthY(L.x);
      if (input.hold) {
        rig.reeling = true;
        rig.reelAngle += dt * 18;
        const tx = tip.x, ty = FG.WL + 4;
        const dx = tx - L.x, dy = ty - L.y, d = Math.hypot(dx, dy) || 1;
        const v = gearStat('reel') * 1.1;
        L.x += (dx / d) * v * dt; L.y += (dy / d) * v * dt;
        rig.still = 0;
        if (d < 26 || (Math.abs(dx) < 30 && L.y < FG.WL + 16)) { resetToIdle(); emit('retrieved'); break; }
      } else if (input.down) {
        L.y = Math.min(maxY, L.y + 130 * dt); rig.still = 0.5;
      } else if (input.up) {
        L.y = Math.max(FG.surfaceY(L.x, t) + 6, L.y - 90 * dt); rig.still = 0.5;
      } else {
        L.y = Math.min(maxY, L.y + 42 * dt);
        rig.still += dt;
      }
      L.x += Math.sin(t * 0.8) * 3 * dt;
      L.y = Math.max(L.y, FG.surfaceY(L.x, t) + 4);
      break;
    }
    case 'bite':
      rig.biteT -= dt;
      L.y += Math.sin(t * 40) * 0.6;
      if (rig.biteT <= 0) {
        const f = school.fish.find((x) => x.state === 'biting');
        if (f) scareFish(f);
        rig.mode = 'sinking';
        emit('missed', { fish: f });
      }
      break;
    case 'fight':
      updateFight(dt, t, W, input);
      break;
    case 'landing': {
      const lnd = rig.land;
      lnd.t += dt / 0.8;
      const k = FG.clamp(lnd.t, 0, 1);
      const to = { x: boat.x - boat.facing * 40, y: boat.y - 34 };
      lnd.fish.x = FG.lerp(lnd.from.x, to.x, k);
      lnd.fish.y = FG.lerp(lnd.from.y, to.y, k) - Math.sin(k * Math.PI) * 120;
      lnd.fish.angle = -1.2 + k * 2.4;
      L.x = lnd.fish.x; L.y = lnd.fish.y;
      if (lnd.t >= 1) {
        removeFish(lnd.fish);
        rig.mode = 'caught';
        emit('landed', { fish: lnd.fish });
      }
      break;
    }
    case 'caught':
      L.x = tip.x; L.y = tip.y + 18;
      break;
  }
}

/** Let the school react to the lure; switches the rig to 'bite' when a fish takes it. */
export function updateFishLife(dt, t, W) {
  const L = rig.lure;
  const active = rig.mode === 'sinking' || rig.mode === 'bite';
  const lvl = progress.gear.lure;
  const ev = updateSchool(dt, t, W, { x: L.x, y: L.y, active, still: rig.still > 0.4 && !rig.reeling },
    { radius: gearStat('lure'), rareBonus: lvl * 0.22 }, rig.hooked || (rig.land && rig.mode === 'landing' ? rig.land.fish : null));
  if (ev && ev.type === 'bite' && rig.mode === 'sinking') {
    rig.mode = 'bite';
    rig.biteMax = rig.biteT = 0.8 + progress.gear.rod * 0.08;
    emit('bite', { fish: ev.fish });
  } else if (ev && ev.type === 'nibble') {
    emit('nibble', { fish: ev.fish });
  }
}
