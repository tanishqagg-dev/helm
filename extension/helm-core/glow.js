// The Helm glow, live. Ported from helm/design/prototype/glow.js. Renders the
// 36-blob least-squares fit of the approved icon glow (glow.json, a copy of
// helm/resources/helm/glow.json): colour = bias + Σ wᵢ·exp(-d²/2σ²).
// Blobs drift slowly and lean toward the cursor. The canvas renders at half
// resolution, pauses while the tab is hidden or the canvas is off screen, and
// draws one still frame under reduced motion.

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const frag = n => `precision highp float;
uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse; uniform float u_surge;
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
    c += toM * 0.18 * exp(-dm * dm * 6.);
    c += normalize(c - vec2(.5) + 1e-4) * u_surge * 0.07 * sin(u_t * 2. + fi);
    vec2 d = uv - c;
    col += u_w[i] * exp(-dot(d, d) * inv);
  }
  col += (hash(gl_FragCoord.xy + u_t) - .5) / 160.;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`

export async function mountGlow(canvas, specUrl = 'glow.json') {
  const spec = await (await fetch(specUrl)).json()
  const n = spec.centers.length
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' })
  if (!gl) return { surge() {}, destroy() {} }
  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, frag(n)))
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const U = name => gl.getUniformLocation(program, name)
  gl.uniform2fv(U('u_c'), spec.centers.flat())
  gl.uniform3fv(U('u_w'), spec.weights.flat())
  gl.uniform3fv(U('u_bias'), spec.bias)
  gl.uniform1f(U('u_sigma'), spec.sigma)

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let mouse = [0.5, 0.5], target = [0.5, 0.5], surge = 0, raf = 0, visible = true, frames = 0
  const t0 = performance.now()
  const onMove = event => {
    if (still) return
    const r = canvas.getBoundingClientRect()
    target = [(event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height]
  }
  addEventListener('pointermove', onMove)
  // The glow is soft, so half resolution looks the same and costs a quarter.
  const resize = () => {
    const scale = Math.min(devicePixelRatio, 1.5) * 0.5
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale))
    gl.viewport(0, 0, canvas.width, canvas.height)
    if (still) draw(performance.now())
  }
  function draw(now) {
    const t = still ? 8 : (now - t0) / 1000
    mouse = mouse.map((m, i) => m + (target[i] - m) * 0.06)
    surge *= 0.965
    gl.uniform2f(U('u_res'), canvas.width, canvas.height)
    gl.uniform1f(U('u_t'), t)
    gl.uniform2f(U('u_mouse'), mouse[0], mouse[1])
    gl.uniform1f(U('u_surge'), surge)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!frames++) performance.mark('helm-glow-first-frame')
  }
  function loop() {
    cancelAnimationFrame(raf)
    const tick = now => {
      if (!visible || document.hidden) return
      draw(now)
      if (!still) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) loop()
  })
  io.observe(canvas)
  document.addEventListener('visibilitychange', loop)
  loop()
  return {
    get frames() { return frames },
    get size() { return [canvas.width, canvas.height] },
    surge(amount = 1) { surge = Math.min(2, surge + amount) },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', loop)
    }
  }
}
