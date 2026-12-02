// Live Helm glow for the new tab concepts. Renders the 36-blob fit of the
// app-icon glow (glow-data.js): colour = bias + sum(w * exp(-d^2 / 2 sigma^2)).
// Blobs drift slowly and lean towards the cursor. Options let each concept
// give the glow a different job: saturation, brightness, drift, a mirrored
// "reflection", and a zoomed-in crop of the field.
//
//   mountGlow(canvas, { sat: 1, gain: 1, drift: 1, lean: 1, zoom: 1, ox: 0, oy: 0, mirror: false })
//
// It draws on a small CPU canvas, not WebGL (RAM council, item 14a): a WebGL
// context cost the GPU process about 68 MB that stayed for the tab's life,
// for a field this smooth. Each blob is a Gaussian, so it splits into an x
// factor and a y factor: one frame is 36 x (width + height) exps and a few
// multiply-adds per pixel, about a millisecond at MAX_W. CSS scales it up.

const MAX_W = 192;

// The new tab glow's fade, as its CSS mask-image used to draw it:
// radial-gradient(70% 100% at 50% 100%, #000 30%, rgb(0 0 0 / .5) 62%,
// transparent 100%). u and v run 0 to 1 across and down the canvas. It's in
// the pixels now because a CSS mask on a full-width layer kept an extra GPU
// surface alive (the speed chat measured about 30 MB).
window.glowMask = function glowMask(u, v) {
  const dx = (u - .5) / .7, dy = v - 1;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= .3) return 1;
  if (d <= .62) return 1 - .5 * (d - .3) / .32;
  if (d < 1) return .5 * (1 - d) / .38;
  return 0;
};

// CSS ease-in-out, cubic-bezier(.42, 0, .58, 1), for the breathing.
function easeInOut(x) {
  let t = x;
  for (let i = 0; i < 6; i++) {
    const bx = 3 * .42 * t * (1 - t) * (1 - t) + 3 * .58 * t * t * (1 - t) + t * t * t;
    const dbx = 3 * .42 * (1 - t) * (1 - 3 * t) + 3 * .58 * t * (2 - 3 * t) + 3 * t * t;
    if (Math.abs(dbx) < 1e-6) break;
    t = Math.min(1, Math.max(0, t - (bx - x) / dbx));
  }
  return 3 * t * t * (1 - t) + t * t * t;
}

// The breathing the new tab's CSS used to run on the whole layer
// (scaleY .94 to 1.06 from the bottom edge, 7 s each way, ease-in-out),
// drawn into the canvas instead: an infinite transform animation kept the
// full-width layer composited even while paused. `seconds` is awake time.
// It starts at 1, the middle of a swing, so it doesn't jump.
function breathScale(seconds) {
  if (seconds < 2) return 1;
  const p = (seconds - 2) / 7 + .5;
  const cycle = Math.floor(p);
  let f = p - cycle;
  if (cycle % 2) f = 1 - f;
  return .94 + .12 * easeInOut(f);
}

