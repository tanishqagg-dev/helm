// New tab settings. chrome.storage.sync is the source of truth; a copy goes to
// localStorage so ntp-boot.js can draw the right look before the first paint.
// The user's own photo never syncs: it lives in this profile's IndexedDB.

export const DEFAULTS = Object.freeze({
  theme: 'system',      // 'system' | 'light' | 'dark'
  bg: 'glow',           // 'glow' | 'solid' | 'photo'
  glow: 'helm',         // 'helm' | 'ocean' | 'sunset' | 'mono'
  motion: 'live',       // 'live' | 'still'
  solid: 'ink',         // key of SOLIDS
  dim: 0.2,             // photo dim, 0 to 0.7
  shortcuts: true,
  source: 'top',        // 'top' (most visited) | 'custom' (my shortcuts)
  rows: 1,              // 1 | 2
  engine: 'default',    // key of ENGINES; 'default' follows Helm's search engine
  suggest: true,        // fetch suggestions while typing
  clock: false,         // clock and greeting
  boat: true,           // the Paper Boat
  logo: 'wordmark'      // 'wordmark' | 'glyph' | 'hidden'
})

// Each solid is a pair: one tone in dark mode, its partner in light mode.
// The colours themselves live in newtab.css ([data-solid=…]).
export const SOLIDS = {
  ink: { dark: 'Ink', light: 'Paper' },
  midnight: { dark: 'Midnight', light: 'Mist' },
  graphite: { dark: 'Graphite', light: 'Fog' },
  harbor: { dark: 'Harbor', light: 'Sea glass' }
}

export const ENGINES = {
  // Helm's own search engine (Settings > Search engine). Its name and URLs come
  // from chrome.search.getDefault, which only Helm has; see browserEngine().
  default: { name: 'Same as Helm', search: null, suggest: null },
  google: {
    name: 'Google',
    search: q => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    suggest: q => `https://www.google.com/complete/search?client=chrome&q=${encodeURIComponent(q)}&hl=${encodeURIComponent(navigator.language || 'en')}`
  },
  duckduckgo: {
    name: 'DuckDuckGo',
    search: q => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
    suggest: q => `https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list`
  },
  bing: {
    name: 'Bing',
    search: q => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
    suggest: q => `https://www.bing.com/osjson.aspx?query=${encodeURIComponent(q)}&language=${encodeURIComponent(navigator.language || 'en')}`
  },
  brave: {
    name: 'Brave',
    search: q => `https://search.brave.com/search?q=${encodeURIComponent(q)}`,
    suggest: q => `https://search.brave.com/api/suggest?q=${encodeURIComponent(q)}`
  },
}

// ------------------------------------------------------------ Helm's engine
//
// chrome.search.getDefault (a Helm addition, built-in extensions only) gives
// the engine's name and its URLs with %s for the text. The last answer is kept
// in localStorage so the placeholder is right on the first paint; until the
// first answer, it is Google, Helm's default. Searches still go through
// chrome.search.query, so the browser builds the exact request.
const ENGINE_MIRROR = 'helm.engine'
const fill = (template, q) => template.replace('%s', encodeURIComponent(q))

function engineFrom(info) {
  if (!info?.name || !info.searchUrl) return null
  return {
    name: info.name,
    keyword: info.keyword || '',
    search: null,
    suggest: info.suggestUrl ? q => fill(info.suggestUrl, q) : null,
    info
  }
}

let helmEngine = (() => {
  try { return engineFrom(JSON.parse(localStorage.getItem(ENGINE_MIRROR) || 'null')) } catch { return null }
})() || { ...ENGINES.google, search: null, info: null }

export const browserEngine = () => helmEngine

// Asks the browser again; true if the engine changed. Without the API (Helm
// Core loaded into another Chromium) the guess stays as it is.
export async function refreshBrowserEngine() {
  if (typeof chrome.search?.getDefault !== 'function') return false
  let next = null
  try { next = engineFrom(await chrome.search.getDefault()) } catch {}
  if (!next) return false
  const changed = JSON.stringify(next.info) !== JSON.stringify(helmEngine.info)
  helmEngine = next
  try { localStorage.setItem(ENGINE_MIRROR, JSON.stringify(next.info)) } catch {}
  return changed
}

// The engine a search box uses for these settings.
export const engineFor = settings => settings.engine === 'default' ? helmEngine : ENGINES[settings.engine]

