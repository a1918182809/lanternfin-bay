/* Lanternfin Bay — the angler's book: Journal (fish guide), Log (the day's ledger), Shop, Day's End and the catch card */
import { FG } from './util.js';
import { progress, dayEarnings, gearStat, gearName, nextGearCost, buyGear, journalCount } from './progress.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const ui = { open: null, selected: 'minnow', onClose: null, onNextDay: null, card: false };

export function isPanelOpen() { return ui.open !== null; }
export function isCardOpen() { return ui.card; }
export function openPanelName() { return ui.open; }

export function initPanels(handlers) {
  ui.onNextDay = handlers.onNextDay;
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const name = b.getAttribute('data-open');
    ui.open === name ? closePanel() : openPanel(name);
  }));
  $('book-close').addEventListener('click', (e) => { e.stopPropagation(); closePanel(); });
  $('book').addEventListener('mousedown', (e) => e.stopPropagation());
  document.querySelectorAll('.tab').forEach((tb) => tb.addEventListener('click', (e) => {
    e.stopPropagation(); openPanel(tb.getAttribute('data-tab'));
  }));
}

export function openPanel(name) {
  if (ui.open === 'dayend' && name !== 'dayend') return;
  ui.open = name;
  sfx.click();
  $('book').className = 'book show ' + name;
  document.querySelectorAll('.tab').forEach((tb) => tb.classList.toggle('active', tb.getAttribute('data-tab') === name));
  $('book-tabs').style.display = name === 'dayend' ? 'none' : '';
  render();
}

export function closePanel() {
  if (ui.open === 'dayend') return;
  ui.open = null;
  $('book').className = 'book';
}

export function render() {
  if (ui.open === 'journal') renderJournal();
  else if (ui.open === 'log') renderLog();
  else if (ui.open === 'shop') renderShop();
  else if (ui.open === 'dayend') renderDayEnd();
}

function stars(n) { return '★'.repeat(n) + '<span class="dim">' + '★'.repeat(5 - n) + '</span>'; }

function renderJournal() {
  $('book-title').textContent = 'Angler\'s Journal';
  $('book-sub').textContent = journalCount() + ' of ' + FG.SPECIES.length + ' species recorded';
  const body = $('book-body');
  body.innerHTML = '<div class="dex"><div class="dex-grid" id="dex-grid"></div><div class="dex-detail" id="dex-detail"></div></div>';
  const grid = $('dex-grid');
  for (const sp of FG.SPECIES) {
    const known = progress.journal[sp.id];
    const r = FG.rarityOf(sp);
    const cell = document.createElement('button');
    cell.className = 'dex-cell' + (known ? ' known' : '') + (sp.id === ui.selected ? ' sel' : '');
    cell.style.setProperty('--rar', r.color);
    cell.innerHTML = '<span class="no">#' + String(sp.index + 1).padStart(2, '0') + '</span><canvas></canvas><span class="nm">' + (known ? sp.name : '???') + '</span>' + (known ? '<span class="ct">×' + known.count + '</span>' : '');
    cell.addEventListener('click', (e) => { e.stopPropagation(); ui.selected = sp.id; renderJournal(); });
    grid.appendChild(cell);
    FG.fishPortrait(cell.querySelector('canvas'), sp, !known);
  }
  const sp = FG.SPECIES_BY_ID[ui.selected];
  const known = progress.journal[sp.id];
  const r = FG.rarityOf(sp);
  const zone = FG.zoneAt((sp.depth[0] + sp.depth[1]) / 2).name;
  $('dex-detail').innerHTML =
    '<canvas id="dex-portrait"></canvas>' +
    '<h3>' + (known ? sp.name : 'Unknown species') + '</h3>' +
    '<div class="rarity" style="color:' + r.color + '">' + stars(r.stars) + ' ' + r.label + '</div>' +
    '<p class="desc">' + (known ? sp.desc : 'Only a shadow has been seen. Fish the ' + zone + ' to learn more.') + '</p>' +
    '<dl>' +
    '<dt>Habitat</dt><dd>' + zone + ' · ' + sp.depth[0] + '–' + sp.depth[1] + ' m</dd>' +
    '<dt>Market price</dt><dd>' + (known ? '~' + sp.value + ' ◉' : '—') + '</dd>' +
    '<dt>Caught</dt><dd>' + (known ? known.count + ' total' : '0') + '</dd>' +
    '<dt>Record</dt><dd>' + (known ? known.bestKg + ' kg · ' + known.bestLen + ' cm' : '—') + '</dd>' +
    '<dt>Fight</dt><dd><span class="bar"><i style="width:' + Math.round((sp.strength / 1.65) * 100) + '%"></i></span></dd>' +
    '</dl>';
  FG.fishPortrait($('dex-portrait'), sp, !known);
}

