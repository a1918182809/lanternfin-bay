/* Lanternfin Bay — shared helpers */
export const FG = {};

FG.WL = 250;          // world y of the calm water line
FG.WORLD_H = 1760;    // total world height (sky + water column)
FG.VIEW_H = 720;      // logical view height
FG.W = 1280;          // logical view width (recomputed on resize)
FG.PX_PER_M = 10;     // 10 world units = 1 metre

FG.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
FG.lerp = (a, b, t) => a + (b - a) * t;
FG.rand = (a, b) => a + Math.random() * (b - a);
FG.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
FG.smooth = (t) => t * t * (3 - 2 * t);
FG.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

const hexCache = {};
FG.hex = function (h) {
  if (hexCache[h]) return hexCache[h];
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return (hexCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
};
FG.mixArr = function (a, b, t) {
  const A = typeof a === 'string' ? FG.hex(a) : a;
  const B = typeof b === 'string' ? FG.hex(b) : b;
  return [FG.lerp(A[0], B[0], t), FG.lerp(A[1], B[1], t), FG.lerp(A[2], B[2], t)];
};
FG.css = (arr, a) =>
  'rgba(' + Math.round(arr[0]) + ',' + Math.round(arr[1]) + ',' + Math.round(arr[2]) + ',' + (a === undefined ? 1 : a) + ')';
FG.mix = (a, b, t, alpha) => FG.css(FG.mixArr(a, b, t), alpha);
FG.rgba = (h, a) => FG.css(FG.hex(h), a);

/** Interpolate a list of [t, '#hex'] keyframes. */
FG.keyColor = function (keys, t) {
  if (t <= keys[0][0]) return FG.hex(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const k0 = keys[i - 1], k1 = keys[i];
      return FG.mixArr(k0[1], k1[1], FG.smooth((t - k0[0]) / (k1[0] - k0[0])));
    }
  }
  return FG.hex(keys[keys.length - 1][1]);
};

/** Small deterministic RNG so the seabed layout is stable between frames. */
FG.seeded = function (seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

FG.fmtClock = function (minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
};

/** Wave height (world units) at x for time t — several layered swells. */
FG.wave = function (x, t) {
  return (
    Math.sin(x * 0.012 + t * 1.1) * 4.2 +
    Math.sin(x * 0.027 - t * 1.7) * 2.2 +
    Math.sin(x * 0.061 + t * 2.9) * 0.9
  );
};
FG.surfaceY = (x, t) => FG.WL + FG.wave(x, t);

/** Seabed profile: reef shelf on the left, a kelp-covered drop, then a wide abyssal plain. */
FG.floorY = function (x) {
  const u = FG.clamp(x / FG.W, 0, 1);
  const s = (v) => FG.smooth(FG.clamp(v, 0, 1));
  return (
    FG.WL + 170 + 200 * s(u / 0.3) + 950 * s((u - 0.28) / 0.32) + 120 * FG.clamp((u - 0.6) / 0.4, 0, 1) +
    Math.sin(x * 0.013) * 16 + Math.sin(x * 0.041 + 1.3) * 6
  );
};

FG.depthM = (y) => Math.max(0, (y - FG.WL) / FG.PX_PER_M);
FG.yAtDepth = (m) => FG.WL + m * FG.PX_PER_M;

FG.store = {
  load(key) {
    try { const s = window.localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  },
  save(key, v) {
    try { window.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
  },
};
