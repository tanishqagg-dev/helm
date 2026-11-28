// motion.js: Helm's motion system. No dependencies.
//
// Springs are the source of truth. Each named spring compiles to:
//   1. a CSS linear() easing plus a duration, for WAAPI and CSS transitions
//      (these run on the compositor),
//   2. a best-fit cubic-bezier plus a duration, for Chromium's gfx::Tween and
//      views animations (see MOTION.md),
//   3. an analytic integrator (SpringValue) for moves that get retargeted
//      mid-flight and must keep their velocity: the hover pill and the PiP toss.
//
// Rules: animate only transform, opacity, filter and clip-path. will-change is
// set when an animation starts and cleared when it ends. With reduced motion,
// every helper drops movement and keeps a short opacity crossfade.

const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
export const REDUCED = hasDOM && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ tokens
// stiffness k (N/m), damping c (N·s/m), mass m (kg). ζ = c / 2√(km).
export const SPRINGS = {
  snap:   { stiffness: 700, damping: 50, mass: 1 }, // ζ 0.94, 95% in 164 ms: hover pill, press release, row/tab FLIP
  glide:  { stiffness: 420, damping: 40, mass: 1 }, // ζ 0.98, 95% in 223 ms: panes, split, sidebar, agent panel
  pop:    { stiffness: 520, damping: 37, mass: 1 }, // ζ 0.81, 95% in 152 ms, 1.3% overshoot: ⌘E, popovers, toasts, steps
  toss:   { stiffness: 340, damping: 32, mass: 1 }, // ζ 0.87, 95% in 206 ms: PiP corner snap, carries release velocity
  bounce: { stiffness: 560, damping: 27, mass: 1 }, // ζ 0.57, 11% overshoot: favicon and check-mark bounce-in only
};
export const EASE = {
  outQuint: 'cubic-bezier(0.22, 1, 0.36, 1)',   // crossfades, colour, opacity
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',     // blooms, glows
  exit: 'cubic-bezier(0.4, 0, 1, 1)',           // exits: 75% of the enter time, accelerating away
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',      // ghost cursor travel, page scrolls
};
export const DUR = { press: 90, fast: 150, base: 220, slow: 360 };

// ------------------------------------------------------------------ spring math
// Damped harmonic oscillator, analytic. x0 is the displacement from the target,
// v0 the velocity (same units per second). Returns [x(t), v(t)], t in seconds.
export function springAt({ stiffness: k, damping: c, mass: m = 1 }, t, x0 = 1, v0 = 0) {
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
  if (z < 0.9999) {
    const wd = w0 * Math.sqrt(1 - z * z), e = Math.exp(-z * w0 * t), B = (v0 + z * w0 * x0) / wd;
    const cos = Math.cos(wd * t), sin = Math.sin(wd * t);
    return [e * (x0 * cos + B * sin), e * ((B * wd - z * w0 * x0) * cos - (x0 * wd + z * w0 * B) * sin)];
  }
  if (z <= 1.0001) { const e = Math.exp(-w0 * t), B = v0 + w0 * x0; return [e * (x0 + B * t), e * (B - w0 * (x0 + B * t))]; }
  const s = w0 * Math.sqrt(z * z - 1), r1 = -z * w0 + s, r2 = -z * w0 - s;
  const A = (v0 - r2 * x0) / (r1 - r2), B = x0 - A, e1 = Math.exp(r1 * t), e2 = Math.exp(r2 * t);
  return [A * e1 + B * e2, A * r1 * e1 + B * r2 * e2];
}
export const zeta = ({ stiffness: k, damping: c, mass: m = 1 }) => c / (2 * Math.sqrt(k * m));

// Progress 0→1 for a unit move. `velocity` is the initial speed in "moves per second".
export const progressAt = (spring, t, velocity = 0) => 1 - springAt(spring, t, 1, -velocity)[0];

// Time (ms) until the move stays within `eps` of the target (default 0.1% of the distance).
export function settleTime(spring, velocity = 0, eps = 0.001) {
  let last = 0;
  for (let ms = 0; ms <= 4000; ms += 1) {
    const [x, v] = springAt(spring, ms / 1000, 1, -velocity);
    if (Math.abs(x) > eps || Math.abs(v) > eps * 40) last = ms;
  }
  return Math.max(1, last + 1);
}

// Ramer–Douglas–Peucker, to keep linear() strings short without losing shape.
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]]; let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], d = Math.abs(p[1] - (a[1] + (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0] || 1)));
    if (d > max) { max = d; idx = i; }
  }
  if (max <= tol) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)];
}