function renderLog() {
  $('book-title').textContent = 'Catch Log';
  $('book-sub').textContent = 'Day ' + progress.day + ' · ' + progress.dayLog.length + ' fish · ' + dayEarnings() + ' ◉ earned';
  const rows = progress.dayLog.slice().reverse().map((e) => {
    const sp = FG.SPECIES_BY_ID[e.id];
    const r = FG.rarityOf(sp);
    return '<tr><td class="tm">' + e.clock + '</td><td><canvas data-sp="' + e.id + '"></canvas></td><td><b style="color:' + r.color + '">' + sp.name + '</b>' +
      (e.fresh ? ' <span class="tag new">NEW</span>' : '') + (e.record ? ' <span class="tag rec">RECORD</span>' : '') +
      '</td><td>' + e.kg.toFixed(2) + ' kg</td><td>' + e.len + ' cm</td><td class="val">+' + e.value + ' ◉</td></tr>';
  }).join('');
  const best = progress.dayLog.reduce((b, e) => (!b || e.value > b.value ? e : b), null);
  const hist = progress.history.map((h) => '<li><span>Day ' + h.day + '</span><span>' + h.count + ' fish</span><b>' + h.earned + ' ◉</b></li>').join('');
  $('book-body').innerHTML =
    '<div class="ledger">' +
    '<div class="ledger-main">' +
    '<table class="log"><thead><tr><th>Time</th><th></th><th>Fish</th><th>Weight</th><th>Length</th><th>Sold</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="empty">No fish yet today — cast a line!</td></tr>') + '</tbody></table>' +
    '</div>' +
    '<aside class="ledger-side">' +
    '<div class="sum"><span>Today\'s haul</span><b>' + dayEarnings() + ' ◉</b></div>' +
    '<div class="sum small"><span>Fish landed</span><b>' + progress.dayLog.length + '</b></div>' +
    '<div class="sum small"><span>Best catch</span><b>' + (best ? FG.SPECIES_BY_ID[best.id].name : '—') + '</b></div>' +
    '<div class="sum small"><span>Lost on the line</span><b>' + progress.lost + '</b></div>' +
    '<div class="sum small"><span>Purse</span><b>' + progress.coins + ' ◉</b></div>' +
    '<h4>Past days</h4><ul class="hist">' + (hist || '<li class="empty">This is your first day.</li>') + '</ul>' +
    '</aside></div>';
  document.querySelectorAll('.log canvas').forEach((c) => FG.fishPortrait(c, FG.SPECIES_BY_ID[c.getAttribute('data-sp')], false));
}

const ICONS = {
  rod: '<svg viewBox="0 0 40 40"><path d="M6 36 L34 4" stroke="#c8a46a" stroke-width="3" stroke-linecap="round"/><circle cx="11" cy="30" r="4" fill="#9aa4ad"/><path d="M34 4 Q36 20 30 28" stroke="#eee" stroke-width="1" fill="none"/></svg>',
  reel: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="#9aa4ad"/><circle cx="20" cy="20" r="6" fill="#3a3f45"/><path d="M20 20 L31 31" stroke="#e3a82b" stroke-width="4" stroke-linecap="round"/></svg>',
  line: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="20" rx="14" ry="10" fill="none" stroke="#e8f4ff" stroke-width="3"/><ellipse cx="20" cy="20" rx="8" ry="5" fill="none" stroke="#7fc7ff" stroke-width="2"/></svg>',
  lure: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="18" rx="7" ry="12" fill="#e8eef4"/><circle cx="20" cy="12" r="3" fill="#e04a3a"/><path d="M20 30 v4 a3 3 0 0 1 -6 0" stroke="#777" stroke-width="2" fill="none"/></svg>',
};

