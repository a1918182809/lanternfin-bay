/* Lanternfin Bay — procedural fish painter */
import { FG } from './util.js';

const SHAPE_H = { fish: 0.38, deep: 0.6, round: 0.86, long: 0.2, angler: 0.72, eel: 0.11, ray: 0.3 };

function bodyPath(ctx, shape, hx, h) {
  ctx.beginPath();
  if (shape === 'long') {
    ctx.moveTo(hx * 1.05, h * 0.1);
    ctx.bezierCurveTo(hx * 0.7, -h * 1.05, -hx * 0.3, -h * 1.1, -hx * 0.8, -h * 0.35);
    ctx.lineTo(-hx * 0.8, h * 0.35);
    ctx.bezierCurveTo(-hx * 0.3, h * 1.1, hx * 0.7, h * 0.95, hx * 1.05, h * 0.1);
  } else if (shape === 'round') {
    ctx.moveTo(hx * 0.92, 0);
    ctx.bezierCurveTo(hx * 0.9, -h * 1.15, -hx * 0.55, -h * 1.15, -hx * 0.7, -h * 0.18);
    ctx.lineTo(-hx * 0.7, h * 0.18);
    ctx.bezierCurveTo(-hx * 0.55, h * 1.15, hx * 0.9, h * 1.15, hx * 0.92, 0);
  } else if (shape === 'angler') {
    ctx.moveTo(hx * 0.95, h * 0.15);
    ctx.bezierCurveTo(hx * 0.95, -h * 1.25, -hx * 0.45, -h * 1.1, -hx * 0.72, -h * 0.2);
    ctx.lineTo(-hx * 0.72, h * 0.22);
    ctx.bezierCurveTo(-hx * 0.4, h * 1.05, hx * 0.8, h * 1.1, hx * 0.95, h * 0.15);
  } else {
    ctx.moveTo(hx, 0);
    ctx.bezierCurveTo(hx * 0.8, -h * 1.08, -hx * 0.2, -h * 1.15, -hx * 0.72, -h * 0.24);
    ctx.lineTo(-hx * 0.72, h * 0.24);
    ctx.bezierCurveTo(-hx * 0.2, h * 1.1, hx * 0.8, h * 1.0, hx, 0);
  }
  ctx.closePath();
}

function tailPath(ctx, hx, th, w, L) {
  const bx = -hx * 0.68;
  ctx.beginPath();
  ctx.moveTo(bx + 4, 0);
  ctx.quadraticCurveTo(bx - L * 0.1, -th * 0.3 + w * 0.3, bx - L * 0.22, -th + w);
  ctx.quadraticCurveTo(bx - L * 0.13, w * 0.45, bx - L * 0.22, th + w);
  ctx.quadraticCurveTo(bx - L * 0.1, th * 0.3 + w * 0.3, bx + 4, 0);
  ctx.closePath();
}

