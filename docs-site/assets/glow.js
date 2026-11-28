// The live Helm glow behind the home search (from helm/webui/pages/glow.js).
// Renders the 36-blob fit of the app-icon glow; pauses when off screen or hidden.
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = (n) => `precision highp float;
uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse;
uniform vec2 u_c[${n}]; uniform vec3 u_w[${n}]; uniform vec3 u_bias; uniform float u_sigma;
uniform float u_sat; uniform float u_gain; uniform float u_drift; uniform float u_lean;
uniform float u_zoom; uniform vec2 u_off; uniform float u_mirror;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res; uv.y = 1. - uv.y;
  if (u_mirror > .5 && uv.y > .5) uv.y = 1. - uv.y;
  uv = (uv - .5) / u_zoom + .5 + u_off;
  uv = clamp(uv, 0., 1.);
  vec3 col = u_bias;
  float inv = 1. / (2. * u_sigma * u_sigma);
  for (int i = 0; i < ${n}; i++) {
    float fi = float(i);
    vec2 c = u_c[i];
    c += u_drift * 0.035 * vec2(sin(u_t * (0.11 + 0.03 * mod(fi, 5.)) + fi * 1.7), cos(u_t * (0.09 + 0.025 * mod(fi, 3.)) + fi * 2.3));
    vec2 toM = u_mouse - c; float dm = length(toM);
    c += u_lean * toM * 0.14 * exp(-dm * dm * 6.);
    vec2 d = uv - c;
    col += u_w[i] * exp(-dot(d, d) * inv);
  }
  col = clamp(col, 0., 1.);
  float l = dot(col, vec3(.2126, .7152, .0722));
  col = mix(vec3(l), col, u_sat) * u_gain;
  col += (hash(gl_FragCoord.xy + u_t) - .5) / 200.;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`;

window.mountGlow = function mountGlow(canvas, options = {}) {
  const o = { sat: 1, gain: 1, drift: 1, lean: 1, zoom: 1, ox: 0, oy: 0, mirror: false, scale: 0.6, ...options };
  const spec = window.HELM_GLOW;
  const n = spec.centers.length;
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return { set() {} };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG(n)));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(prog, k);
  gl.uniform2fv(U('u_c'), spec.centers.flat());
  gl.uniform3fv(U('u_w'), spec.weights.flat());
  gl.uniform3fv(U('u_bias'), spec.bias);
  gl.uniform1f(U('u_sigma'), spec.sigma);

  const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height;
  }, { passive: true });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const frame = (now) => {
    const w = Math.max(1, Math.round(canvas.clientWidth * o.scale)), h = Math.max(1, Math.round(canvas.clientHeight * o.scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
    gl.uniform2f(U('u_res'), w, h);
    gl.uniform1f(U('u_t'), still ? 0 : (now - t0) / 1000);
    gl.uniform2f(U('u_mouse'), mouse.x, mouse.y);
    gl.uniform1f(U('u_sat'), o.sat); gl.uniform1f(U('u_gain'), o.gain);
    gl.uniform1f(U('u_drift'), o.drift); gl.uniform1f(U('u_lean'), still ? 0 : o.lean);
    gl.uniform1f(U('u_zoom'), o.zoom); gl.uniform2f(U('u_off'), o.ox, o.oy);
    gl.uniform1f(U('u_mirror'), o.mirror ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still && !document.hidden && visible) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !still && visible) requestAnimationFrame(frame); });
  canvas.addEventListener('helm-wake', () => { if (!still) requestAnimationFrame(frame); });
  return { set(next) { Object.assign(o, next); } };
}
let visible = true;
(() => {
  const canvas = document.querySelector('.glow-wrap canvas');
  if (!canvas || !window.HELM_GLOW) return;
  try {
    const glow = window.mountGlow(canvas, { sat: 1, gain: 1, drift: .7, lean: .5, scale: .3 });
    if (glow && glow.set) canvas.parentElement.classList.add('live');
    const io = new IntersectionObserver(([e]) => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was) canvas.dispatchEvent(new Event('helm-wake'));
    });
    io.observe(canvas);
  } catch (e) { /* no WebGL: the still image stays */ }
})();