const KEY = 'ntp'
const MIRROR = 'helm.ntp'
export const SHORTCUTS_KEY = 'ntp:shortcuts'
export const HIDDEN_KEY = 'ntp:hidden'
export const MAX_SHORTCUTS = 10

const pick = (value, allowed, fallback) => allowed.includes(value) ? value : fallback

// Anything unknown or out of range falls back to the default.
export function clean(raw = {}) {
  const s = { ...DEFAULTS }
  s.theme = pick(raw.theme, ['system', 'light', 'dark'], s.theme)
  s.bg = pick(raw.bg, ['glow', 'solid', 'photo'], s.bg)
  s.glow = pick(raw.glow, ['helm', 'ocean', 'sunset', 'mono'], s.glow)
  s.motion = pick(raw.motion, ['live', 'still'], s.motion)
  s.solid = pick(raw.solid, Object.keys(SOLIDS), s.solid)
  s.dim = Number.isFinite(raw.dim) ? Math.min(0.7, Math.max(0, raw.dim)) : s.dim
  for (const flag of ['shortcuts', 'suggest', 'clock', 'boat']) s[flag] = typeof raw[flag] === 'boolean' ? raw[flag] : s[flag]
  s.source = pick(raw.source, ['top', 'custom'], s.source)
  s.rows = pick(raw.rows, [1, 2], s.rows)
  s.engine = pick(raw.engine, Object.keys(ENGINES), s.engine)
  s.logo = pick(raw.logo, ['wordmark', 'glyph', 'hidden'], s.logo)
  return s
}

export function mirrored() {
  try { return clean(JSON.parse(localStorage.getItem(MIRROR) || '{}')) } catch { return { ...DEFAULTS } }
}

function mirror(settings) {
  try { localStorage.setItem(MIRROR, JSON.stringify(settings)) } catch {}
}

export async function load() {
  const stored = await chrome.storage.sync.get(KEY).catch(() => ({}))
  const settings = clean(stored[KEY])
  mirror(settings)
  return settings
}

export async function save(patch) {
  const current = clean((await chrome.storage.sync.get(KEY).catch(() => ({})))[KEY] || mirrored())
  const next = clean({ ...current, ...patch })
  mirror(next)
  await chrome.storage.sync.set({ [KEY]: next })
  return next
}

// Reset restores every setting. Your shortcuts and your photo stay stored, so
// picking them again brings them back.
export async function reset() {
  mirror({ ...DEFAULTS })
  await chrome.storage.sync.set({ [KEY]: { ...DEFAULTS } })
  return { ...DEFAULTS }
}

export function onChange(callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return
    if (changes[KEY]) {
      const next = clean(changes[KEY].newValue)
      mirror(next)
      callback({ settings: next })
    }
    if (changes[SHORTCUTS_KEY] || changes[HIDDEN_KEY]) callback({ shortcuts: true })
  })
}

// Theme: 'dark' or 'light' for the page's surfaces.
export function themeFor(settings) {
  if (settings.theme !== 'system') return settings.theme
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// ------------------------------------------------------------ shortcuts

export async function customShortcuts() {
  const stored = await chrome.storage.sync.get(SHORTCUTS_KEY).catch(() => ({}))
  return Array.isArray(stored[SHORTCUTS_KEY]) ? stored[SHORTCUTS_KEY].filter(item => item && /^https?:/i.test(item.url)).slice(0, MAX_SHORTCUTS) : []
}

export function saveShortcuts(list) {
  return chrome.storage.sync.set({ [SHORTCUTS_KEY]: list.slice(0, MAX_SHORTCUTS).map(({ title, url }) => ({ title: String(title || '').slice(0, 80), url })) })
}

export async function hiddenSites() {
  const stored = await chrome.storage.sync.get(HIDDEN_KEY).catch(() => ({}))
  return Array.isArray(stored[HIDDEN_KEY]) ? stored[HIDDEN_KEY] : []
}

export function saveHidden(list) {
  return chrome.storage.sync.set({ [HIDDEN_KEY]: list.slice(-50) })
}

// ------------------------------------------------------------ photo (local only)

const DB = 'helm-ntp'
const STORE = 'files'
const PHOTO = 'photo'
export const PHOTO_LQIP = 'helm.ntp.lqip'
export const PHOTO_SCRIM = 'helm.ntp.scrim'

function db() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function tx(mode, run) {
  const handle = await db()
  return new Promise((resolve, reject) => {
    const t = handle.transaction(STORE, mode)
    const request = run(t.objectStore(STORE))
    t.oncomplete = () => { handle.close(); resolve(request?.result) }
    t.onerror = () => { handle.close(); reject(t.error) }
  })
}

export const getPhoto = () => tx('readonly', store => store.get(PHOTO)).catch(() => null)

export async function putPhoto(record) {
  await tx('readwrite', store => store.put(record, PHOTO))
  try {
    localStorage.setItem(PHOTO_LQIP, record.lqip)
    localStorage.setItem(PHOTO_SCRIM, JSON.stringify(record.scrim))
  } catch {}
}

export async function deletePhoto() {
  await tx('readwrite', store => store.delete(PHOTO)).catch(() => {})
  localStorage.removeItem(PHOTO_LQIP)
  localStorage.removeItem(PHOTO_SCRIM)
}

// sRGB channel (0-255) to linear, and relative luminance.
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)