const easingCache = new Map();
// → { easing: 'linear(...)', duration: ms, points }
export function springEasing(spring, velocity = 0) {
  const key = `${spring.stiffness}/${spring.damping}/${spring.mass ?? 1}/${velocity.toFixed(2)}`;
  if (easingCache.has(key)) return easingCache.get(key);
  const duration = settleTime(spring, velocity), n = 90, pts = [];
  for (let i = 0; i <= n; i++) { const f = i / n; pts.push([f, progressAt(spring, (f * duration) / 1000, velocity)]); }
  pts[n][1] = 1;
  const keep = simplify(pts, 0.0015);
  const easing = `linear(${keep.map(([f, p], i) => (i === 0 || i === keep.length - 1) ? p.toFixed(4).replace(/\.?0+$/, '') || '0' : `${p.toFixed(4)} ${(f * 100).toFixed(2)}%`).join(', ')})`;
  const out = { easing, duration: Math.round(duration), points: keep.length };
  easingCache.set(key, out);
  return out;
}

// Best-fit cubic-bezier for a spring (for gfx::Tween / native). Nelder–Mead on
// x1,y1,x2,y2, least squares against the spring's progress curve.
function bezierY(x1, y1, x2, y2, x) {
  // solve bx(s) = x by bisection + Newton, then return by(s)
  const bx = (s) => 3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s * s * (1 - s) + s ** 3;
  const by = (s) => 3 * y1 * s * (1 - s) ** 2 + 3 * y2 * s * s * (1 - s) + s ** 3;
  let lo = 0, hi = 1, s = x;
  for (let i = 0; i < 40; i++) { const v = bx(s) - x; if (Math.abs(v) < 1e-6) break; if (v > 0) hi = s; else lo = s; s = (lo + hi) / 2; }
  return by(s);
}
export function fitBezier(spring, velocity = 0) {
  const T = settleTime(spring, velocity), N = 120, xs = [...Array(N + 1)].map((_, i) => i / N);
  const target = xs.map((x) => progressAt(spring, (x * T) / 1000, velocity));
  const err = ([x1, y1, x2, y2]) => {
    if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) return 1e9;
    let e = 0; for (let i = 0; i <= N; i++) { const d = bezierY(x1, y1, x2, y2, xs[i]) - target[i]; e += d * d; } return e / (N + 1);
  };
  // Nelder–Mead
  let simplex = [[0.2, 0.6, 0.3, 1], [0.1, 0.9, 0.2, 1], [0.3, 0.8, 0.1, 1.02], [0.15, 1, 0.4, 1], [0.25, 0.7, 0.25, 0.95]].map((p) => [p, err(p)]);
  for (let it = 0; it < 900; it++) {
    simplex.sort((a, b) => a[1] - b[1]);
    const c = [0, 1, 2, 3].map((j) => simplex.slice(0, 4).reduce((s, [p]) => s + p[j], 0) / 4);
    const worst = simplex[4][0], refl = c.map((v, j) => v + (v - worst[j])), fr = err(refl);
    if (fr < simplex[0][1]) { const exp = c.map((v, j) => v + 2 * (v - worst[j])), fe = err(exp); simplex[4] = fe < fr ? [exp, fe] : [refl, fr]; }
    else if (fr < simplex[3][1]) simplex[4] = [refl, fr];
    else { const con = c.map((v, j) => v + 0.5 * (worst[j] - v)), fc = err(con);
      if (fc < simplex[4][1]) simplex[4] = [con, fc];
      else simplex = simplex.map(([p], i) => (i === 0 ? simplex[0] : [p.map((v, j) => simplex[0][0][j] + 0.5 * (v - simplex[0][0][j])), 0])).map(([p, e], i) => [p, i ? err(p) : e]); }
  }
  simplex.sort((a, b) => a[1] - b[1]);
  const [x1, y1, x2, y2] = simplex[0][0].map((v) => +v.toFixed(3));
  let maxErr = 0; for (let i = 0; i <= N; i++) maxErr = Math.max(maxErr, Math.abs(bezierY(x1, y1, x2, y2, xs[i]) - target[i]));
  return { bezier: [x1, y1, x2, y2], duration: T, maxError: +maxErr.toFixed(4) };
}

// Overshoot as a fraction of the move (0 for ζ ≥ 1).
export function overshoot(spring) { let min = 0; for (let ms = 0; ms < 1500; ms++) min = Math.min(min, springAt(spring, ms / 1000)[0]); return -min; }

