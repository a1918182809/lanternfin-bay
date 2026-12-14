/* Lanternfin Bay — the angler's progress: coins, gear, journal entries and the day's catch log */
import { FG } from './util.js';

const SAVE_KEY = 'lanternfin-bay-save-v1';
export const DAY_SECONDS = 300;      // one fishing day, 06:00 -> 20:00
const DAY_START_MIN = 6 * 60, DAY_END_MIN = 20 * 60;

export const progress = {
  day: 1,
  coins: 0,
  gear: { rod: 0, reel: 0, line: 0, lure: 0 },
  journal: {},          // species id -> { count, bestKg, bestLen, firstDay }
  totalCaught: 0,
  history: [],          // [{ day, count, earned, best }]
  dayLog: [],           // [{ clock, id, kg, len, value, fresh }]
  dayTime: 0,
  lost: 0,
};

export function loadProgress() {
  const s = FG.store.load(SAVE_KEY);
  if (!s) return;
  Object.assign(progress, s);
  progress.gear = Object.assign({ rod: 0, reel: 0, line: 0, lure: 0 }, s.gear || {});
}

export function saveProgress() {
  FG.store.save(SAVE_KEY, progress);
}

export function resetProgress() {
  progress.day = 1; progress.coins = 0; progress.gear = { rod: 0, reel: 0, line: 0, lure: 0 };
  progress.journal = {}; progress.totalCaught = 0; progress.history = []; progress.dayLog = []; progress.dayTime = 0; progress.lost = 0;
}

/** Current value of an upgrade track (rod tolerance, reel speed, line depth, lure pull). */
export function gearStat(key) {
  const u = FG.UPGRADES[key];
  return u.stat[progress.gear[key]];
}

export function gearName(key) {
  return FG.UPGRADES[key].levels[progress.gear[key]];
}

export function nextGearCost(key) {
  const lvl = progress.gear[key] + 1;
  const u = FG.UPGRADES[key];
  return lvl < u.cost.length ? u.cost[lvl] : null;
}

export function buyGear(key) {
  const cost = nextGearCost(key);
  if (cost === null || progress.coins < cost) return false;
  progress.coins -= cost;
  progress.gear[key] += 1;
  saveProgress();
  return true;
}

export function dayFraction() {
  return FG.clamp(progress.dayTime / DAY_SECONDS, 0, 1);
}

export function clockMinutes() {
  return DAY_START_MIN + (DAY_END_MIN - DAY_START_MIN) * dayFraction();
}

export function dayEarnings() {
  return progress.dayLog.reduce((s, e) => s + e.value, 0);
}

/** Weigh, price and record a landed fish. Returns the log entry. */
export function recordCatch(sp, sizeRoll) {
  const kg = +FG.lerp(sp.kg[0], sp.kg[1], sizeRoll).toFixed(2);
  const len = Math.round(FG.lerp(sp.len[0], sp.len[1], sizeRoll) * 1.1);
  const value = Math.round(sp.value * (0.75 + sizeRoll * 0.6));
  const j = progress.journal[sp.id];
  const fresh = !j;
  const record = !!j && kg > j.bestKg;
  if (!j) progress.journal[sp.id] = { count: 1, bestKg: kg, bestLen: len, firstDay: progress.day };
  else { j.count += 1; if (kg > j.bestKg) { j.bestKg = kg; j.bestLen = len; } }
  progress.totalCaught += 1;
  progress.coins += value;
  const entry = { clock: FG.fmtClock(clockMinutes()), id: sp.id, kg, len, value, fresh, record };
  progress.dayLog.push(entry);
  saveProgress();
  return entry;
}

export function journalCount() {
  return Object.keys(progress.journal).length;
}

/** Close the books on the day: keep a summary and start fresh at dawn. */
export function startNextDay() {
  const best = progress.dayLog.reduce((b, e) => (!b || e.value > b.value ? e : b), null);
  progress.history.unshift({ day: progress.day, count: progress.dayLog.length, earned: dayEarnings(), best: best ? best.id : null });
  progress.history = progress.history.slice(0, 12);
  progress.day += 1;
  progress.dayLog = [];
  progress.dayTime = 0;
  saveProgress();
}