function renderShop() {
  $('book-title').textContent = 'Harbour Tackle Shop';
  $('book-sub').textContent = 'Purse: ' + progress.coins + ' ◉ · today you earned ' + dayEarnings() + ' ◉';
  const body = $('book-body');
  body.innerHTML = '<div class="shop" id="shop-grid"></div>';
  const grid = $('shop-grid');
  for (const key of Object.keys(FG.UPGRADES)) {
    const u = FG.UPGRADES[key];
    const lvl = progress.gear[key];
    const cost = nextGearCost(key);
    const can = cost !== null && progress.coins >= cost;
    const pips = u.levels.map((_, i) => '<i class="' + (i <= lvl ? 'on' : '') + '"></i>').join('');
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML =
      '<div class="ico">' + ICONS[u.icon] + '</div>' +
      '<div class="info"><h4>' + u.name + ' · <span>' + gearName(key) + '</span></h4><p>' + u.blurb + '</p>' +
      '<div class="pips">' + pips + '</div>' +
      '<div class="stat">Now: <b>' + u.fmt(gearStat(key)) + '</b>' + (cost !== null ? ' → <b class="up">' + u.fmt(u.stat[lvl + 1]) + '</b>' : '') + '</div></div>' +
      '<button class="buy' + (can ? '' : ' off') + '">' + (cost === null ? 'Maxed' : 'Buy ' + u.levels[lvl + 1] + '<b>' + cost + ' ◉</b>') + '</button>';
    card.querySelector('.buy').addEventListener('click', (e) => {
      e.stopPropagation();
      if (buyGear(key)) { sfx.coin(); renderShop(); } else sfx.click();
    });
    grid.appendChild(card);
  }
}

function renderDayEnd() {
  const n = progress.dayLog.length;
  $('book-title').textContent = 'Day ' + progress.day + ' is over';
  $('book-sub').textContent = 'The lighthouse is lit and the harbour bell rings.';
  const counts = {};
  for (const e of progress.dayLog) counts[e.id] = (counts[e.id] || 0) + 1;
  const list = Object.keys(counts).map((id) => '<li><canvas data-sp="' + id + '"></canvas><span>' + FG.SPECIES_BY_ID[id].name + '</span><b>×' + counts[id] + '</b></li>').join('');
  $('book-body').innerHTML =
    '<div class="dayend">' +
    '<div class="big"><span>The day was worth</span><b>' + dayEarnings() + ' ◉</b></div>' +
    '<div class="row"><div><b>' + n + '</b><span>fish landed</span></div><div><b>' + journalCount() + '/' + FG.SPECIES.length + '</b><span>species in journal</span></div><div><b>' + progress.coins + ' ◉</b><span>in your purse</span></div></div>' +
    '<ul class="haul">' + (list || '<li class="empty">An empty crate… tomorrow will be better.</li>') + '</ul>' +
    '<button id="next-day" class="primary">Sail out at dawn — Day ' + (progress.day + 1) + '</button></div>';
  document.querySelectorAll('.haul canvas').forEach((c) => FG.fishPortrait(c, FG.SPECIES_BY_ID[c.getAttribute('data-sp')], false));
  $('next-day').addEventListener('click', (e) => {
    e.stopPropagation();
    ui.open = null; $('book').className = 'book';
    ui.onNextDay();
  });
}

export function showCatchCard(entry) {
  const sp = FG.SPECIES_BY_ID[entry.id];
  const r = FG.rarityOf(sp);
  ui.card = true;
  const c = $('catch-card');
  c.style.setProperty('--rar', r.color);
  $('cc-ribbon').textContent = entry.fresh ? 'NEW SPECIES!' : entry.record ? 'NEW RECORD!' : 'CAUGHT!';
  $('cc-name').textContent = sp.name;
  $('cc-rarity').innerHTML = stars(r.stars) + ' ' + r.label;
  $('cc-stats').innerHTML = '<div><b>' + entry.kg.toFixed(2) + '</b><span>kg</span></div><div><b>' + entry.len + '</b><span>cm</span></div><div><b>+' + entry.value + '</b><span>coins</span></div>';
  $('cc-desc').textContent = sp.desc;
  $('cc-count').textContent = 'Catch #' + progress.dayLog.length + ' today · ' + dayEarnings() + ' ◉ so far';
  c.classList.add('show');
  FG.fishPortrait($('cc-portrait'), sp, false);
}

export function hideCatchCard() {
  ui.card = false;
  $('catch-card').classList.remove('show');
}