// ------------------------------------------------------------------ CSS hooks
// Publishes --spring-<name> (linear()) and --spring-<name>-d (ms) on :root so
// CSS transitions can use the same springs as JS.
export function installCSSVars(root = hasDOM ? document.documentElement : null) {
  if (!root) return;
  for (const [name, s] of Object.entries(SPRINGS)) {
    const { easing, duration } = springEasing(s);
    root.style.setProperty(`--spring-${name}`, easing);
    root.style.setProperty(`--spring-${name}-d`, `${duration}ms`);
  }
}

// ------------------------------------------------------------------ WAAPI
const willChangeOf = (kf) => {
  const props = new Set(); for (const f of kf) for (const k of Object.keys(f)) if (!['offset', 'easing', 'composite'].includes(k)) props.add(k === 'transformOrigin' ? 'transform' : k);
  return [...props].join(', ');
};
function reduceFrames(kf) {
  if (!kf.some((f) => 'opacity' in f)) return null;
  return kf.map((f) => ({ opacity: f.opacity ?? 1, ...(f.offset != null ? { offset: f.offset } : {}) }));
}
// animate(el, keyframes, { spring, velocity, duration, easing, delay, fill })
// Default fill is 'backwards' so a delayed enter holds its first frame and the
// element falls back to its CSS state at the end (the CSS state is the truth).
export function animate(el, keyframes, o = {}) {
  if (!el) return null;
  let { spring, velocity = 0, duration = DUR.base, easing = EASE.outQuint, delay = 0, fill = 'backwards', iterations = 1, direction = 'normal' } = o;
  if (spring) ({ easing, duration } = springEasing(spring, velocity));
  if (REDUCED && !o.keep) {
    const r = reduceFrames(keyframes);
    if (!r) return null;
    keyframes = r; duration = Math.min(duration, 160); easing = 'ease-out'; delay = Math.min(delay, 40);
  }
  const wc = willChangeOf(keyframes);
  el.style.willChange = wc;
  const a = el.animate(keyframes, { duration, easing, delay, fill, iterations, direction });
  const clear = () => { if (!el.getAnimations().some((x) => x !== a && x.playState === 'running')) el.style.willChange = ''; };
  a.finished.then(clear, clear);
  return a;
}
export const cancelAnims = (el, prop = 'transform') => el?.getAnimations().forEach((a) => {
  const kf = a.effect?.getKeyframes?.() || []; if (!prop || kf.some((f) => prop in f)) a.cancel();
});
// Sample a spring into explicit keyframes (for counter-transforms that are not
// linear in progress, e.g. FLIP scale correction).
export function sampleSpring(spring, fn, n = 28) {
  const T = settleTime(spring);
  return { duration: T, frames: [...Array(n + 1)].map((_, i) => ({ offset: i / n, ...fn(i === n ? 1 : progressAt(spring, (i / n) * T / 1000)) })) };
}

// ------------------------------------------------------------------ FLIP
// capture(root, sel): snapshot rects (and nodes) of keyed elements.
// play(snap, { spring, enter(el, i), exit(ghost, i) }): after the DOM changes,
// moved elements slide from where they were, new ones enter, and removed ones
// leave as ghosts at their old place.
export function capture(root, sel = '[data-key]', key = 'key') {
  const items = new Map();
  for (const el of root.querySelectorAll(sel)) { const k = el.dataset[key]; if (k && !el.classList.contains('ghost-out')) items.set(k, { el, r: el.getBoundingClientRect() }); }
  return { root, sel, key, items, rr: root.getBoundingClientRect(), st: root.scrollTop, sl: root.scrollLeft };
}
export function play(snap, { spring = SPRINGS.snap, enter, exit, axis = 'xy' } = {}) {
  const now = new Map();
  for (const el of snap.root.querySelectorAll(snap.sel)) { const k = el.dataset[snap.key]; if (k && !el.classList.contains('ghost-out')) now.set(k, el); }
  const rr = snap.root.getBoundingClientRect(); let ni = 0, xi = 0;
  const moves = [];
  for (const [k, el] of now) {
    const old = snap.items.get(k);
    if (!old) { if (enter) enter(el, ni++); continue; }
    if (old.el === el) cancelAnims(el);
    const r = el.getBoundingClientRect();
    const dx = axis.includes('x') ? old.r.left - r.left : 0;
    const dy = axis.includes('y') ? old.r.top - r.top : 0;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) moves.push([el, dx, dy]);
  }
  for (const [el, dx, dy] of moves) animate(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { spring });
  if (exit) for (const [k, { el, r }] of snap.items) {
    if (now.has(k) || el.isConnected) continue;
    const g = el; g.classList.add('ghost-out'); g.removeAttribute('data-' + snap.key);
    Object.assign(g.style, { position: 'absolute', left: r.left - rr.left + snap.root.scrollLeft + 'px', top: r.top - rr.top + snap.root.scrollTop + 'px',
      width: r.width + 'px', height: r.height + 'px', margin: '0', pointerEvents: 'none', zIndex: 2 });
    snap.root.append(g);
    const a = exit(g, xi++);
    if (a?.finished) a.finished.then(() => g.remove(), () => g.remove()); else g.remove();
  }
}

