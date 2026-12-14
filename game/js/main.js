/* Lanternfin Bay — entry point: canvas sizing, input, the frame loop, camera and draw order */
import { FG } from './util.js';
import './species.js';
import './drawfish.js';
import { initScenery, updateScenery, drawSky, drawLighthouseIsle, daylight } from './scenery.js';
import { initWater, drawWaterBody, drawLightShafts, drawCaustics, drawSurface, drawFrontWater, drawDepthFog } from './water.js';
import { initSeabed, updateSeabed, drawReefBackdrop, drawSeabed, drawForegroundKelp, drawParticles, spawnBubbles } from './seabed.js';
import { boat, updateBoat, drawBoat, drawLine, drawLure } from './boat.js';
import { school, populateSchool, drawSchool } from './school.js';
import { rig, updateRig, updateFishLife, takeRigEvents, pressAction, releaseAction, dismissCatch, cutLine, TENSION_DANGER } from './fishing.js';
import { splash, ripple, floatText, updateEffects, drawEffects } from './effects.js';
import { progress, loadProgress, recordCatch, startNextDay, DAY_SECONDS, dayFraction } from './progress.js';
import { initAudio, sfx, setMuted, isMuted, setReeling } from './audio.js';
import { initHud, updateHud, toast, placeCastMeter } from './hud.js';
import { initPanels, openPanel, closePanel, isPanelOpen, isCardOpen, showCatchCard, hideCatchCard, openPanelName } from './panels.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  t: 0, camY: 0, scale: 1, dpr: 1, vw: 1280, started: false, frozen: false,
  input: { hold: false, up: false, down: false, left: false, right: false, aimX: 600 },
};

// ---------------------------------------------------------------- sizing

function resize() {
  game.dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * game.dpr);
  canvas.height = Math.round(window.innerHeight * game.dpr);
  game.scale = window.innerHeight / FG.VIEW_H;
  game.vw = window.innerWidth / game.scale;
  const first = FG.W !== game.vw || school.fish.length === 0;
  FG.W = game.vw;
  initScenery(FG.W);
  initWater(FG.W);
  initSeabed(FG.W);
  if (first) populateSchool(FG.W);
  boat.x = FG.clamp(boat.x, 200, FG.W - 110);
}

// ---------------------------------------------------------------- input

function worldX(clientX) { return clientX / game.scale; }

function actionDown() {
  initAudio();
  if (!game.started || game.frozen) return;
  if (isCardOpen()) { hideCatchCard(); dismissCatch(); sfx.click(); return; }
  if (isPanelOpen()) return;
  game.input.hold = true;
  pressAction(game.input.aimX);
}

function actionUp() {
  game.input.hold = false;
  if (!game.started || game.frozen) return;
  releaseAction();
}

function togglePanel(name) {
  if (openPanelName() === name) closePanel(); else openPanel(name);
}

function bindInput() {
  canvas.addEventListener('mousedown', (e) => { if (e.button === 0) { game.input.aimX = worldX(e.clientX); actionDown(); } });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) actionUp(); });
  window.addEventListener('mousemove', (e) => { game.input.aimX = worldX(e.clientX); });
  document.getElementById('catch-card').addEventListener('mousedown', (e) => { e.stopPropagation(); actionDown(); });
  window.addEventListener('blur', () => { Object.assign(game.input, { hold: false, up: false, down: false, left: false, right: false }); });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); if (!e.repeat) actionDown(); return; }
    if (k === 'a' || k === 'arrowleft') game.input.left = true;
    else if (k === 'd' || k === 'arrowright') game.input.right = true;
    else if (k === 'w' || k === 'arrowup') { game.input.up = true; e.preventDefault(); }
    else if (k === 's' || k === 'arrowdown') { game.input.down = true; e.preventDefault(); }
    else if (k === 'j') togglePanel('journal');
    else if (k === 'l') togglePanel('log');
    else if (k === 'b') togglePanel('shop');
    else if (k === 'm') toggleMute();
    else if (k === 'escape') closePanel();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ') actionUp();
    else if (k === 'a' || k === 'arrowleft') game.input.left = false;
    else if (k === 'd' || k === 'arrowright') game.input.right = false;
    else if (k === 'w' || k === 'arrowup') game.input.up = false;
    else if (k === 's' || k === 'arrowdown') game.input.down = false;
  });
  document.getElementById('btn-mute').addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
  document.getElementById('start-btn').addEventListener('click', (e) => { e.stopPropagation(); startGame(); });
}

