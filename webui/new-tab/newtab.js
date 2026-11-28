// New tab page: a search page like google.com. The Helm mark, one search pill,
// shortcut tiles, and a Customize panel (pencil, bottom right). No AI on this
// page: Enter searches the web, and an image searches Google Lens.
import { GLOW_PALETTES, glowSwatches, mountGlow } from './glow.js'
import { icon } from './icons.js'
import { animate, installSprings, reduced, ringColors } from './motion.js'
import { getPhoto, load, mirrored, onChange, refreshBrowserEngine, save, scrimAlpha, themeFor } from './ntp-settings.js'
import { mountSearch } from './ntp-search.js'
import { mountTiles } from './ntp-tiles.js'

installSprings()
const $ = id => document.getElementById(id)
const root = document.documentElement
const fromSetup = root.dataset.arrival === 'setup'
const handoff = new URLSearchParams(location.hash.slice(1))
// Setup's last frame is dark (#theme=dark): match it for the first frame, then
// blend to the real theme. Never saved.
let forcedTheme = fromSetup && handoff.get('theme') === 'dark' ? 'dark' : null
const themeOf = s => forcedTheme || themeFor(s)
let settings = mirrored()
if (fromSetup && handoff.get('glow') === 'off') settings = { ...settings, bg: 'solid', solid: 'ink' }
const getSettings = () => settings

const announce = message => {
  const live = $('announce')
  live.textContent = ''
  requestAnimationFrame(() => { live.textContent = message })
}

const tiles = mountTiles({
  getSettings,
  announce,
  useCustom: async () => apply(await save({ source: 'custom' }), { tilesToo: false })
})
const search = mountSearch({
  getSettings,
  announce,
  localSites: () => tiles.sites(),
  // Focusing the pill sends a gentle surge through the glow.
  onFocus: () => glow?.surge(0.55)
})
$('customize').innerHTML = icon('pencil', 18)

// ------------------------------------------------------------ the glow
let glow = null
let glowMounting = null
const posterKey = s => `helm.ntp.poster:${s.glow}:${themeOf(s)[0]}:${s.motion}`

function savePoster(canvas) {
  const key = posterKey(settings)
  if (localStorage.getItem(key)) return
  const small = document.createElement('canvas')
  small.width = 96
  small.height = 60
  small.getContext('2d').drawImage(canvas, 0, 0, 96, 60)
  try { localStorage.setItem(key, small.toDataURL('image/webp', 0.92)) } catch {}
}

function glowOptions(s) {
  return { palette: s.glow, light: themeOf(s) === 'light', still: s.motion === 'still', onFirstFrame: savePoster }
}

async function applyGlow(s) {
  if (s.bg !== 'glow') {
    glow?.destroy()
    glow = null
    window.helmGlow = null
    return
  }
  if (glow) return glow.set(glowOptions(s))
  if (glowMounting) return glowMounting.then(() => glow?.set(glowOptions(settings)))
  // A destroyed glow released its WebGL context; draw on a fresh canvas.
  let canvas = $('glow')
  if (canvas.dataset.used) {
    const fresh = document.createElement('canvas')
    fresh.id = 'glow'
    canvas.replaceWith(fresh)
    canvas = fresh
  }
  canvas.dataset.used = 'true'
  glowMounting = mountGlow(canvas, glowOptions(s)).then(mounted => {
    glow = mounted
    window.helmGlow = mounted
  }, error => console.warn('Helm glow:', error.message)).finally(() => { glowMounting = null })
  return glowMounting
}

// The mark's tile shows the glow in the current palette (always the dark,
// app-icon version). Helm's own ships in newtab.css; others render once.
async function applyTileArt(s) {
  if (s.glow === 'helm') return root.style.removeProperty('--tile-art')
  const key = `helm.ntp.tile:${s.glow}`
  let art = localStorage.getItem(key)
  if (!art) {
    ;[art] = await glowSwatches([{ palette: s.glow, light: false }], 96, 96)
    try { localStorage.setItem(key, art) } catch {}
  }
  if (settings.glow === s.glow) root.style.setProperty('--tile-art', `url("${art}")`)
}

