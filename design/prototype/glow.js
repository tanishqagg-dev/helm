// The Helm glow, live. Renders the 36-blob least-squares fit of the approved
// icon glow (helm/resources/helm/glow.json): colour = bias + Σ wᵢ·exp(-d²/2σ²).
// Blobs drift slowly, lean toward the cursor, and `surge()` pushes a wave
// through them; `focus()` lifts its brightness. Pauses when the canvas is off screen or the tab is hidden;
// with reduced motion it draws one still frame.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const frag = (n) => `precision highp float;
uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse; uniform float u_surge; uniform float u_gain;
uniform vec2 u_c[${n}]; uniform vec3 u_w[${n}]; uniform vec3 u_bias; uniform float u_sigma;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res; uv.y = 1. - uv.y;
  vec3 col = u_bias;
  float inv = 1. / (2. * u_sigma * u_sigma);
  for (int i = 0; i < ${n}; i++) {
    float fi = float(i);
    vec2 c = u_c[i];
    c += 0.045 * vec2(sin(u_t * (0.13 + 0.03 * mod(fi, 5.)) + fi * 1.7), cos(u_t * (0.11 + 0.025 * mod(fi, 3.)) + fi * 2.3));
    vec2 toM = u_mouse - c; float dm = length(toM);
    c += toM * 0.18 * exp(-dm * dm * 6.);                       // lean toward the cursor
    c += normalize(c - vec2(.5) + 1e-4) * u_surge * 0.07 * sin(u_t * 2. + fi);  // surge wave
    vec2 d = uv - c;
    col += u_w[i] * exp(-dot(d, d) * inv);
  }
  col += (hash(gl_FragCoord.xy + u_t) - .5) / 160.;              // dither, no banding
  gl_FragColor = vec4(clamp(col * u_gain, 0., 1.), 1.);
}`;

export async function mountGlow(canvas, specUrl = 'assets/glow.json') {
  const spec = await (await fetch(specUrl)).json();
  const n = spec.centers.length;
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return { surge() {}, focus() {}, resume() {}, destroy() {} };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag(n)));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(prog, k);
  gl.uniform2fv(U('u_c'), spec.centers.flat());
  gl.uniform3fv(U('u_w'), spec.weights.flat());
  gl.uniform3fv(U('u_bias'), spec.bias);
  gl.uniform1f(U('u_sigma'), spec.sigma);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mouse = [0.5, 0.5], target = [0.5, 0.5], surge = 0, raf = 0, visible = true, t0 = performance.now(), gain = 1, gainTo = 1;
  const onMove = (e) => { const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;   // detached or hidden: x/0 would poison the field with Infinity/NaN for good
    target = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  addEventListener('pointermove', onMove);
  const resize = () => { const dpr = Math.min(devicePixelRatio, 1.5) * 0.5;   // glow is soft: half-res is invisible and 4× cheaper
    canvas.width = Math.max(1, canvas.clientWidth * dpr); canvas.height = Math.max(1, canvas.clientHeight * dpr); gl.viewport(0, 0, canvas.width, canvas.height); };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  // use the newest entry: moving the canvas between pages can batch 'left' and 'entered' in one callback
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) loop(); }); io.observe(canvas);
  const frame = (now) => {
    const t = still ? 8 : (now - t0) / 1000;
    mouse = mouse.map((m, i) => { const v = m + (target[i] - m) * 0.06; return Number.isFinite(v) ? v : 0.5; });
    surge *= 0.965; gain += (gainTo - gain) * 0.06;
    gl.uniform2f(U('u_res'), canvas.width, canvas.height); gl.uniform1f(U('u_t'), t);
    gl.uniform2f(U('u_mouse'), mouse[0], mouse[1]); gl.uniform1f(U('u_surge'), surge); gl.uniform1f(U('u_gain'), gain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  function loop() { cancelAnimationFrame(raf); const tick = (now) => { if (!visible || document.hidden) return; frame(now); if (!still) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', loop);
  loop();
  return {
    surge(amount = 1) { surge = Math.min(2, surge + amount); },
    focus(on) { gainTo = on ? 1.14 : 1; },                           // brighter while the search field has focus
    resume() { visible = canvas.isConnected; resize(); loop(); },   // after the canvas moves to another page
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', loop); },
  };
}
