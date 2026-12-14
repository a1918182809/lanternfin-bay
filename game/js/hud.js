/* Lanternfin Bay — heads-up display: clock, purse, catch counter, depth gauge, tension meter, hints, toasts */
import { FG } from './util.js';
import { progress, clockMinutes, dayFraction, dayEarnings, gearStat, journalCount } from './progress.js';
import { rig, TENSION_SWEET, TENSION_DANGER } from './fishing.js';

const $ = (id) => document.getElementById(id);
const cache = {};

function setText(id, text) {
  if (cache[id] === text) return;
  cache[id] = text;
  $(id).textContent = text;
}

const HINTS = {
  idle: '<kbd>Hold</kbd> click / <kbd>Space</kbd> to charge a cast toward the mouse &nbsp;·&nbsp; <kbd>A</kbd><kbd>D</kbd> row the boat',
  charging: 'Release at the top of the meter for a long cast!',
  flying: 'Casting…',
  sinking: 'Wait for a bite &nbsp;·&nbsp; <kbd>S</kbd>/<kbd>↓</kbd> let out line &nbsp;·&nbsp; <kbd>W</kbd>/<kbd>↑</kbd> lift &nbsp;·&nbsp; hold to reel in',
  bite: '<b class="hot">STRIKE NOW!</b> Click or press <kbd>Space</kbd>',
  fight: '<kbd>Hold</kbd> to reel &nbsp;·&nbsp; <kbd>release</kbd> when the fish surges &nbsp;·&nbsp; keep the needle in the <b class="ok">green</b>',
  landing: 'Landing it…',
  caught: 'Click or press <kbd>Space</kbd> to keep fishing',
};

export function initHud() {
  buildDepthGauge();
}

function buildDepthGauge() {
  const g = $('depth-zones');
  g.innerHTML = '';
  for (const z of FG.ZONES) {
    const d = document.createElement('div');
    d.className = 'zone';
    d.style.top = (z.from / 150) * 100 + '%';
    d.style.height = ((z.to - z.from) / 150) * 100 + '%';
    d.style.background = 'linear-gradient(180deg,' + z.color + 'cc,' + z.color + '66)';
    d.innerHTML = '<span>' + z.name + '</span>';
    g.appendChild(d);
  }
}

export function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.innerHTML = msg;
  $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3200);
}

export function updateHud() {
  setText('hud-day', 'Day ' + progress.day);
  setText('hud-clock', FG.fmtClock(clockMinutes()));
  setText('hud-coins', String(progress.coins));
  setText('hud-catch', String(progress.dayLog.length));
  setText('hud-earn', String(dayEarnings()));
  setText('hud-dex', journalCount() + '/' + FG.SPECIES.length);
  $('sun-dial').style.setProperty('--f', dayFraction().toFixed(3));

  // depth gauge
  const m = rig.mode === 'idle' || rig.mode === 'charging' || rig.mode === 'flying' ? 0 : FG.depthM(rig.lure.y);
  $('depth-marker').style.top = FG.clamp(m / 150, 0, 1) * 100 + '%';
  $('depth-limit').style.top = FG.clamp(gearStat('line') / 150, 0, 1) * 100 + '%';
  setText('depth-value', m.toFixed(0) + ' m');
  setText('depth-zone', FG.zoneAt(m).name);

  // hint bar
  if (cache.hint !== rig.mode) { cache.hint = rig.mode; $('hint').innerHTML = HINTS[rig.mode] || ''; }
  $('hint').classList.toggle('alert', rig.mode === 'bite');

  // bite prompt
  const bite = $('bite-prompt');
  bite.classList.toggle('show', rig.mode === 'bite');
  if (rig.mode === 'bite') $('bite-timer').style.width = FG.clamp(rig.biteT / rig.biteMax, 0, 1) * 100 + '%';

  // fight meter
  const fight = $('fight');
  const on = rig.mode === 'fight' && rig.hooked;
  fight.classList.toggle('show', !!on);
  if (on) {
    const f = rig.hooked;
    const known = progress.journal[f.sp.id];
    setText('fight-name', known ? f.sp.name : 'Something unknown…');
    setText('fight-weight', '~' + FG.lerp(f.sp.kg[0], f.sp.kg[1], f.size).toFixed(1) + ' kg');
    setText('fight-line', (rig.lineLen / FG.PX_PER_M).toFixed(0) + ' m of line out');
    const tPct = FG.clamp(rig.tension / 1.08, 0, 1) * 100;
    $('tension-needle').style.left = tPct + '%';
    $('tension-fill').style.width = tPct + '%';
    const state = rig.tension >= TENSION_DANGER ? 'danger' : rig.tension >= TENSION_SWEET[0] && rig.tension <= TENSION_SWEET[1] ? 'sweet' : 'slack';
    fight.dataset.state = state;
    $('stamina-fill').style.width = (f.stamina * 100).toFixed(1) + '%';
    setText('fight-status', state === 'danger' ? 'LINE STRAINING — ease off!' : state === 'sweet' ? 'Perfect tension — tiring it out' : rig.tension < 0.1 ? 'Slack line — reel or it slips free' : 'Hold to reel');
    fight.classList.toggle('surge', !!f.surge);
  }

  // cast power meter
  const cm = $('cast-meter');
  cm.classList.toggle('show', rig.mode === 'charging');
  if (rig.mode === 'charging') $('cast-fill').style.height = (rig.charge * 100).toFixed(1) + '%';
}

/** Place the DOM cast meter beside the boat (screen coordinates). */
export function placeCastMeter(sx, sy) {
  const cm = $('cast-meter');
  cm.style.left = sx + 'px';
  cm.style.top = sy + 'px';
}