// morph(box, from, to, contents): the box glides from its old rect to its new
// one (translate + scale on the compositor). Each content element is
// counter-scaled so it stays width-fitted instead of squashing, which is how a
// page reflowed to the new width looks. Corner radii stretch with the box while
// it moves; the native version should animate the clip rect instead (MOTION.md).
export function morph(box, from, to, contents = [], { spring = SPRINGS.glide, delay = 0, fit = 'width' } = {}) {
  const sx = from.width / to.width, sy = from.height / to.height, dx = from.left - to.left, dy = from.top - to.top;
  if (!(sx > 0 && sy > 0 && isFinite(sx) && isFinite(sy))) return null;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.002 && Math.abs(sy - 1) < 0.002) return null;
  if (REDUCED) return animate(box, [{ opacity: 0.6 }, { opacity: 1 }], { duration: 160 });
  cancelAnims(box);
  box.style.transformOrigin = '0 0';
  const a = animate(box, [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }], { spring, delay });
  // fit 'width': content scales with the box width (a page capture reflowed to the new width);
  // fit 'none': content keeps its own size (fixed layouts such as the new tab page). May be a function per element.
  const sampled = {};
  const framesFor = (mode) => (sampled[mode] ||= sampleSpring(spring, (p) => {
    const cx = sx + (1 - sx) * p, cy = sy + (1 - sy) * p;
    return { transform: mode === 'width' ? `scale(1, ${cx / cy})` : `scale(${1 / cx}, ${1 / cy})` };
  }));
  for (const c of contents) {
    const { duration, frames } = framesFor(typeof fit === 'function' ? fit(c) : fit);
    cancelAnims(c); c.style.transformOrigin = '0 0';
    animate(c, frames, { duration, easing: 'linear', delay });
  }
  return a;
}

// ------------------------------------------------------------------ ticker + SpringValue
const tasks = new Set(); let rafId = 0;
function frame(now) { rafId = 0; for (const fn of [...tasks]) if (!fn(now)) tasks.delete(fn); if (tasks.size) rafId = requestAnimationFrame(frame); }
export function tick(fn) { tasks.add(fn); if (!rafId && hasDOM) rafId = requestAnimationFrame(frame); }

export class SpringValue {
  constructor(value, spring = SPRINGS.snap) { this.cfg = spring; this.to = value; this.d0 = 0; this.v0 = 0; this.t0 = 0; this.done = true; }
  read(t) {
    if (this.done) return [this.to, 0];
    const [x, v] = springAt(this.cfg, Math.max(0, t - this.t0) / 1000, this.d0, this.v0);
    if (Math.abs(x) < 0.02 && Math.abs(v) < 0.6) { this.done = true; return [this.to, 0]; }
    return [this.to + x, v];
  }
  set(to, t, { jump = false, velocity } = {}) {
    if (jump || REDUCED) { this.to = to; this.done = true; return; }
    const [cur, v] = this.read(t);
    this.to = to; this.d0 = cur - to; this.v0 = velocity ?? v; this.t0 = t;
    this.done = Math.abs(this.d0) < 0.02 && Math.abs(this.v0) < 0.6;
  }
}