function glowDot(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, FG.rgba(color, a));
  g.addColorStop(0.35, FG.rgba(color, a * 0.45));
  g.addColorStop(1, FG.rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function pattern(ctx, sp, hx, h, L, t) {
  const p = sp.pattern;
  const mk = sp.mark || sp.c1;
  if (p === 'bars') {
    ctx.fillStyle = FG.rgba(mk, 0.55);
    for (let i = 0; i < 7; i++) {
      const x = hx * 0.55 - i * hx * 0.2;
      ctx.beginPath();
      ctx.ellipse(x, -h * 0.15, hx * 0.05, h * 0.95, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'speck') {
    ctx.fillStyle = 'rgba(40,60,70,0.35)';
    const r = FG.seeded(sp.index * 97 + 3);
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc((r() - 0.45) * hx * 1.6, (r() - 0.7) * h * 1.1, Math.max(0.6, L * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(0.8, L * 0.02);
    ctx.beginPath(); ctx.moveTo(hx * 0.6, 0); ctx.lineTo(-hx * 0.7, 0); ctx.stroke();
  } else if (p === 'scales') {
    ctx.strokeStyle = FG.rgba('#5a2a10', 0.28);
    ctx.lineWidth = Math.max(0.6, L * 0.01);
    const s = Math.max(4, L * 0.075);
    for (let y = -h; y < h; y += s * 0.8) {
      for (let x = -hx; x < hx * 0.6; x += s) {
        const ox = (Math.round(y / (s * 0.8)) % 2) * s * 0.5;
        ctx.beginPath(); ctx.arc(x + ox, y, s * 0.55, -1.2, 1.2); ctx.stroke();
      }
    }
  } else if (p === 'spots') {
    ctx.fillStyle = FG.rgba(mk, 0.6);
    const r = FG.seeded(sp.index * 31 + 7);
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.arc((r() - 0.5) * hx * 2, (r() - 0.5) * h * 2, Math.max(0.8, L * (0.008 + r() * 0.014)), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'mottle') {
    const r = FG.seeded(sp.index * 53 + 11);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = FG.rgba(mk, 0.22 + r() * 0.25);
      ctx.beginPath();
      ctx.ellipse((r() - 0.5) * hx * 1.9, (r() - 0.6) * h * 1.6, L * (0.03 + r() * 0.05), L * (0.02 + r() * 0.04), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'rings') {
    ctx.strokeStyle = FG.rgba(mk, 0.45);
    ctx.lineWidth = Math.max(0.8, L * 0.012);
    const r = FG.seeded(sp.index * 13 + 5);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc((r() - 0.5) * hx * 1.2, (r() - 0.5) * h * 3, L * (0.02 + r() * 0.025), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (p === 'translucent') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, L * 0.012);
    ctx.beginPath(); ctx.moveTo(hx * 0.75, 0); ctx.lineTo(-hx * 0.75, 0); ctx.stroke();
    ctx.lineWidth = Math.max(0.5, L * 0.005);
    for (let i = 0; i < 16; i++) {
      const x = hx * 0.6 - i * hx * 0.085;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - hx * 0.05, -h * 0.7); ctx.moveTo(x, 0); ctx.lineTo(x - hx * 0.05, h * 0.7); ctx.stroke();
    }
  } else if (p === 'runes') {
    ctx.strokeStyle = FG.rgba(sp.glow, 0.55 + Math.sin(t * 2) * 0.2);
    ctx.lineWidth = Math.max(1, L * 0.012);
    const r = FG.seeded(77);
    for (let i = 0; i < 7; i++) {
      const x = hx * 0.45 - i * hx * 0.2, y = (r() - 0.5) * h * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.18); ctx.lineTo(x - hx * 0.06, y); ctx.lineTo(x, y + h * 0.18);
      if (r() > 0.5) { ctx.moveTo(x - hx * 0.03, y - h * 0.3); ctx.lineTo(x - hx * 0.03, y + h * 0.3); }
      ctx.stroke();
    }
    const r2 = FG.seeded(9);
    ctx.fillStyle = 'rgba(0,30,30,0.25)';
    for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc((r2() - 0.5) * hx * 1.8, (r2() - 0.5) * h * 1.8, L * 0.012, 0, 7); ctx.fill(); }
  }
}

function eye(ctx, x, y, r, big) {
  ctx.fillStyle = big ? '#fff6d8' : '#f6f2e4';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b0d12';
  ctx.beginPath(); ctx.arc(x + r * 0.15, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fill();
}

function drawEel(ctx, sp, L, t, o, sil) {
  const hx = L / 2, N = 26, th = L * SHAPE_H.eel, ph = o.phase || 0;
  const top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = hx - u * L;
    const yy = Math.sin(u * 7 - t * 6 + ph) * th * 0.9 * (0.25 + u);
    const w = th * (u < 0.1 ? 0.6 + u * 4 : 1 - Math.pow(u, 2.2) * 0.92);
    top.push([x, yy - w]); bot.push([x, yy + w]);
  }
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
  for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  if (sil) { ctx.fillStyle = sil; ctx.fill(); return; }
  const g = ctx.createLinearGradient(0, -th, 0, th);
  g.addColorStop(0, sp.c1); g.addColorStop(1, sp.c2);
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip(); pattern(ctx, sp, hx, th * 2, L, t);
  if (o.shade) { ctx.fillStyle = 'rgba(3,10,26,' + o.shade + ')'; ctx.fillRect(-hx - 5, -th * 6, L + 10, th * 12); }
  ctx.restore();
  // ribbon fin
  ctx.strokeStyle = FG.rgba(sp.fin, 0.8 * (1 - (o.shade || 0) * 0.6));
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.beginPath();
  for (let i = 3; i <= N; i++) { const p = top[i]; i === 3 ? ctx.moveTo(p[0], p[1] - 1.5) : ctx.lineTo(p[0], p[1] - 1.5); }
  ctx.stroke();
  eye(ctx, hx * 0.86, top[1][1] + th * 0.7, Math.max(1.4, L * 0.022));
}

function drawRay(ctx, sp, L, t, o, sil) {
  const hx = L / 2, flap = Math.sin(t * 3.2 + (o.phase || 0)) * L * 0.09;
  // tail
  ctx.strokeStyle = sil || sp.c1;
  ctx.lineWidth = Math.max(1, L * 0.018);
  ctx.beginPath(); ctx.moveTo(-hx * 0.3, 0);
  ctx.quadraticCurveTo(-hx * 0.8, Math.sin(t * 3) * 6, -hx * 1.25, Math.sin(t * 3 + 1) * 8); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx * 0.55, 0);
  ctx.quadraticCurveTo(hx * 0.3, -L * 0.12, -hx * 0.05, -L * 0.18 - flap);
  ctx.quadraticCurveTo(-hx * 0.25, -L * 0.06, -hx * 0.38, 0);
  ctx.quadraticCurveTo(-hx * 0.25, L * 0.07, -hx * 0.05, L * 0.16 + flap * 0.6);
  ctx.quadraticCurveTo(hx * 0.3, L * 0.1, hx * 0.55, 0);
  ctx.closePath();
  if (sil) { ctx.fillStyle = sil; ctx.fill(); return; }
  const g = ctx.createLinearGradient(0, -L * 0.2, 0, L * 0.2);
  g.addColorStop(0, FG.rgba(sp.c1, 0.92)); g.addColorStop(0.55, FG.rgba(sp.c2, 0.75)); g.addColorStop(1, FG.rgba(sp.c1, 0.8));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip(); pattern(ctx, sp, hx * 0.5, L * 0.08, L, t);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(hx * 0.2, 0); ctx.lineTo(-hx * 0.05 - i * 3, -L * 0.18 - flap + i * 6); ctx.stroke(); }
  if (o.shade) { ctx.fillStyle = 'rgba(3,10,26,' + o.shade + ')'; ctx.fillRect(-hx, -L, L * 2, L * 2); }
  ctx.restore();
  eye(ctx, hx * 0.35, -L * 0.03, Math.max(1.3, L * 0.018));
}

/**
 * Draw one fish. Faces +x before transforms.
 * o: { angle, phase, shade (0..1 darkness), silhouette (color), alpha, wagSpeed, glow (0..1), mouthOpen }
 */
FG.drawFish = function (ctx, sp, x, y, L, dir, t, o) {
  o = o || {};
  const sil = o.silhouette || null;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir < 0 ? -1 : 1, 1);
  ctx.rotate(o.angle || 0);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;

  if (sp.shape === 'eel') { drawEel(ctx, sp, L, t, o, sil); ctx.restore(); return; }
  if (sp.shape === 'ray') { drawRay(ctx, sp, L, t, o, sil); ctx.restore(); return; }

  const hx = L / 2;
  const h = (L * SHAPE_H[sp.shape]) / 2;
  const w = Math.sin(t * (o.wagSpeed || 7) + (o.phase || 0)) * h * 0.38;
  const th = Math.max(h * 0.95, L * 0.16);
  const translucent = sp.pattern === 'translucent';
  const finCol = sil || FG.rgba(sp.fin, translucent ? 0.45 : 0.88);

  // tail
  ctx.fillStyle = finCol;
  tailPath(ctx, hx, th, w, L);
  ctx.fill();
  if (!sil) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.8;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-hx * 0.7, 0); ctx.lineTo(-hx * 0.7 - L * 0.19, i * th * 0.4 + w * 0.9); ctx.stroke();
    }
  }
  // dorsal & anal fins
  ctx.fillStyle = finCol;
  ctx.beginPath();
  const dh = sp.shape === 'long' ? 1.9 : sp.shape === 'round' ? 1.45 : 1.6;
  ctx.moveTo(hx * 0.35, -h * 0.82);
  ctx.quadraticCurveTo(-hx * 0.05, -h * dh - Math.abs(w) * 0.3, -hx * 0.55, -h * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx * 0.02, h * 0.85);
  ctx.quadraticCurveTo(-hx * 0.25, h * (dh - 0.2), -hx * 0.55, h * 0.45);
  ctx.closePath(); ctx.fill();
  if (sp.shape === 'round') {
    ctx.beginPath(); ctx.moveTo(hx * 0.1, -h * 0.95); ctx.quadraticCurveTo(-hx * 0.2, -h * 2.2, -hx * 0.4, -h * 0.75); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx * 0.1, h * 0.95); ctx.quadraticCurveTo(-hx * 0.2, h * 2.2, -hx * 0.4, h * 0.75); ctx.fill();
  }

  // body
  bodyPath(ctx, sp.shape, hx, h);
  if (sil) {
    ctx.fillStyle = sil; ctx.fill();
    ctx.restore(); return;
  }
  const g = ctx.createLinearGradient(0, -h, 0, h);
  g.addColorStop(0, FG.rgba(sp.c1, translucent ? 0.55 : 1));
  g.addColorStop(0.55, FG.mix(sp.c1, sp.c2, 0.7, translucent ? 0.45 : 1));
  g.addColorStop(1, FG.rgba(sp.c2, translucent ? 0.5 : 1));
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  pattern(ctx, sp, hx, h, L, o.t2 || t);
  // belly sheen + back shadow
  const sh = ctx.createLinearGradient(0, -h, 0, h);
  sh.addColorStop(0, 'rgba(0,0,0,0.25)');
  sh.addColorStop(0.4, 'rgba(255,255,255,0.0)');
  sh.addColorStop(0.62, 'rgba(255,255,255,0.22)');
  sh.addColorStop(1, 'rgba(0,0,0,0.1)');
  ctx.fillStyle = sh;
  ctx.fillRect(-hx * 1.2, -h * 1.3, L * 1.2, h * 2.6);
  // gill arc
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(0.7, L * 0.012);
  ctx.beginPath(); ctx.arc(hx * 0.62, 0, h * 0.75, 2.2, 4.1, false); ctx.stroke();
  if (o.shade) { ctx.fillStyle = 'rgba(3,10,26,' + o.shade + ')'; ctx.fillRect(-hx * 1.2, -h * 1.3, L * 1.3, h * 2.6); }
  ctx.restore();

  // rim light
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.18 * (1 - (o.shade || 0))) + ')';
  ctx.lineWidth = 1;
  bodyPath(ctx, sp.shape, hx, h);
  ctx.stroke();

  // pectoral fin
  ctx.fillStyle = FG.rgba(sp.fin, 0.75);
  ctx.save();
  ctx.translate(hx * 0.38, h * 0.25);
  ctx.rotate(0.5 + Math.sin(t * 9 + (o.phase || 0)) * 0.35);
  ctx.beginPath(); ctx.ellipse(-L * 0.05, 0, L * 0.075, L * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // mouth / jaw
  if (sp.shape === 'angler') {
    ctx.fillStyle = '#12070b';
    ctx.beginPath();
    ctx.moveTo(hx * 0.95, h * 0.05);
    ctx.quadraticCurveTo(hx * 0.55, h * 0.55, hx * 0.2, h * 0.2);
    ctx.quadraticCurveTo(hx * 0.55, h * 0.25, hx * 0.95, h * 0.05);
    ctx.fill();
    ctx.fillStyle = '#f2efe2';
    for (let i = 0; i < 6; i++) {
      const tx = hx * 0.88 - i * hx * 0.11;
      ctx.beginPath(); ctx.moveTo(tx, h * 0.1); ctx.lineTo(tx - hx * 0.03, h * 0.33); ctx.lineTo(tx - hx * 0.06, h * 0.12); ctx.fill();
    }
    // illicium
    ctx.strokeStyle = FG.rgba(sp.fin, 1);
    ctx.lineWidth = Math.max(1, L * 0.02);
    const bx = hx * 1.1 + Math.sin(t * 2) * 3, by = -h * 1.45 + Math.cos(t * 2.4) * 3;
    ctx.beginPath(); ctx.moveTo(hx * 0.35, -h * 0.9); ctx.quadraticCurveTo(hx * 0.8, -h * 1.9, bx, by); ctx.stroke();
    ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.arc(bx, by, Math.max(2, L * 0.04), 0, Math.PI * 2); ctx.fill();
    o._bulb = [bx, by];
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(0.7, L * 0.012);
    ctx.beginPath(); ctx.moveTo(hx * (sp.shape === 'long' ? 1.02 : 0.98), h * 0.08); ctx.lineTo(hx * 0.8, h * 0.2); ctx.stroke();
  }

  const er = Math.max(1.6, L * (sp.shape === 'round' ? 0.06 : sp.shape === 'angler' ? 0.04 : 0.048));
  eye(ctx, hx * (sp.shape === 'long' ? 0.72 : 0.6), -h * (sp.shape === 'angler' ? 0.45 : 0.2), er, sp.shape === 'round');

  // bioluminescence
  if (sp.glow) {
    ctx.globalCompositeOperation = 'lighter';
    const gl = (o.glow === undefined ? 1 : o.glow) * (0.75 + Math.sin(t * 2.3 + (o.phase || 0)) * 0.25);
    if (sp.pattern === 'glowdots') {
      for (let i = 0; i < 7; i++) glowDot(ctx, hx * 0.45 - i * hx * 0.17, h * 0.32, L * 0.07, sp.glow, 0.9 * gl);
    } else if (sp.pattern === 'glowline') {
      for (let i = 0; i < 14; i++) glowDot(ctx, hx * 0.7 - i * hx * 0.105, Math.sin(i * 0.7) * h * 0.1, L * 0.05, sp.glow, 0.7 * gl);
    } else if (sp.shape === 'angler' && o._bulb) {
      glowDot(ctx, o._bulb[0], o._bulb[1], L * 0.5, sp.glow, 0.9 * gl);
      glowDot(ctx, o._bulb[0], o._bulb[1], L * 0.14, '#fff2c0', 1 * gl);
    } else if (sp.pattern === 'runes') {
      glowDot(ctx, 0, 0, L * 0.55, sp.glow, 0.22 * gl);
    } else {
      glowDot(ctx, 0, 0, L * 0.6, sp.glow, 0.18 * gl);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
};

/** Render a centred portrait into a small canvas (used by Journal and catch card). */
FG.fishPortrait = function (canvas, sp, silhouette, t) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || canvas.width, ch = canvas.clientHeight || canvas.height;
  canvas.width = cw * dpr; canvas.height = ch * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  const extra = sp.shape === 'ray' ? 1.5 : sp.shape === 'angler' ? 1.35 : 1.3;
  const hRatio = (SHAPE_H[sp.shape] || 0.4) * 1.9 + 0.12;
  const L = Math.min((cw * 0.92) / extra, (ch * 0.86) / Math.max(0.42, hRatio));
  FG.drawFish(ctx, sp, cw / 2 + L * 0.08, ch / 2 + (sp.shape === 'angler' ? L * 0.1 : 0), L, 1, t || 0.6, {
    silhouette: silhouette ? 'rgba(14,26,38,0.82)' : null, phase: 0.4, wagSpeed: 0,
  });
};