// ------------------------------------------------------------ crossfade
// A change of look never cuts: the old background is flattened into a ghost
// layer (the glow copied off its canvas, a solid as a colour, a photo as an
// image with its dim) that fades out over the new one in 400 ms.
// What is on screen now, read from the page (not from settings, which may already be ahead).
const lookKey = () => ['bg', 'glow', 'theme', 'solid'].map(key => root.dataset[key]).concat(root.dataset.bg === 'photo' ? photoUrl : '').join('|')

function ghostOfBackdrop() {
  const backdrop = document.querySelector('.backdrop')
  const ghost = document.createElement('div')
  ghost.className = 'ghost'
  const base = document.createElement('div')
  base.style.background = getComputedStyle(root).backgroundColor
  ghost.append(base)
  const bg = root.dataset.bg
  if (bg === 'glow') {
    const live = $('glow')
    if (glow && live.width) {
      const copy = document.createElement('canvas')
      copy.width = live.width
      copy.height = live.height
      glow.snapshot(copy)
      ghost.append(copy)
    } else {
      const poster = document.createElement('div')
      poster.style.backgroundImage = getComputedStyle(backdrop.querySelector('.poster')).backgroundImage
      poster.style.backgroundSize = '100% 100%'
      ghost.append(poster)
    }
    const veil = document.createElement('div')
    veil.style.backgroundImage = getComputedStyle(backdrop.querySelector('.veil')).backgroundImage
    ghost.append(veil)
  } else if (bg === 'photo') {
    const photo = document.createElement('div')
    photo.style.backgroundImage = getComputedStyle($('photo')).backgroundImage
    const scrim = document.createElement('div')
    const after = getComputedStyle(backdrop.querySelector('.photo'), '::after')
    scrim.style.backgroundImage = after.backgroundImage
    scrim.style.backgroundColor = after.backgroundColor
    ghost.append(photo, scrim)
  }
  return ghost
}

function fadeGhost(ghost) {
  document.querySelector('.backdrop').append(ghost)
  animate(ghost, [{ opacity: 1 }, { opacity: 0 }], { duration: reduced() ? 150 : 420, easing: 'cubic-bezier(.33, 0, .2, 1)', fill: 'forwards' })
    .finished.then(() => ghost.remove(), () => ghost.remove())
}

// ------------------------------------------------------------ the photo
let photoUrl = ''
async function applyPhoto(s) {
  const layer = $('photo')
  if (s.bg !== 'photo') {
    layer.classList.remove('ready')
    return
  }
  setScrims(s)
  if (photoUrl) return
  const record = await getPhoto()
  if (!record?.blob) {
    // The photo was picked on another device; it never syncs. Fall back.
    root.dataset.bg = 'glow'
    root.dataset.tone = themeOf(s)
    return applyGlow({ ...s, bg: 'glow' })
  }
  photoUrl = URL.createObjectURL(record.blob)
  const img = new Image()
  img.src = photoUrl
  await img.decode().catch(() => {})
  layer.style.backgroundImage = `url("${photoUrl}")`
  layer.classList.add('ready')
}

export function setScrims(s) {
  let scrim
  try { scrim = JSON.parse(localStorage.getItem('helm.ntp.scrim') || '{}') } catch { scrim = {} }
  const tone = scrim.tone === 'light' ? 'light' : 'dark'
  if (root.dataset.bg === 'photo') root.dataset.tone = tone
  root.style.setProperty('--dim', s.dim)
  for (const key of ['center', 'corner', 'edge']) {
    const region = scrim[key] || { hi: [0, 0, 0], lo: [255, 255, 255] }
    root.style.setProperty(`--scrim-${key}`, scrimAlpha(tone, region, s.dim).toFixed(2))
  }
}