// ------------------------------------------------------------------ hover pill
// One shared highlight per list. The selection pill sits under the selected
// item; the hover pill follows the pointer and springs between items, then
// fades into the selection when the pointer leaves. Each pill is three opaque
// layers (two caps and a middle that only scales on X), so position and width
// both move with transforms and the radius never stretches.
const rectIn = (el, root) => {
  let x = 0, y = 0, n = el;
  while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; const p = n.offsetParent; if (!p) return null; n = p; }
  return n === root ? { x, y, w: el.offsetWidth, h: el.offsetHeight } : null;
};
class PillShape {
  constructor(layer, cls, spring) {
    this.el = document.createElement('div'); this.el.className = `pill ${cls}`;
    this.el.innerHTML = '<i class="pl"></i><i class="pm"></i><i class="pr"></i>';
    [this.l, this.m, this.r] = this.el.children;
    layer.append(this.el);
    this.x = new SpringValue(0, spring); this.y = new SpringValue(0, spring); this.w = new SpringValue(0, spring);
    this.h = 0; this.rad = 0; this.shown = false; this.target = null;
  }
  place(rect, now, jump) {
    if (!rect) return;
    if (rect.h !== this.h) {
      this.h = rect.h; this.rad = Math.min(this.radius, rect.h / 2);
      for (const p of [this.l, this.m, this.r]) p.style.height = rect.h + 'px';
      this.l.style.width = this.r.style.width = this.rad * 2 + 'px';
      this.l.style.borderRadius = this.r.style.borderRadius = this.rad + 'px';
    }
    this.x.set(rect.x, now, { jump }); this.y.set(rect.y, now, { jump }); this.w.set(rect.w, now, { jump });
    if (!this.moving && !(this.x.done && this.y.done && this.w.done)) { this.moving = true; for (const p of [this.l, this.m, this.r]) p.style.willChange = 'transform'; }
  }
  draw(now) {
    const [x] = this.x.read(now), [y] = this.y.read(now), [w] = this.w.read(now), r = this.rad;
    this.l.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.m.style.transform = `translate3d(${x + r}px, ${y}px, 0) scaleX(${Math.max(0, w - 2 * r) / 100})`;
    this.r.style.transform = `translate3d(${x + w - 2 * r}px, ${y}px, 0)`;
    const live = !(this.x.done && this.y.done && this.w.done);
    if (!live && this.moving) { this.moving = false; for (const p of [this.l, this.m, this.r]) p.style.willChange = ''; }
    return live;
  }
  show(on) { if (on !== this.shown) { this.shown = on; this.el.classList.toggle('on', on); } }
}
export class HoverPill {
  // root: positioned container (scrolls with its content).
  // items: selector for hoverable items; selected: selector for the selected one.
  constructor(root, { items, selected, hover = true, spring = SPRINGS.snap, follow = 'pointer', key = 'key' } = {}) {
    this.root = root; this.itemsSel = items; this.selSel = selected; this.key = key;
    this.layer = document.createElement('div'); this.layer.className = 'pill-layer'; this.layer.setAttribute('aria-hidden', 'true');
    root.prepend(this.layer);
    const radius = parseFloat(getComputedStyle(root).getPropertyValue('--pill-r')) || 12;
    this.sel = new PillShape(this.layer, 'sel', spring); this.sel.radius = radius;
    this.hov = hover ? new PillShape(this.layer, 'hov', spring) : null; if (this.hov) this.hov.radius = radius;
    this.hoverKey = null; this.leftAt = 0;
    if (hover) {
      root.addEventListener('pointerover', (e) => { const it = e.target.closest(this.itemsSel); if (it && root.contains(it)) this.hoverTo(it); });
      root.addEventListener('pointerleave', () => this.leave());
    }
  }
  run() {
    const step = (now) => { const a = this.sel.draw(now); const b = this.hov ? this.hov.draw(now) : false; return a || b; };
    if (step(performance.now())) tick(step);
  }
  hoverTo(it) {
    if (!this.hov) return;
    const rect = rectIn(it, this.root); if (!rect) return;
    const now = performance.now(), fresh = !this.hov.shown && now - this.leftAt > 260;
    this.hoverKey = it.dataset[this.key] || null;
    this.hov.place(rect, now, fresh);
    this.hov.show(true); this.run();
  }
  leave() {
    if (!this.hov) return;
    this.leftAt = performance.now(); this.hoverKey = null;
    const s = this.root.querySelector(this.selSel); const rect = s && rectIn(s, this.root);
    if (rect) this.hov.place(rect, this.leftAt, false);
    this.hov.show(false); this.run();
  }
  // Call after every re-render: re-measures the selected and hovered items.
  sync({ jump = false } = {}) {
    const now = performance.now();
    const s = this.selSel && this.root.querySelector(this.selSel);
    const rect = s && rectIn(s, this.root);
    if (rect) { this.sel.place(rect, now, jump || !this.sel.shown); this.sel.show(true); } else this.sel.show(false);
    if (this.hov && this.hoverKey) {
      const h = this.root.querySelector(`[data-${this.key}="${CSS.escape(this.hoverKey)}"]`);
      const hr = h && rectIn(h, this.root); if (hr) this.hov.place(hr, now, false); else { this.hov.show(false); this.hoverKey = null; }
    }
    this.run();
  }
  select(el, { jump = false } = {}) { const r = el && rectIn(el, this.root); if (!r) return; this.sel.place(r, performance.now(), jump || !this.sel.shown); this.sel.show(true); this.run(); }
}