// The brightest and darkest tenth of a region of the photo (as shown, cover-fit).
function extremes(data, width, height, box) {
  const values = []
  const [x0, y0, x1, y1] = box.map((v, i) => Math.round(v * (i % 2 ? height : width)))
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4
      values.push([data[i], data[i + 1], data[i + 2]])
    }
  }
  values.sort((a, b) => luminance(a) - luminance(b))
  return { hi: values[Math.floor(values.length * 0.9)] || [0, 0, 0], lo: values[Math.floor(values.length * 0.1)] || [0, 0, 0] }
}

// How much scrim a region needs, after the user's dim, for 4.5:1 text.
// 'dark' tone: Paper text over black (background L ≤ 0.16, target 0.183).
// 'light' tone: Ink text over white (background L ≥ 0.25, target 0.211).
// ntp-boot.js has a copy of this function; keep them the same.
export function scrimAlpha(tone, region, dim) {
  const base = (tone === 'dark' ? region.hi : region.lo).map(v => v * (1 - dim))
  for (let a = 0; a < 0.9; a += 0.01) {
    const c = tone === 'dark' ? base.map(v => v * (1 - a)) : base.map(v => v + a * (255 - v))
    if (tone === 'dark' ? luminance(c) <= 0.16 : luminance(c) >= 0.25) return Number(a.toFixed(2))
  }
  return 0.9
}

// Downscale to the screen's size (at most 3200 px on the long side), JPEG,
// plus a 32 px preview for the first paint and what text over it needs.
export async function preparePhoto(file) {
  const bitmap = await createImageBitmap(file)
  const longest = Math.min(3200, Math.round(Math.max(screen.width, screen.height) * Math.min(devicePixelRatio, 2)))
  const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 })

  const small = new OffscreenCanvas(32, Math.max(1, Math.round(32 * height / width)))
  small.getContext('2d').drawImage(bitmap, 0, 0, small.width, small.height)
  const lqipBlob = await small.convertToBlob({ type: 'image/jpeg', quality: 0.7 })
  const lqip = await new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(lqipBlob)
  })

  // Measure on a 160 px copy, laid out like the page shows it (cover, 16:10).
  const probe = new OffscreenCanvas(160, 100)
  const p = probe.getContext('2d', { willReadFrequently: true })
  const cover = Math.max(160 / bitmap.width, 100 / bitmap.height)
  p.drawImage(bitmap, (160 - bitmap.width * cover) / 2, (100 - bitmap.height * cover) / 2, bitmap.width * cover, bitmap.height * cover)
  const { data } = p.getImageData(0, 0, 160, 100)
  const regions = {
    center: extremes(data, 160, 100, [0.24, 0.12, 0.76, 0.86]),  // logo, search box, tiles
    corner: extremes(data, 160, 100, [0, 0, 0.3, 0.14]),         // clock and greeting
    edge: extremes(data, 160, 100, [0.7, 0.82, 1, 1])            // customize button
  }
  // Light text or dark text, whichever needs less scrim on the photo as it is.
  const tone = scrimAlpha('dark', regions.center, 0) <= scrimAlpha('light', regions.center, 0) ? 'dark' : 'light'
  const scrim = { tone, ...regions }
  bitmap.close()
  return { blob, width, height, lqip, scrim, name: String(file.name || 'Photo').slice(0, 80), at: Date.now() }
}
