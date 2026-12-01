// Live Helm glow for the new tab concepts. Renders the 36-blob fit of the
// app-icon glow (glow-data.js): colour = bias + sum(w * exp(-d^2 / 2 sigma^2)).
// Blobs drift slowly and lean towards the cursor. Options let each concept
// give the glow a different job: saturation, brightness, drift, a mirrored
// "reflection", and a zoomed-in crop of the field.
//
//   mountGlow(canvas, { sat: 1, gain: 1, drift: 1, lean: 1, zoom: 1, ox: 0, oy: 0, mirror: false })

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = (n) => `precision highp float;
uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse;
uniform vec2 u_c[${n}]; uniform vec3 u_w[${n}]; uniform vec3 u_bias; uniform float u_sigma;
uniform float u_sat; uniform float u_gain; uniform float u_drift; uniform float u_lean;
uniform float u_zoom; uniform vec2 u_off; uniform float u_mirror;
uniform vec2 u_blur; uniform vec3 u_tint;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res; uv.y = 1. - uv.y;
  if (u_mirror > .5 && uv.y > .5) uv.y = 1. - uv.y;
  uv = (uv - .5) / u_zoom + .5 + u_off;
  uv = clamp(uv, 0., 1.);
  vec3 col = u_bias;
  // The new tab page's blur, done here instead of a CSS filter (which made
  // every frame of the glow's animations re-render): a Gaussian blob blurred
  // by a Gaussian is a wider, lower one. u_blur is the blur in screen UV.
  vec2 b = u_blur / u_zoom;
  vec2 s2 = vec2(u_sigma * u_sigma) + b * b;
  float amp = u_sigma * u_sigma / sqrt(s2.x * s2.y);
  vec2 inv = 1. / (2. * s2);
  for (int i = 0; i < ${n}; i++) {
    float fi = float(i);
    vec2 c = u_c[i];
    c += u_drift * 0.035 * vec2(sin(u_t * (0.11 + 0.03 * mod(fi, 5.)) + fi * 1.7), cos(u_t * (0.09 + 0.025 * mod(fi, 3.)) + fi * 2.3));
    vec2 toM = u_mouse - c; float dm = length(toM);
    c += u_lean * toM * 0.14 * exp(-dm * dm * 6.);
    vec2 d = uv - c;
    col += u_w[i] * amp * exp(-(d.x * d.x * inv.x + d.y * d.y * inv.y));
  }
  col = clamp(col, 0., 1.);
  float l = dot(col, vec3(.2126, .7152, .0722));
  col = mix(vec3(l), col, u_sat) * u_gain;
  // The window colour (newtab.js tintGlow): luminance times the accent.
  if (u_tint.x >= 0.) col = dot(col, vec3(.2126, .7152, .0722)) * u_tint;
  col += (hash(gl_FragCoord.xy + u_t) - .5) / 200.;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

window.mountGlow = function mountGlow(canvas, options = {}) {
  // blurPx: a blur in CSS pixels, applied in the shader. tint: [r, g, b] to
  // multiply each pixel's luminance by, or null for the glow's own colours.
  const o = { sat: 1, gain: 1, drift: 1, lean: 1, zoom: 1, ox: 0, oy: 0, mirror: false, scale: 0.6, blurPx: 0, tint: null, ...options };
  const spec = window.HELM_GLOW;
  const n = spec.centers.length;
  // No WebGL until someone moves the pointer or types: until then the canvas
  // shows glow-poster.png (its CSS background), the same picture as the first
  // frame (utils/make_glow_poster.mjs). A new tab that's only looked at never
  // pays for a GL context, shader compile or GPU memory.
  let gl = null, prog = null, failed = false;
  const U = (k) => gl.getUniformLocation(prog, k);
  const startGL = () => {
    if (gl || failed) return !!gl;
    gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { failed = true; return false; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG(n)));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2fv(U('u_c'), spec.centers.flat());
    gl.uniform3fv(U('u_w'), spec.weights.flat());
    gl.uniform3fv(U('u_bias'), spec.bias);
    gl.uniform1f(U('u_sigma'), spec.sigma);
    canvas.dataset.gl = 'on';
    return true;
  };

  const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    if (!gl) return;
    const w = Math.max(1, Math.round(canvas.clientWidth * o.scale)), h = Math.max(1, Math.round(canvas.clientHeight * o.scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U('u_res'), w, h);
    gl.uniform1f(U('u_t'), still ? 0 : clock / 1000);
    gl.uniform2f(U('u_mouse'), mouse.x, mouse.y);
    gl.uniform1f(U('u_sat'), o.sat); gl.uniform1f(U('u_gain'), o.gain);
    gl.uniform1f(U('u_drift'), o.drift); gl.uniform1f(U('u_lean'), still ? 0 : o.lean);
    gl.uniform1f(U('u_zoom'), o.zoom); gl.uniform2f(U('u_off'), o.ox, o.oy);
    gl.uniform1f(U('u_mirror'), o.mirror ? 1 : 0);
    gl.uniform2f(U('u_blur'), o.blurPx / Math.max(1, canvas.clientWidth), o.blurPx / Math.max(1, canvas.clientHeight));
    gl.uniform3fv(U('u_tint'), o.tint || [-1, -1, -1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  // WebGL; showing the page (or its autofocus) never does.
  const wake = (fromUser) => {
    if (still) return;
    if (!gl && (fromUser !== true || !startGL())) return;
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
    // Reduce motion: the poster is the still frame, no GL at all.
    set(next) { Object.assign(o, next); if (o.active !== false) wake(false); },
  };
}