// ------------------------------------------------------------------ magnetic + press
// Magnetic hover nudges small round controls toward the cursor (CSS `translate`,
// so it composes with the press `scale`). Press-squish is pure CSS (styles.css).
export function magnetic(root = document, sel = '.mag', { pull = 0.18, max = 3 } = {}) {
  if (REDUCED || !hasDOM) return;
  let cur = null;
  const reset = (el) => { el.style.translate = ''; };
  root.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.(sel);
    if (cur && cur !== el) { reset(cur); cur = null; }
    if (!el || el.disabled) return;
    cur = el; const r = el.getBoundingClientRect();
    const dx = Math.max(-max, Math.min(max, (e.clientX - r.left - r.width / 2) * pull));
    const dy = Math.max(-max, Math.min(max, (e.clientY - r.top - r.height / 2) * pull));
    el.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
  }, { passive: true });
  root.addEventListener('pointerleave', (e) => { if (cur && e.target === cur) { reset(cur); cur = null; } }, true);
}

// ------------------------------------------------------------------ number tick
const tickers = new WeakMap();
export function tickNumber(el, to, { fmt = (v) => Math.round(v).toString(), duration = 420, from } = {}) {
  if (!el) return;
  const st = tickers.get(el) || { v: from ?? to, raf: 0 };
  if (REDUCED || st.v === to) { st.v = to; el.textContent = fmt(to); tickers.set(el, st); return; }
  const v0 = st.v, t0 = performance.now(); tickers.set(el, st);
  cancelAnimationFrame(st.raf);
  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration), e = 1 - (1 - p) ** 4;
    st.v = v0 + (to - v0) * e; el.textContent = fmt(st.v);
    if (p < 1) st.raf = requestAnimationFrame(step); else st.v = to;
  };
  st.raf = requestAnimationFrame(step);
}

