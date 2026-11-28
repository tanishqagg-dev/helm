// Helm's motion system, shared by the new tab page, the ⌘E bar and the agent
// panel. No dependencies.
//
// - Springs: a damped spring is simulated once and written out as a CSS
//   `linear()` easing plus the time it takes to settle, so WAAPI and CSS
//   transitions both move like springs while running on the compositor.
// - animate(): WAAPI with `will-change` only while running; under reduced
//   motion, movement is skipped and only opacity crossfades remain.
// - flip(): First, Last, Invert, Play for layout changes.
// - hoverPill(): one shared highlight that springs between rows or tiles.
//   Helm's signature interaction: the new tab's suggestions, the ⌘E bar's
//   rows and the agent panel's buttons all use it.
// - ring(): the fluid brand-colour line around a search field.
// Everything animates transform, opacity or filter only.

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const cache = new Map()

// stiffness, damping, mass as in react-spring / Framer Motion. Returns
// { easing: 'linear(…)', duration: ms }.
export function spring({ stiffness = 260, damping = 24, mass = 1, velocity = 0 } = {}) {
  const key = `${stiffness}/${damping}/${mass}/${velocity}`
  if (cache.has(key)) return cache.get(key)
  const dt = 1 / 600
  let x = 0, v = velocity, t = 0
  const samples = [0]
  let still = 0
  while (t < 3) {
    const a = (-stiffness * (x - 1) - damping * v) / mass
    v += a * dt
    x += v * dt
    t += dt
    if (Math.round(t * 600) % 10 === 0) samples.push(x)
    if (Math.abs(x - 1) < 0.0008 && Math.abs(v) < 0.02) { if (++still > 30) break } else still = 0
  }
  samples.push(1)
  // Drop points that sit on the line between their neighbours (keeps the string short).
  const points = samples.map((value, i) => [i / (samples.length - 1), value])
  const kept = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = kept[kept.length - 1]
    const [nx, ny] = points[i + 1]
    const [cx, cy] = points[i]
    const expected = py + (ny - py) * (cx - px) / (nx - px)
    if (Math.abs(expected - cy) > 0.002) kept.push(points[i])
  }
  kept.push(points[points.length - 1])
  const easing = `linear(${kept.map(([px, py]) => `${+py.toFixed(4)} ${+(px * 100).toFixed(2)}%`).join(', ')})`
  const result = { easing, duration: Math.round(t * 1000) }
  cache.set(key, result)
  return result
}

// The three springs Helm uses. Snappy: highlights and presses. Smooth: panels
// and surfaces, no visible overshoot. Pop: things that arrive (a chip, a menu)
// with a small overshoot.
export const SPRINGS = {
  snappy: { stiffness: 520, damping: 40 },
  smooth: { stiffness: 220, damping: 28 },
  pop: { stiffness: 380, damping: 19 },
  soft: { stiffness: 120, damping: 17 }
}

// Expose them to CSS as --spring-<name> and --spring-<name>-ms.
export function installSprings(root = document.documentElement) {
  for (const [name, config] of Object.entries(SPRINGS)) {
    const { easing, duration } = spring(config)
    root.style.setProperty(`--spring-${name}`, easing)
    root.style.setProperty(`--spring-${name}-ms`, `${duration}ms`)
  }
}

const MOVE = /transform|translate|scale|rotate/
// WAAPI with a spring. `spring` is a SPRINGS key or a config; `duration`
// overrides the spring's settle time. Under reduced motion, keyframes that
// move are dropped and the rest (opacity) crossfades in 150 ms.
export function animate(element, keyframes, options = {}) {
  if (!element) return null
  const { spring: name = 'smooth', duration, delay = 0, fill = 'both', easing, composite } = options
  const s = typeof name === 'string' ? spring(SPRINGS[name]) : spring(name)
  let frames = keyframes
  let time = duration ?? s.duration
  let ease = easing ?? s.easing
  if (reduced()) {
    frames = (Array.isArray(keyframes) ? keyframes : [keyframes]).map(frame =>
      Object.fromEntries(Object.entries(frame).filter(([key]) => !MOVE.test(key))))
    if (!frames.some(frame => Object.keys(frame).some(key => key !== 'offset' && key !== 'easing'))) {
      // Nothing left to show: jump to the end state.
      const last = (Array.isArray(keyframes) ? keyframes : [keyframes]).at(-1)
      const animation = element.animate([last, last], { duration: 1, fill })
      return animation
    }
    time = Math.min(time, 150)
    ease = 'linear'
  }
  const props = new Set((Array.isArray(frames) ? frames : [frames]).flatMap(frame => Object.keys(frame)))
  const will = [...props].filter(key => /transform|opacity|filter/.test(key)).join(', ')
  if (will) element.style.willChange = will
  const animation = element.animate(frames, { duration: time, delay, fill, easing: ease, composite })
  animation.finished.then(() => { if (element.style.willChange === will) element.style.willChange = '' }, () => {})
  return animation
}