function toggleMute() {
  setMuted(!isMuted());
  document.getElementById('btn-mute').firstChild.textContent = isMuted() ? 'Muted' : 'Sound';
}

function startGame() {
  initAudio();
  game.started = true;
  document.getElementById('start-screen').classList.add('hide');
  toast('Welcome aboard the <b>Wren</b>. Tight lines!', 'gold');
}

// ---------------------------------------------------------------- rig events -> feedback

function handleRigEvents() {
  for (const ev of takeRigEvents()) {
    switch (ev.type) {
      case 'cast': sfx.whoosh(); break;
      case 'splash':
        splash(ev.x, FG.surfaceY(ev.x, game.t), ev.power);
        spawnBubbles(ev.x, FG.WL + 12, 6, 1);
        sfx.splash(ev.power);
        break;
      case 'nibble': sfx.plip(); spawnBubbles(rig.lure.x, rig.lure.y, 3, 0.7); break;
      case 'bite': sfx.bite(); spawnBubbles(rig.lure.x, rig.lure.y, 6, 1); break;
      case 'hook':
        sfx.hook();
        floatText(rig.lure.x, rig.lure.y - 30, 'HOOKED!', '#ffcf4a', 22);
        break;
      case 'thrash':
        sfx.thrash();
        if (ev.fish && ev.fish.y < FG.WL + 40) splash(ev.fish.x, FG.surfaceY(ev.fish.x, game.t), 0.6);
        else if (ev.fish) spawnBubbles(ev.fish.x, ev.fish.y, 5, 1.2);
        break;
      case 'snap':
        sfx.snap();
        floatText(rig.rod.tip.x, rig.rod.tip.y - 10, 'SNAP!', '#ff6a5a', 26);
        toast('<b>Snap!</b> The line broke — ease off when it strains.', 'bad');
        break;
      case 'escape':
        sfx.escape();
        toast('Slack line… the fish slipped the hook.', 'bad');
        break;
      case 'missed':
        sfx.escape();
        toast('Too slow — it spat out the lure.', 'bad');
        break;
      case 'landed': {
        const entry = recordCatch(ev.fish.sp, ev.fish.size);
        splash(boat.x, boat.y, 0.3);
        sfx.caught();
        if (entry.fresh) { sfx.newSpecies(); toast('New species recorded in your <b>Journal</b>!', 'gold'); }
        else if (entry.record) toast('A new size record for the <b>' + ev.fish.sp.name + '</b>!', 'good');
        floatText(boat.x, boat.y - 130, '+' + entry.value + ' ◉', '#ffd95a', 26);
        showCatchCard(entry);
        break;
      }
      default: break;
    }
  }
}

// ---------------------------------------------------------------- update

function endOfDay() {
  cutLine();
  hideCatchCard();
  openPanel('dayend');
  sfx.dayEnd();
}

function nextDay() {
  startNextDay();
  toast('Dawn of <b>Day ' + progress.day + '</b>. The fish are hungry.', 'gold');
}

function step(dt) {
  game.t += dt;
  const t = game.t, W = FG.W;
  updateScenery(dt, W);
  updateSeabed(dt, t, W);
  updateEffects(dt);
  if (game.frozen) return;

  if (!isPanelOpen()) {
    if (game.started && rig.mode !== 'caught') progress.dayTime += dt;
    const canRow = rig.mode === 'idle' || rig.mode === 'charging';
    updateBoat(dt, t, canRow ? (game.input.right ? 1 : 0) - (game.input.left ? 1 : 0) : 0, W);
    updateRig(dt, t, W, game.input);
    updateFishLife(dt, t, W);
    handleRigEvents();
    if (rig.mode === 'fight' && rig.tension >= TENSION_DANGER) sfx.strain();
    if (game.started && progress.dayTime >= DAY_SECONDS && rig.mode !== 'fight' && rig.mode !== 'landing' && rig.mode !== 'caught') endOfDay();
  } else {
    updateBoat(dt, t, 0, W);
  }
  setReeling(rig.reeling && !isPanelOpen(), rig.tension);

  // camera follows the lure down, but keeps the boat and sky in view while it can
  const deep = rig.mode === 'sinking' || rig.mode === 'bite' || rig.mode === 'fight';
  const target = deep ? FG.clamp(Math.min((rig.lure.y - 520) * 1.6, rig.lure.y - 360), 0, FG.WORLD_H - FG.VIEW_H) : 0;
  game.camY = FG.lerp(game.camY, target, Math.min(1, dt * 2.5));
}

// ---------------------------------------------------------------- draw