export async function photoChanged() {
  const ghost = root.dataset.bg === 'photo' && photoUrl ? ghostOfBackdrop() : null
  if (photoUrl) URL.revokeObjectURL(photoUrl)
  photoUrl = ''
  $('photo').classList.remove('ready')
  $('photo').style.backgroundImage = ''
  await applyPhoto(settings)
  if (ghost) fadeGhost(ghost)
}

// ------------------------------------------------------------ clock
// Each character rolls up when it changes, like a split-flap with no flap.
let clockTimer = 0
function rollText(container, text) {
  const cells = [...container.children]
  const instant = reduced() || cells.length !== text.length
  if (instant) {
    container.replaceChildren(...[...text].map(ch => {
      const cell = document.createElement('span')
      cell.className = 'ch'
      const inner = document.createElement('span')
      inner.textContent = ch
      cell.append(inner)
      return cell
    }))
    return
  }
  ;[...text].forEach((ch, i) => {
    const cell = cells[i]
    const current = cell.lastElementChild
    if (current.textContent === ch) return
    const next = document.createElement('span')
    next.textContent = ch
    cell.append(next)
    animate(current, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], { spring: 'smooth', delay: i * 30, fill: 'forwards' })
      .finished.then(() => current.remove(), () => current.remove())
    animate(next, [{ transform: 'translateY(90%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { spring: 'pop', delay: i * 30 + 40, fill: 'backwards' })
  })
}
function tickClock() {
  const now = new Date()
  const hour = now.getHours()
  const clock = $('clock')
  clock.querySelector('.greeting').textContent = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 18 ? 'Good afternoon' : 'Good evening'
  const time = clock.querySelector('time')
  const text = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(now)
  rollText(time, text)
  time.dateTime = now.toISOString()
  $('clock-text').textContent = text
  clockTimer = setTimeout(tickClock, 60_000 - (Date.now() % 60_000) + 50)
}
function applyClock(s) {
  clearTimeout(clockTimer)
  $('clock').hidden = !s.clock
  if (s.clock) tickClock()
}

// ------------------------------------------------------------ boat
function applyBoat(s) {
  if (s.boat && !window.helmBoat && window.HelmMascot) {
    window.helmBoat = HelmMascot.mount($('boat'), { state: 'sailing', follow: false, blink: true })
  }
}

// ------------------------------------------------------------ the mark
// On load the tile settles in and the sail fills out from the mast; hovering
// makes it flutter. After setup, the mark is already in place: no replay.
const mark = $('mark')
const sail = mark.querySelector('.sail')
function sailIn() {
  if (fromSetup || reduced()) return
  animate(mark.querySelector('.badge'), [{ transform: 'scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { spring: 'pop', fill: 'backwards' })
  animate(sail, [{ transform: 'scaleX(.05) skewY(10deg)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }],
    { spring: { stiffness: 150, damping: 11 }, delay: 140, fill: 'backwards' })
}
let flutterAt = 0
mark.addEventListener('pointerenter', () => {
  if (reduced() || performance.now() - flutterAt < 900) return
  flutterAt = performance.now()
  animate(sail, [
    { transform: 'none' }, { transform: 'skewY(-7deg) scaleX(.93)', offset: 0.2 }, { transform: 'skewY(4deg) scaleX(1.03)', offset: 0.45 },
    { transform: 'skewY(-2deg) scaleX(.99)', offset: 0.7 }, { transform: 'none' }
  ], { duration: 900, easing: 'ease-out', fill: 'none' })
})

// ------------------------------------------------------------ apply everything
export async function apply(next, { tilesToo = true } = {}) {
  const before = settings
  const oldKey = lookKey()
  const ghost = applied ? ghostOfBackdrop() : null
  settings = next
  const theme = themeOf(next)
  let bg = next.bg
  if (bg === 'photo' && !localStorage.getItem('helm.ntp.lqip')) bg = 'glow'
  Object.assign(root.dataset, {
    theme, tone: theme, bg, glow: next.glow, motion: next.motion, solid: next.solid, logo: next.logo,
    boat: String(next.boat), clock: String(next.clock), shortcuts: String(next.shortcuts), rows: String(next.rows)
  })
  if (bg !== 'glow') root.style.removeProperty('--poster')
  else {
    const poster = localStorage.getItem(posterKey(next))
    if (poster) {
      root.style.setProperty('--poster', `url("${poster}")`)
      delete root.dataset.poster
    } else if (next.glow !== 'helm' || theme !== 'dark') root.dataset.poster = 'none'
    else delete root.dataset.poster
  }
  applyGlow({ ...next, bg })
  applyPhoto({ ...next, bg })
  applyTileArt(next)
  search.ring.setColors(ringColors(bg === 'glow' ? GLOW_PALETTES[next.glow] : null))
  applyClock(next)
  applyBoat(next)
  search.update()
  if (ghost && lookKey() !== oldKey) fadeGhost(ghost)
  applied = true
  const tilesChanged = ['shortcuts', 'source', 'rows'].some(key => before[key] !== next[key])
  if (tilesToo && (tilesChanged || before === next)) await tiles.render()
}
let applied = false

// ------------------------------------------------------------ start
apply(settings)
sailIn()

// Setup can say the user turned the glow off ("Pick your look"); the page
// can't read that browser pref, so the hand-off URL carries it. That one is the
// user's choice, so it is saved.
const glowOff = fromSetup && handoff.get('glow') === 'off'
if (fromSetup) {
  const pill = document.getElementById('search')
  pill.dataset.still = 'true'
  search.input.addEventListener('blur', () => delete pill.dataset.still, { once: true })
  search.input.focus()
  // A reload shouldn't replay the hand-off.
  setTimeout(() => history.replaceState(null, '', location.pathname), 1000)
}

// The synced settings win over the local copy (they may have changed elsewhere).
const synced = load().then(async fresh => {
  if (glowOff) fresh = await save({ bg: 'solid', solid: 'ink' })
  if (JSON.stringify(fresh) !== JSON.stringify(settings)) await apply(fresh, { tilesToo: !forcedTheme })
  return fresh
})

// After the dark hand-off frame is on screen (glow drawn too), blend to the
// user's own theme with the usual 400 ms crossfade.
if (forcedTheme) {
  // rAF can run before the first frame is presented, so wait for the browser's
  // own first-paint entry, then one more frame.
  const painted = new Promise(resolve => {
    if (performance.getEntriesByType('paint').length) return resolve()
    new PerformanceObserver((list, observer) => { observer.disconnect(); resolve() }).observe({ type: 'paint' })
  })
  Promise.all([synced, glowMounting, painted]).then(() => new Promise(requestAnimationFrame)).then(() => new Promise(requestAnimationFrame)).then(() => {
    forcedTheme = null
    root.dataset.handoff = 'blended'
    apply({ ...settings }, { tilesToo: false })
  })
}
onChange(change => {
  if (change.settings && JSON.stringify(change.settings) !== JSON.stringify(settings)) apply(change.settings)
  else if (change.shortcuts) tiles.render()
})
// Helm's search engine can change in Settings while this tab sits in the
// background, so ask again whenever the page comes back.
const checkEngine = () => refreshBrowserEngine().then(changed => changed && search.update())
checkEngine()
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkEngine())
addEventListener('pageshow', event => event.persisted && checkEngine())
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (settings.theme === 'system') apply({ ...settings }, { tilesToo: false })
})

// ------------------------------------------------------------ customize
let panel = null
$('customize').addEventListener('click', async () => {
  panel ??= (await import('./ntp-customize.js')).mountCustomize({
    getSettings,
    async change(patch) {
      const next = await save(patch)
      await apply(next)
      return next
    },
    apply,
    photoChanged,
    setScrims,
    tiles,
    button: $('customize')
  })
  panel.toggle()
})

window.helmNtp = { get settings() { return settings }, search, tiles }
document.body.dataset.ready = 'true'