// ------------------------------------------------------------------ fluid ring
// A living gradient border for search fields. Three conic layers (bitmaps
// drawn once from the glow palette) rotate at different speeds and directions
// inside a rounded clip; two of them orbit off-centre so the colour pools
// instead of spinning. A blurred copy behind the field is the bloom. Only
// transform and opacity change per frame. The ring thickness comes from two
// opaque fills (inset 1 px and 2.25 px): fading the outer one out thickens the
// ring without changing geometry.
export const GLOW = { ember: '#FF2D3A', flare: '#FF7A1A', sun: '#FFC21A', violet: '#7B3BFF', signal: '#1F4BFF', cyan: '#00C8FF', lilac: '#A573EA' };
// Colour stops sampled around the icon glow (assets/glow.json, ring r = 0.46),
// reordered so the warm and cool halves meet through violet like the icon does.
const LAYERS = {
  base: [[0, '#F82E21'], [0.1, '#FA8608'], [0.2, '#FFC21A'], [0.3, '#FA8608'], [0.42, '#C44A4C'], [0.52, '#9157E9'], [0.62, '#3B1AD2'],
    [0.7, '#0330F9'], [0.8, '#00C8FF'], [0.88, '#7B3BFF'], [0.95, '#A558BC'], [1, '#F82E21']],
  pool: [[0, 'rgba(31,75,255,0)'], [0.08, 'rgba(31,75,255,.95)'], [0.2, 'rgba(0,200,255,.85)'], [0.32, 'rgba(0,200,255,0)'],
    [0.5, 'rgba(255,122,26,0)'], [0.6, 'rgba(255,122,26,.95)'], [0.7, 'rgba(255,45,58,.9)'], [0.82, 'rgba(255,45,58,0)'], [1, 'rgba(31,75,255,0)']],
  spark: [[0, 'rgba(255,255,255,0)'], [0.06, 'rgba(255,220,160,.9)'], [0.1, 'rgba(255,255,255,.95)'], [0.16, 'rgba(165,115,234,0)'],
    [0.55, 'rgba(255,255,255,0)'], [0.6, 'rgba(120,200,255,.75)'], [0.66, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']],
  comet: [[0, 'rgba(255,255,255,0)'], [0.72, 'rgba(255,194,26,0)'], [0.86, 'rgba(255,122,26,.85)'], [0.94, 'rgba(255,240,220,1)'], [0.97, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']],
};
const imgCache = {};
export function conicImage(name, size = 192) {
  if (imgCache[name]) return imgCache[name];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), grad = g.createConicGradient(-Math.PI / 2, size / 2, size / 2);
  for (const [o, col] of LAYERS[name]) grad.addColorStop(o, col);
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  return (imgCache[name] = c.toDataURL('image/png'));
}
// Layer recipe: [image, seconds per turn, direction, orbit scale, transform-origin]
const RING_LAYERS = [['base', 16, 1, 1.05, '50% 50%'], ['pool', 9.5, -1, 1.4, '44% 56%'], ['spark', 6.2, 1, 1.4, '57% 45%']];
const BLOOM_LAYERS = [['base', 16, 1, 1.05, '50% 50%'], ['pool', 9.5, -1, 1.4, '44% 56%']];

export class FluidRing {
  // rest: 'still' (address bar: static hairline until hovered) or 'live' (⌘E, NTP: slow and subtle)
  constructor(host, { rest = 'still', speed = 1, input = null, settleAfter = 0 } = {}) {
    this.host = host; this.rest = rest; this.speed = speed; this.settleAfter = settleAfter; this.calm = false; this.hover = false; this.focus = false; this.visible = true; this.anims = []; this.comets = []; this.ci = 0;
    host.classList.add('fr-host');
    const lay = (set) => set.map(([n], i) => `<img class="fr-l l${i}" src="${conicImage(n)}" alt="">`).join('');
    const wrap = document.createElement('span'); wrap.className = 'fr'; wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `<span class="fr-bloom"><span class="fr-col">${lay(BLOOM_LAYERS)}</span></span>
      <span class="fr-edge"><span class="fr-col">${lay(RING_LAYERS)}<img class="fr-comet" src="${conicImage('comet')}" alt=""><img class="fr-comet" src="${conicImage('comet')}" alt=""></span></span>
      <span class="fr-fill b"></span><span class="fr-fill a"></span>`;
    host.prepend(wrap); this.el = wrap;
    this.comets = [...wrap.querySelectorAll('.fr-comet')];
    const spin = (img, [, sec, dir, orbit, origin]) => {
      img.style.transformOrigin = origin; img.style.setProperty('--orbit', orbit);
      if (REDUCED) return;
      const a = img.animate([{ transform: 'translate(-50%, -50%) rotate(0turn)' }, { transform: `translate(-50%, -50%) rotate(${dir}turn)` }],
        { duration: sec * 1000, iterations: Infinity });
      this.anims.push(a);
    };
    wrap.querySelectorAll('.fr-bloom .fr-l').forEach((img, i) => spin(img, BLOOM_LAYERS[i]));
    wrap.querySelectorAll('.fr-edge .fr-l').forEach((img, i) => spin(img, RING_LAYERS[i]));
    // keep the bloom and the edge in phase: start them together
    const t = document.timeline.currentTime; this.anims.forEach((a) => (a.startTime = t));
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host); this.size();
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.apply(); }); this.io.observe(host);
    this.onVis = () => this.apply(); document.addEventListener('visibilitychange', this.onVis);
    host.addEventListener('pointerenter', () => { this.hover = true; this.apply(); });
    host.addEventListener('pointerleave', () => { this.hover = false; this.apply(); });
    host.addEventListener('focusin', () => { if (!this.focus) { this.focus = true; this.wake(); this.burst(); } });
    host.addEventListener('focusout', (e) => { if (!host.contains(e.relatedTarget)) { this.focus = false; clearTimeout(this.st); this.apply(); } });
    (input || host.querySelector('input'))?.addEventListener('input', () => { this.surge(); if (this.calm) this.wake(); else this.arm(); });
    this.apply();
  }
  wake() { this.calm = false; this.apply(); this.arm(); }
  arm() { clearTimeout(this.st); if (this.settleAfter && this.focus) this.st = setTimeout(() => { this.calm = true; this.apply(); }, this.settleAfter); }
  size() { const r = this.host.getBoundingClientRect(); this.el.style.setProperty('--fr-d', Math.hypot(r.width, r.height) * 1.04 + 'px'); }
  get state() {
    if (this.forced) return this.forced;
    if (this.focus && !this.calm) return 'focus';
    return this.hover ? 'hover' : (this.rest === 'live' || this.focus) ? 'idle' : 'rest';
  }
  apply() {
    const s = this.state; this.host.dataset.fr = s;
    const run = this.visible && !document.hidden && (s !== 'rest');
    for (const a of this.anims) { if (run && a.playState !== 'running') a.play(); else if (!run && a.playState === 'running') a.pause(); }
    if (run && !this.bursting) this.rate(s === 'idle' ? 0.6 * this.speed : this.speed);
  }
  force(state) { this.forced = state || null; this.apply(); }
  rate(r) { for (const a of this.anims) a.updatePlaybackRate(r); }
  // focus: a brief speed-up that eases back to cruise
  burst() {
    if (REDUCED || !this.anims.length) return;
    this.bursting = true; clearTimeout(this.bt);
    const steps = [[0, 3.4], [120, 2.5], [260, 1.8], [420, 1.35], [620, 1]];
    steps.forEach(([ms, r], i) => setTimeout(() => { this.rate(r * this.speed); if (i === steps.length - 1) { this.bursting = false; this.apply(); } }, ms));
  }
  // each keystroke: a short surge of light travelling the ring
  surge() {
    if (REDUCED) return;
    const c = this.comets[this.ci++ % this.comets.length];
    const a0 = Math.random() * 360;
    c.getAnimations().forEach((a) => a.cancel());
    c.animate([{ transform: `translate(-50%, -50%) rotate(${a0}deg)`, opacity: 0 }, { opacity: 1, offset: 0.18 },
      { transform: `translate(-50%, -50%) rotate(${a0 + 200}deg)`, opacity: 0 }], { duration: 720, easing: EASE.outQuint });
    const bloom = this.el.querySelector('.fr-bloom'), b = parseFloat(getComputedStyle(bloom).opacity) || 0;
    bloom.animate([{ opacity: b }, { opacity: Math.min(1, b + 0.22), offset: 0.2 }, { opacity: b }], { duration: 520, easing: 'ease-out' });
  }
  // submit: one tightening flash (bright, then the bloom pulls in)
  flash() {
    const edge = this.el.querySelector('.fr-edge .fr-col'), bloom = this.el.querySelector('.fr-bloom'), fa = this.el.querySelector('.fr-fill.a');
    const cs = (el) => getComputedStyle(el), i = parseFloat(cs(edge).opacity), b = parseFloat(cs(bloom).opacity), a = parseFloat(cs(fa).opacity);
    const bs = parseFloat(cs(this.host).getPropertyValue('--fr-bs')) || 1;
    if (REDUCED) { edge.animate([{ opacity: 1 }, { opacity: i }], { duration: 300 }); return; }
    edge.animate([{ opacity: 1, filter: 'brightness(1.9) saturate(1.2)' }, { opacity: i, filter: 'brightness(1) saturate(1)' }], { duration: 420, easing: EASE.outQuint });
    fa.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: a }], { duration: 420, easing: EASE.outQuint });
    bloom.animate([{ opacity: 0.95, transform: 'scale(1.14)' }, { opacity: b, transform: `scale(${bs})` }], { duration: 460, easing: EASE.outExpo });
  }
  destroy() { this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.onVis); this.anims.forEach((a) => a.cancel()); this.el.remove(); }
}