/** The hull below the waterline is seen faintly through the water; above it, in full. */
function drawBoatInWater(t, f) {
  const info = { crate: progress.dayLog.length, reeling: rig.reeling, reelAngle: rig.reelAngle };
  const x0 = boat.x - 130, x1 = boat.x + 130;
  const surfaceClip = (below) => {
    ctx.beginPath();
    ctx.moveTo(x0, FG.surfaceY(x0, t) + 1);
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, FG.surfaceY(x, t) + 1);
    ctx.lineTo(x1, below ? FG.WL + 200 : FG.WL - 400);
    ctx.lineTo(x0, below ? FG.WL + 200 : FG.WL - 400);
    ctx.closePath();
    ctx.clip();
  };
  ctx.save(); surfaceClip(true); ctx.globalAlpha = 0.38; drawBoat(ctx, t, f, rig.rod, info); ctx.restore();
  ctx.save(); surfaceClip(false); drawBoat(ctx, t, f, rig.rod, info); ctx.restore();
}

function drawBiteMark(t) {
  if (rig.mode !== 'bite') return;
  const x = rig.lure.x, y = rig.lure.y - 34 + Math.sin(t * 20) * 2;
  ctx.fillStyle = '#ffcf4a';
  ctx.strokeStyle = '#5a2a00';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a1a00';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y + 7);
  ctx.textAlign = 'left';
}

function drawLureTag() {
  if (rig.mode !== 'sinking') return;
  const m = FG.depthM(rig.lure.y);
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(230,245,255,0.8)';
  ctx.fillText(m.toFixed(0) + ' m', rig.lure.x + 10, rig.lure.y + 4);
}

function draw() {
  const t = game.t, W = FG.W, f = dayFraction();
  ctx.setTransform(game.dpr * game.scale, 0, 0, game.dpr * game.scale, 0, 0);
  ctx.clearRect(0, 0, W, FG.VIEW_H);
  const camY = game.camY;

  ctx.save();
  ctx.translate(0, -camY);
  if (camY < FG.WL + 40) { drawSky(ctx, W, t, f); drawLighthouseIsle(ctx, t, f); }
  drawWaterBody(ctx, W, t, f);
  drawReefBackdrop(ctx, W, camY);
  drawLightShafts(ctx, W, t, f);
  drawSeabed(ctx, W, t);
  drawParticles(ctx, t, camY);
  drawSchool(ctx, t, f, camY, rig.hooked);
  drawForegroundKelp(ctx, t);
  drawCaustics(ctx, W, t, f);
  drawSurface(ctx, W, t, f);
  if (rig.rod) {
    drawBoatInWater(t, f);
    drawFrontWater(ctx, W, t, f, boat.x - 112, boat.x + 112);
    if (rig.mode !== 'caught') {
      const tension = rig.mode === 'fight' ? rig.tension : rig.mode === 'flying' ? 0.8 : rig.mode === 'idle' || rig.mode === 'charging' ? 0.9 : 0.12;
      drawLine(ctx, rig.rod.tip, rig.lure, tension, t, rig.mode === 'fight' && rig.tension >= TENSION_DANGER);
      if (rig.mode !== 'fight' && rig.mode !== 'landing') drawLure(ctx, rig.lure, t, progress.gear.lure >= 2 ? progress.gear.lure - 1 : 0);
    }
  }
  drawEffects(ctx, t);
  drawBiteMark(t);
  drawLureTag();
  ctx.restore();

  drawDepthFog(ctx, W, FG.VIEW_H, camY, f);
  const night = 1 - daylight(f);
  if (night > 0.2) { ctx.fillStyle = 'rgba(14,18,52,' + ((night - 0.2) * 0.35).toFixed(3) + ')'; ctx.fillRect(0, 0, W, FG.VIEW_H); }

  if (rig.mode === 'charging' && rig.rod) {
    placeCastMeter((boat.x - boat.facing * 120) * game.scale, (boat.y - camY - 40) * game.scale);
  }
  updateHud();
}

// ---------------------------------------------------------------- boot

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}

function boot() {
  loadProgress();
  resize();
  window.addEventListener('resize', resize);
  bindInput();
  initHud();
  initPanels({ onNextDay: nextDay });
  updateRig(0, 0, FG.W, game.input);

  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) {
    game.started = true;
    document.getElementById('start-screen').classList.add('hide');
    stageShot(shot, {
      step: (dt) => step(dt),
      input: game.input,
      freeze: () => { game.frozen = true; },
      setCamera: (y) => { game.camY = y; },
    });
    draw();
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

boot();
