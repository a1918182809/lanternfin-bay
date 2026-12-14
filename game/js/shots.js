/* Lanternfin Bay — screenshot scenes behind ?shot=fight|abyss|catch|log|journal|shop.
   Each scene plays the real rules forward: an earlier part of the day is fished, then the rig is
   cast, a chosen fish takes the lure, the angler strikes and fights with a simple autopilot. */
import { FG } from './util.js';
import { boat } from './boat.js';
import { school, spawnFish } from './school.js';
import { rig, pressAction, releaseAction } from './fishing.js';
import { progress, resetProgress, recordCatch, DAY_SECONDS } from './progress.js';
import { openPanel } from './panels.js';

const STEP = 1 / 60;

function run(api, seconds, pilot, until) {
  for (let i = 0; i < seconds / STEP; i++) {
    if (until && until()) return;
    if (pilot) pilot();
    api.step(STEP);
  }
}

/** Fill the morning with a believable haul, logged at the times they were landed. */
function fishTheMorning(list, until) {
  list.forEach((c, i) => {
    progress.dayTime = DAY_SECONDS * until * ((i + 1) / (list.length + 1));
    recordCatch(FG.SPECIES_BY_ID[c[0]], c[1]);
  });
  progress.dayTime = DAY_SECONDS * until;
}

function pastDays() {
  progress.history = [
    { day: 2, count: 11, earned: 214, best: 'mosslip' },
    { day: 1, count: 8, earned: 96, best: 'copperback' },
  ];
  progress.day = 3;
  progress.lost = 2;
}

/** Cast for real toward `x`, let the lure sink to `depth`, then have species `id` take it and strike. */
function castAndHook(api, x, depth, id, noStrike) {
  for (const f of school.fish) f.calm = 60;
  boat.facing = x >= boat.x ? 1 : -1;
  pressAction(x);
  // hold the charge until the power matches the distance wanted
  const want = FG.clamp((Math.abs(x - boat.x) - 150) / 470, 0.05, 1);
  run(api, 3, () => { if (rig.mode === 'charging' && Math.abs(rig.charge - want) < 0.02) releaseAction(); });
  if (rig.mode === 'charging') releaseAction();
  api.input.down = true;
  run(api, 14, null, () => rig.mode === 'sinking' && FG.depthM(rig.lure.y) >= depth);
  api.input.down = false;
  const sp = FG.SPECIES_BY_ID[id];
  const L = FG.lerp(sp.len[0], sp.len[1], 0.7);
  const f = spawnFish(sp, FG.W, { x: rig.lure.x - L * 0.5, y: rig.lure.y });
  f.size = 0.7; f.L = L; f.dir = 1; f.state = 'biting';
  rig.mode = 'bite'; rig.biteT = rig.biteMax = 1;
  run(api, 0.25);
  if (noStrike) return f;
  pressAction(rig.lure.x);
  api.input.hold = true;
  return f;
}

/** Reel while the line is easy, let go when it strains — how a careful angler fights. */
function fight(api, seconds) {
  run(api, seconds, () => { api.input.hold = rig.tension < 0.62; });
}

export function stageShot(name, api) {
  resetProgress();
  pastDays();
  const W = FG.W;

  if (name === 'fight') {
    progress.gear = { rod: 1, reel: 1, line: 1, lure: 1 };
    fishTheMorning([['minnow', 0.4], ['sunstripe', 0.7], ['copperback', 0.5], ['sunstripe', 0.3], ['ribbon', 0.6], ['minnow', 0.8]], 0.3);
    boat.x = W * 0.34;
    castAndHook(api, boat.x + 330, 21, 'copperback');
    fight(api, 0.7);
    api.input.hold = true; run(api, 0.12);
  } else if (name === 'abyss') {
    progress.gear = { rod: 3, reel: 3, line: 4, lure: 3 };
    fishTheMorning([['sunstripe', 0.5], ['mosslip', 0.6], ['glasswing', 0.5], ['lantern', 0.7], ['ribbon', 0.4], ['moonfish', 0.5], ['ghostpike', 0.6]], 0.86);
    boat.x = W * 0.62;
    for (const id of ['lanternjaw', 'moonfish', 'ghostpike']) spawnFish(FG.SPECIES_BY_ID[id], W, { x: W * 0.78 + FG.rand(-220, 160), y: FG.yAtDepth(FG.rand(100, 125)) });
    castAndHook(api, W * 0.8, 118, 'ember', true);
  } else if (name === 'catch') {
    progress.gear = { rod: 2, reel: 2, line: 3, lure: 2 };
    fishTheMorning([['minnow', 0.4], ['sunstripe', 0.7], ['copperback', 0.6], ['ribbon', 0.5], ['mosslip', 0.7], ['glasswing', 0.4]], 0.72);
    boat.x = W * 0.55;
    const f = castAndHook(api, W * 0.55 + 260, 64, 'lantern');
    f.stamina = 0.05;
    run(api, 25, () => {
      if (rig.mode === 'fight') { rig.hooked.stamina = Math.min(rig.hooked.stamina, 0.1); api.input.hold = rig.tension < 0.7; }
    });
    api.input.hold = false;
  } else {
    progress.gear = { rod: 2, reel: 1, line: 2, lure: 2 };
    progress.coins = 0;
    fishTheMorning([['minnow', 0.3], ['sunstripe', 0.8], ['copperback', 0.6], ['sunstripe', 0.4], ['ribbon', 0.7], ['mosslip', 0.9], ['minnow', 0.6],
      ['glasswing', 0.5], ['copperback', 0.95], ['lantern', 0.6], ['sunstripe', 0.2]], 0.68);
    progress.coins += 85;
    boat.x = W * 0.45;
    run(api, 1);
    openPanel(name === 'journal' || name === 'shop' ? name : 'log');
  }
  api.input.hold = false;
  api.freeze();
}