window.mountGlow = function mountGlow(canvas, options = {}) {
  // blurPx: a blur in CSS pixels, applied to every blob. tint: [r, g, b] to
  // multiply each pixel's luminance by, or null for the glow's own colours.
  // mask: fade the edges with glowMask. breathe: the slow vertical swell.
  // motion: Helm's Look > Motion (helm_motion.h). 'system' drifts and
  // breathes; 'subtle' and 'off' are still, like Reduce motion: the drift
  // sweeps, and Subtle keeps only fades.
  const o = { sat: 1, gain: 1, drift: 1, lean: 1, zoom: 1, ox: 0, oy: 0, mirror: false, scale: 0.6, blurPx: 0, tint: null, mask: false, breathe: false, motion: 'system', ...options };
  const spec = window.HELM_GLOW;
  const n = spec.centers.length;
  // Nothing is drawn until someone moves the pointer or types: until then the
  // canvas shows glow-poster.png (its CSS background), the same picture as
  // the first frame (utils/make_glow_poster.mjs).
  let ctx = null, img = null, ex = null, ey = null, ux = null, vy = null, mu = null, mv = null;
  const cx = new Float32Array(n), cy = new Float32Array(n), rowf = new Float32Array(n);
  const wr = Float32Array.from(spec.weights, w => w[0]);
  const wg = Float32Array.from(spec.weights, w => w[1]);
  const wb = Float32Array.from(spec.weights, w => w[2]);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const start = () => {
    if (!ctx) {
      // willReadFrequently keeps the canvas on the CPU, with no GPU context.
      ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      canvas.dataset.gl = 'on';
    }
    return true;
  };
  const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
  // Reduce motion, or Helm's Motion at Subtle or Off: the poster or the last
  // frame stays. Both can change while the page is open.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let still = reduced.matches || o.motion !== 'system';
  const restill = () => {
    still = reduced.matches || o.motion !== 'system';
    if (still) awakeUntil = 0;
  };
  reduced.addEventListener('change', restill);

  // The glow only moves while someone is here. It draws at up to 30 fps for
  // IDLE_MS after the last pointer, key or focus event, then stops on the
  // current frame (the drift is slow enough that the stop doesn't show) and
  // marks <html data-idle> so CSS can pause its own loops too. Hidden or
  // covered (o.active false) means no frames at all.
  const IDLE_MS = 5000, STEP_MS = 1000 / 30;
  let clock = 0, last = 0, drawn = 0, awakeUntil = 0, queued = false;
  const root = document.documentElement;
  // Nothing moves until someone interacts, so CSS loops start paused too.
  root.dataset.idle = '';

  const draw = () => {
    if (!ctx) return;
    const cw = Math.max(1, canvas.clientWidth), ch = Math.max(1, canvas.clientHeight);
    const w = Math.max(1, Math.min(MAX_W, Math.round(cw * o.scale)));
    const h = Math.max(1, Math.round(w * ch / cw));
    if (canvas.width !== w || canvas.height !== h || !img) {
      canvas.width = w; canvas.height = h;
      img = ctx.createImageData(w, h);
      ex = new Float32Array(n * w); ey = new Float32Array(n * h);
      ux = new Float32Array(w); vy = new Float32Array(h);
      mu = new Float32Array(w); mv = new Float32Array(h);
    }
    // Breathing scales the field and its fade from the bottom edge, as the
    // CSS transform did.
    const sy = o.breathe && !still && o.motion === 'system' ? breathScale(clock / 1000) : 1;
    for (let x = 0; x < w; x++) mu[x] = (x + .5) / w;
    for (let y = 0; y < h; y++) mv[y] = 1 - (1 - (y + .5) / h) / sy;
    // Field coordinates of each column and row (v = 0 at the top).
    for (let x = 0; x < w; x++) ux[x] = clamp01(((x + .5) / w - .5) / o.zoom + .5 + o.ox);
    for (let y = 0; y < h; y++) {
      let v = mv[y];
      if (o.mirror && v > .5) v = 1 - v;
      vy[y] = clamp01((v - .5) / o.zoom + .5 + o.oy);
    }
    // The blur widens each blob: a Gaussian blurred by a Gaussian is a wider,
    // lower one.
    const bx = o.blurPx / cw / o.zoom, by = o.blurPx / ch / o.zoom;
    const s2x = spec.sigma * spec.sigma + bx * bx, s2y = spec.sigma * spec.sigma + by * by;
    const amp = spec.sigma * spec.sigma / Math.sqrt(s2x * s2y);
    const ix = 1 / (2 * s2x), iy = 1 / (2 * s2y);
    const t = still ? 0 : clock / 1000, lean = still ? 0 : o.lean;
    for (let i = 0; i < n; i++) {
      let x = spec.centers[i][0], y = spec.centers[i][1];
      x += o.drift * 0.035 * Math.sin(t * (0.11 + 0.03 * (i % 5)) + i * 1.7);
      y += o.drift * 0.035 * Math.cos(t * (0.09 + 0.025 * (i % 3)) + i * 2.3);
      const tx = mouse.x - x, ty = mouse.y - y;
      const k = lean * 0.14 * Math.exp(-(tx * tx + ty * ty) * 6);
      cx[i] = x + tx * k; cy[i] = y + ty * k;
      for (let px = 0; px < w; px++) { const d = ux[px] - cx[i]; ex[i * w + px] = Math.exp(-d * d * ix); }
      for (let py = 0; py < h; py++) { const d = vy[py] - cy[i]; ey[i * h + py] = amp * Math.exp(-d * d * iy); }
    }
    const tint = o.tint, data = img.data, [b0, b1, b2] = spec.bias;
    let at = 0;
    for (let py = 0; py < h; py++) {
      for (let i = 0; i < n; i++) rowf[i] = ey[i * h + py];
      for (let px = 0; px < w; px++) {
        let r = b0, g = b1, b = b2;
        for (let i = 0; i < n; i++) {
          const f = ex[i * w + px] * rowf[i];
          r += wr[i] * f; g += wg[i] * f; b += wb[i] * f;
        }
        r = clamp01(r); g = clamp01(g); b = clamp01(b);
        let l = .2126 * r + .7152 * g + .0722 * b;
        r = (l + (r - l) * o.sat) * o.gain; g = (l + (g - l) * o.sat) * o.gain; b = (l + (b - l) * o.sat) * o.gain;
        // The window colour (newtab.js tintGlow): luminance times the accent.
        if (tint) { l = .2126 * r + .7152 * g + .0722 * b; r = l * tint[0]; g = l * tint[1]; b = l * tint[2]; }
        const dither = (Math.random() - .5) / 200;
        data[at] = clamp01(r + dither) * 255; data[at + 1] = clamp01(g + dither) * 255;
        data[at + 2] = clamp01(b + dither) * 255;
        // The fade gets the same half-step noise, so it doesn't band in dark mode.
        data[at + 3] = o.mask ? (mv[py] < 0 ? 0 : window.glowMask(mu[px], mv[py]) * 255 + dither * 200) : 255;
        at += 4;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const frame = (now) => {
    queued = false;
    if (document.hidden || o.active === false) return;
    // Time only runs while awake, so waking up continues the drift, no jump.
    clock += Math.min(now - (last || now), 100);
    last = now;
    if (now - drawn >= STEP_MS - 2) {
      drawn = now;
      mouse.x += (mouse.tx - mouse.x) * .1; mouse.y += (mouse.ty - mouse.y) * .1;
      draw();
    }
    if (!still && now < awakeUntil) { queued = true; requestAnimationFrame(frame); }
    else { last = 0; root.dataset.idle = ''; }
  };

  // `fromUser`: a real pointer, key, wheel, paste or drop. Only that starts
  // drawing; showing the page (or its autofocus) never does.
  const wake = (fromUser) => {
    if (still) return;
    if (!ctx && (fromUser !== true || !start())) return;
    awakeUntil = performance.now() + IDLE_MS;
    if (root.dataset.idle !== undefined) delete root.dataset.idle;
    if (!queued && !document.hidden && o.active !== false) { queued = true; requestAnimationFrame(frame); }
  };

  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height;
    wake(true);
  }, { passive: true });
  for (const type of ['keydown', 'pointerdown', 'wheel', 'helm-surge', 'helm-send']) {
    addEventListener(type, () => wake(true), { passive: true });
  }
  for (const type of ['focusin', 'resize', 'helm-keystroke']) addEventListener(type, () => wake(false), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(false); });
  return {
    // Reduce motion: the poster is the still frame; nothing is drawn.
    set(next) { Object.assign(o, next); restill(); if (o.active !== false) wake(false); },
  };
}