// ------------------------------------------------------------------ brand mark
// The Helm h-sail glyph as two paths, so the sail can flutter on its own.
export const GLYPH_H = 'M30.38 5.12L76.8 5.12L76.8 159.57C106.92 141.02 144.72 140.21 175.6 157.46C206.48 174.71 225.62 207.31 225.62 242.69L225.62 250.88L179.2 250.88L179.2 242.69C179.2 214.41 156.28 191.49 128 191.49C99.72 191.49 76.8 214.41 76.8 242.69L76.8 250.88L30.38 250.88Z';
export const GLYPH_SAIL = 'M89.77 6.49C150.3 35.91 201.19 96.92 207.19 165.49C176.72 134.24 130.73 123.83 89.77 138.91L89.77 6.49Z';
export const glyphSvg = (cls = '') => `<svg class="glyph ${cls}" viewBox="0 0 256 256" aria-hidden="true"><path class="g-h" pathLength="1" d="${GLYPH_H}"/><path class="g-sail" pathLength="1" d="${GLYPH_SAIL}"/></svg>`;
// Draw-in: the outline traces itself, then the fill lands. Runs once per mark.
export function drawIn(root, delay = 0) {
  root?.querySelectorAll('.glyph').forEach((g) => {
    if (REDUCED) return;
    g.style.setProperty('--draw-delay', delay + 'ms'); g.classList.remove('draw'); void g.getBoundingClientRect(); g.classList.add('draw');
    clearTimeout(g._drawT); g._drawT = setTimeout(() => g.classList.remove('draw'), delay + 1100);
  });
}

// ------------------------------------------------------------------ check mark
export const checkSvg = (size = 13) => `<svg class="i check-draw" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M20 6 9 17l-5-5"/></svg>`;
