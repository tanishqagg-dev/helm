// The Helm glow, live. Ported from helm/design/prototype/glow.js. Renders the
// 36-blob least-squares fit of the approved icon glow (glow.json, a copy of
// helm/resources/helm/glow.json): colour = bias + Σ wᵢ·exp(-d²/2σ²).
// Blobs drift slowly and lean toward the cursor. The canvas renders at half
// resolution, pauses while the tab is hidden or the canvas is off screen, and
// draws one still frame under reduced motion or when motion is 'still'.
//
// Palettes remap the fitted colour with a 3×3 matrix: its columns say what the
// fit's red, green and blue become, so the blob layout stays the brand's while
// the hues change. Light mode lifts the result toward Paper.

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const frag = n => `precision highp float;
uniform vec2 u_res; uniform float u_t; uniform vec2 u_mouse; uniform float u_surge;
uniform vec2 u_c[${n}]; uniform vec3 u_w[${n}]; uniform vec3 u_bias; uniform float u_sigma;
uniform mat3 u_mix; uniform float u_light;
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
  col = clamp(u_mix * clamp(col, 0., 1.), 0., 1.);
  // Light: each pixel's hue as a tint on Paper, as strong as it was saturated;
  // the dark parts of the glow become Paper with a faint shade, not grey mud.
  float mx = max(max(col.r, col.g), col.b), mn = min(min(col.r, col.g), col.b);
  vec3 tint = col / max(mx, 1e-3);
  vec3 lifted = mix(vec3(.969, .961, .941) * (.9 + .1 * mx), tint, (mx - mn) * .46);
  col = mix(col, lifted, u_light);
  col += (hash(gl_FragCoord.xy + u_t) - .5) / 160.;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}`

// Columns: what the fit's red, green and blue turn into.
export const GLOW_PALETTES = {
  helm: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  ocean: [0.02, 0.42, 0.52, 0.30, 0.80, 0.78, 0.04, 0.20, 0.86],
  sunset: [1.0, 0.28, 0.18, 0.32, 0.55, 0.02, 0.50, 0.05, 0.42],
  mono: [0.44, 0.44, 0.47, 0.50, 0.50, 0.52, 0.30, 0.30, 0.35]
}

let specPromise
const loadSpec = url => (specPromise ??= fetch(url).then(response => response.json()))

function program(gl, n) {
  const shader = (type, source) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const p = gl.createProgram()
  gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag(n)))
  gl.linkProgram(p)
  gl.useProgram(p)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(p, 'p')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  return name => gl.getUniformLocation(p, name)
}

function setSpec(gl, U, spec) {
  gl.uniform2fv(U('u_c'), spec.centers.flat())
  gl.uniform3fv(U('u_w'), spec.weights.flat())
  gl.uniform3fv(U('u_bias'), spec.bias)
  gl.uniform1f(U('u_sigma'), spec.sigma)
}

const STILL_T = 8

// options: { palette: 'helm' | 'ocean' | 'sunset' | 'mono', light: boolean, still: boolean, onFirstFrame(canvas) }
export async function mountGlow(canvas, options = {}, specUrl = 'glow.json') {
  const spec = await loadSpec(specUrl)
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' })
  if (!gl) return { frames: 0, set() {}, surge() {}, destroy() {} }
  const U = program(gl, spec.centers.length)
  setSpec(gl, U, spec)

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let opts = { palette: 'helm', light: false, still: false, ...options }
  const isStill = () => opts.still || reduced.matches
  let mouse = [0.5, 0.5], target = [0.5, 0.5], surge = 0, raf = 0, visible = true, frames = 0, posterTaken = false
  let t0 = performance.now()
  const applyLook = () => {
    gl.uniformMatrix3fv(U('u_mix'), false, GLOW_PALETTES[opts.palette] || GLOW_PALETTES.helm)
    gl.uniform1f(U('u_light'), opts.light ? 1 : 0)
  }
  applyLook()
  const onMove = event => {
    if (isStill()) return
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
    if (isStill()) draw(performance.now())
  }
  function draw(now) {
    const still = isStill()
    const t = still ? STILL_T : (now - t0) / 1000
    if (still) mouse = [0.5, 0.5]
    else mouse = mouse.map((m, i) => m + (target[i] - m) * 0.06)
    surge *= 0.965
    gl.uniform2f(U('u_res'), canvas.width, canvas.height)
    gl.uniform1f(U('u_t'), t)
    gl.uniform2f(U('u_mouse'), mouse[0], mouse[1])
    gl.uniform1f(U('u_surge'), surge)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!frames++) performance.mark('helm-glow-first-frame')
    // The first frame of a look is the same every time (t = 0, cursor centred),
    // so a small copy of it can stand in for the glow on the next first paint.
    if (!posterTaken) {
      posterTaken = true
      opts.onFirstFrame?.(canvas)
    }
  }
  function loop() {
    cancelAnimationFrame(raf)
    const tick = now => {
      if (!visible || document.hidden) return
      draw(now)
      if (!isStill()) raf = requestAnimationFrame(tick)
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
  reduced.addEventListener('change', loop)
  loop()
  return {
    get frames() { return frames },
    get size() { return [canvas.width, canvas.height] },
    get options() { return { ...opts } },
    // Change palette, light or motion in place: no new context, no fade.
    set(next) {
      const changed = Object.keys(next).some(key => next[key] !== opts[key])
      opts = { ...opts, ...next }
      if (!changed) return
      applyLook()
      t0 = performance.now()
      mouse = [0.5, 0.5]
      target = [0.5, 0.5]
      posterTaken = false
      draw(performance.now())
      loop()
    },
    surge(amount = 1) { surge = Math.min(2, surge + amount) },
    // Copy the current frame onto a 2D canvas (for crossfades). Drawing and
    // copying in the same task works without preserveDrawingBuffer.
    snapshot(target) {
      draw(performance.now())
      target.getContext('2d').drawImage(canvas, 0, 0, target.width, target.height)
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', loop)
      reduced.removeEventListener('change', loop)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

// Small still renders for the Customize swatches: one throwaway context,
// one frame per look, returned as data URLs.
export async function glowSwatches(looks, width = 96, height = 60, specUrl = 'glow.json') {
  const spec = await loadSpec(specUrl)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true })
  if (!gl) return looks.map(() => '')
  const U = program(gl, spec.centers.length)
  setSpec(gl, U, spec)
  gl.viewport(0, 0, width, height)
  const out = looks.map(look => {
    gl.uniformMatrix3fv(U('u_mix'), false, GLOW_PALETTES[look.palette] || GLOW_PALETTES.helm)
    gl.uniform1f(U('u_light'), look.light ? 1 : 0)
    gl.uniform2f(U('u_res'), width, height)
    gl.uniform1f(U('u_t'), STILL_T)
    gl.uniform2f(U('u_mouse'), 0.5, 0.5)
    gl.uniform1f(U('u_surge'), 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas.toDataURL('image/png')
  })
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return out
}