// Records where elements are, runs `change`, then plays each one from where it
// was to where it is now.
export async function flip(elements, change, options = {}) {
  const list = [...elements].filter(Boolean)
  const first = new Map(list.map(element => [element, element.getBoundingClientRect()]))
  await change()
  const animations = []
  for (const element of list) {
    if (!element.isConnected) continue
    const a = first.get(element)
    const b = element.getBoundingClientRect()
    const dx = a.left - b.left, dy = a.top - b.top
    const sx = b.width ? a.width / b.width : 1, sy = b.height ? a.height / b.height : 1
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue
    animations.push(animate(element, [
      { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: 'top left', transform: 'none' }
    ], { spring: 'smooth', ...options, fill: 'none' }))
  }
  return animations
}

// Stagger an entrance over a list of elements.
export function stagger(elements, keyframes, { each = 24, from = 0, ...options } = {}) {
  return [...elements].map((element, i) => animate(element, keyframes, { ...options, delay: from + i * each }))
}

// ------------------------------------------------------------------ hover pill
// One highlight element inside `container` that springs to the hovered or
// selected item. `items()` returns the candidates; call `to(element)` for
// keyboard selection and `hide()` when nothing is active.
export function hoverPill(container, { items, className = 'hover-pill', inset = 0, follow = true } = {}) {
  const pill = document.createElement('span')
  pill.className = className
  pill.setAttribute('aria-hidden', 'true')
  container.prepend(pill)
  let current = null
  let shown = false
  let motion = null
  let pointerTarget = null
  let keyboardTarget = null

  function place(target, instant) {
    if (!target || !target.isConnected) return hide()
    // Measure in the container's own (untransformed) pixels: it may be scaled
    // by a parent's animation, and the pill lives inside that transform.
    const box = container.getBoundingClientRect()
    const r = target.getBoundingClientRect()
    const kx = box.width / (container.offsetWidth || box.width) || 1
    const ky = box.height / (container.offsetHeight || box.height) || 1
    const x = (r.left - box.left) / kx - container.clientLeft + container.scrollLeft + inset
    const y = (r.top - box.top) / ky - container.clientTop + container.scrollTop
    const w = r.width / kx - inset * 2, h = r.height / ky
    // Size is set directly (rare, and only between items of different sizes);
    // position always moves by transform.
    if (pill.style.width !== `${w}px`) pill.style.width = `${w}px`
    if (pill.style.height !== `${h}px`) pill.style.height = `${h}px`
    const to = `translate(${x}px, ${y}px)`
    if (!shown || instant || reduced()) {
      motion?.cancel()
      pill.style.transform = to
      if (!shown) {
        shown = true
        pill.classList.add('on')
        animate(pill, [{ opacity: 0, transform: `${to} scale(.96)` }, { opacity: 1, transform: to }], { spring: 'snappy', fill: 'none' })
      }
    } else {
      const from = getComputedStyle(pill).transform
      motion?.cancel()
      pill.style.transform = to
      motion = animate(pill, [{ transform: from === 'none' ? to : from }, { transform: to }], { spring: 'snappy', fill: 'none' })
    }
    current = target
  }
  function hide() {
    if (!shown) return
    shown = false
    current = null
    pill.classList.remove('on')
    animate(pill, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' })
  }
  const pick = () => pointerTarget || keyboardTarget
  if (follow) {
    container.addEventListener('pointermove', event => {
      const target = items().find(item => item.contains(event.target))
      if (target && target !== pointerTarget) {
        pointerTarget = target
        place(target)
      }
    })
    container.addEventListener('pointerleave', () => {
      pointerTarget = null
      if (keyboardTarget) place(keyboardTarget)
      else hide()
    })
  }
  return {
    element: pill,
    to(target, instant) {
      keyboardTarget = target
      if (!target) return pointerTarget ? place(pointerTarget) : hide()
      if (!pointerTarget || instant !== 'keep-pointer') {
        pointerTarget = null
        place(target, instant === true)
      }
    },
    refresh() { if (pick()) place(pick(), true) },
    reset() {
      pointerTarget = keyboardTarget = null
      motion?.cancel()
      shown = false
      current = null
      pill.classList.remove('on')
      pill.getAnimations().forEach(a => a.cancel())
      pill.style.opacity = '0'
      requestAnimationFrame(() => { if (!shown) pill.style.opacity = '' })
    },
    get current() { return current }
  }
}

// ------------------------------------------------------------------ the ring
// The fluid line around a search field, in the glow's colours. Two
// counter-rotating conic layers (9 s and 14 s) and a slow drifting third,
// clipped to a thin ring by a mask, plus a blurred copy as the bloom. Only
// the layers' transforms animate, so it stays on the compositor.
// Build it with ring(host) where host is position: relative and rounded;
// newtab.css / ui.css style .ring-*.
export function ring(host, { intensity = 1 } = {}) {
  const wrap = document.createElement('span')
  wrap.className = 'ring-wrap'
  wrap.setAttribute('aria-hidden', 'true')
  wrap.style.setProperty('--ring-intensity', intensity)
  // The layers rotate inside a square stretched to the host's aspect ratio, so
  // colour travels evenly round a long pill instead of whipping past its middle.
  const layers = () => '<span class="ring-stretch"><i class="ring-a"></i><i class="ring-b"></i><i class="ring-c"></i><i class="ring-surge"></i></span>'
  wrap.innerHTML = `<span class="ring-bloom"><span class="ring-band">${layers()}</span></span>` +
    `<span class="ring-line ring-thin">${layers()}</span><span class="ring-line ring-thick">${layers()}</span>`
  host.prepend(wrap)
  const aspect = () => wrap.style.setProperty('--ring-aspect', Math.max(1, host.clientWidth / Math.max(1, host.clientHeight) * 0.7).toFixed(3))
  const resize = new ResizeObserver(aspect)
  resize.observe(host)
  aspect()
  const spinners = []
  const still = reduced()
  for (const layer of wrap.querySelectorAll('.ring-a, .ring-b, .ring-c')) {
    const kind = layer.className
    if (still) continue
    const frames = kind === 'ring-a' ? [{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }]
      : kind === 'ring-b' ? [{ transform: 'rotate(0turn) scale(1.15)' }, { transform: 'rotate(-1turn) scale(1.15)' }]
        : [{ transform: 'translate(-8%, -4%) rotate(0turn) scale(1.3)' }, { transform: 'translate(8%, 4%) rotate(.5turn) scale(1.1)' }, { transform: 'translate(-8%, -4%) rotate(1turn) scale(1.3)' }]
    const duration = kind === 'ring-a' ? 9000 : kind === 'ring-b' ? 14000 : 23000
    spinners.push(layer.animate(frames, { duration, iterations: Infinity, easing: 'linear' }))
  }
  // All copies of a layer share a phase so the bloom lines up with the line.
  const sync = () => {
    const groups = {}
    for (const animation of spinners) {
      const kind = animation.effect.target.className
      groups[kind] ??= animation.currentTime
      animation.currentTime = groups[kind]
    }
  }
  sync()
  let rate = 1
  let rateTimer = 0
  const setRate = (next, settle = null, after = 900) => {
    rate = next
    for (const animation of spinners) animation.updatePlaybackRate(next)
    clearTimeout(rateTimer)
    if (settle != null) rateTimer = setTimeout(() => setRate(settle), after)
  }
  const onVisibility = () => spinners.forEach(animation => (document.hidden ? animation.pause() : animation.play()))
  document.addEventListener('visibilitychange', onVisibility)

  let lastSurge = 0
  const surgeLayers = [...wrap.querySelectorAll('.ring-surge')]
  function surge({ turn = 0.35, duration = 720, strength = 1 } = {}) {
    if (still) return
    const start = Math.random()
    for (const layer of surgeLayers) {
      layer.animate([
        { transform: `rotate(${start}turn)`, opacity: 0 },
        { opacity: strength, offset: 0.25 },
        { transform: `rotate(${start + turn}turn)`, opacity: 0 }
      ], { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    }
  }
  return {
    element: wrap,
    focus(on) {
      wrap.classList.toggle('focus', on)
      if (on) setRate(2.6, 1.5, 900)
      else setRate(1)
    },
    hover(on) { wrap.classList.toggle('hover', on) },
    // Typing: a small surge of light runs along the ring, at most every 140 ms.
    type() {
      const now = performance.now()
      if (now - lastSurge < 140) return
      lastSurge = now
      surge({ turn: 0.22, duration: 640, strength: 0.85 })
    },
    // One bright sweep all the way round (an image was added).
    sweep() { surge({ turn: 1, duration: 1100, strength: 1 }) },
    // Submit: tighten and flash once.
    flash() {
      wrap.classList.add('flash')
      animate(wrap, [{ transform: 'scale(1)' }, { transform: 'scale(.985)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out', fill: 'none' })
      surge({ turn: 0.6, duration: 600, strength: 1 })
    },
    setColors(colors) { colors.forEach((color, i) => wrap.style.setProperty(`--rc${i + 1}`, color)) },
    get rate() { return rate },
    destroy() {
      document.removeEventListener('visibilitychange', onVisibility)
      resize.disconnect()
      spinners.forEach(animation => animation.cancel())
      wrap.remove()
    }
  }
}

// The ring's six brand colours, remapped through a glow palette's matrix
// (glow.js GLOW_PALETTES, columns = what red, green and blue become) so the
// ring always matches the background glow.
export const RING_COLORS = ['#FF2D3A', '#FF7A1A', '#FFC21A', '#7B3BFF', '#1F4BFF', '#00C8FF']
export function ringColors(matrix) {
  if (!matrix) return RING_COLORS
  return RING_COLORS.map(hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    const out = [0, 1, 2].map(row => Math.min(1, Math.max(0, matrix[row] * r + matrix[3 + row] * g + matrix[6 + row] * b)))
    return `rgb(${out.map(v => Math.round(v * 255)).join(' ')})`
  })
}
