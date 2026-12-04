// Restyle this site (⌘E > Restyle this site, or the page's right-click
// menu): a tint, a font, a text size and width, Dark page, hidden items and
// your own CSS for the site in the active tab. Every change is saved at once
// in helium.helm.restyle.sites, and each tab of the site follows it
// (helm_site_filters.h). Served at chrome://helm-restyle.top-chrome;
// HelmRestyleHandler does the work.
import { call } from './host.js'

const $ = id => document.getElementById(id)
const send = (message, ...args) => chrome.send(message, args)

// The colour a page's lightest background turns at full strength.
const TINTS = [
  { name: 'Linen', value: '#f3ead8' },
  { name: 'Sun', value: '#f6edc4' },
  { name: 'Sage', value: '#e1ead9' },
  { name: 'Harbour', value: '#dce7f1' },
  { name: 'Iris', value: '#e7e2f3' },
  { name: 'Rose', value: '#f4e1e1' },
]
const WIDTHS = [
  { label: "Site's own", value: 0 },
  { label: 'Wide', value: 90 },
  { label: 'Medium', value: 72 },
  { label: 'Narrow', value: 58 },
]
const SIZES = [80, 90, 100, 110, 120, 135, 150]
const DEFAULTS = { tint: '', tint_strength: 100, dark_wash: false, font: '', text_size: 100, width: 0, css: '' }
const MAX_CSS = 100 * 1024
// WCAG AA for body text. A wash never takes the page's text below this,
// or below what the page had if it was already lower.
const MIN_CONTRAST = 4.5

let st = null          // helmRestyleState
let key = ''           // where this site's restyle is saved now ('' = nowhere)
let entry = { ...DEFAULTS }
let wholeSite = true
let measured = null    // { text: [r,g,b], bg: [r,g,b] } as the page sets them
let undo = null        // the restyle before Reset, until the next change
let hiddenItems = []
let saveTimer = 0

// --- Saving -----------------------------------------------------------------

const targetKey = () => (wholeSite ? st.site : st.host)
const scopeName = () => (wholeSite ? `${st.site} and its subdomains` : st.host)

// Only what differs from the site's own look, so the pref stays small.
function clean(e) {
  const out = { subdomains: wholeSite }
  if (e.tint && e.tint_strength > 0) Object.assign(out, { tint: e.tint, tint_strength: e.tint_strength, dark_wash: !!e.dark_wash })
  if (e.font) out.font = e.font
  if (e.text_size !== 100) out.text_size = e.text_size
  if (e.width) out.width = e.width
  if (e.css.trim()) out.css = e.css
  return Object.keys(out).length > 1 ? out : null
}

function save(delay = 0) {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const target = targetKey()
    const value = clean(entry)
    send('helmRestyleSave', target, value, key)
    key = value ? target : ''
  }, delay)
}

function change(fields, delay = 0) {
  Object.assign(entry, fields)
  if (undo && !fields.__keepUndo) undo = null
  save(delay)
  render()
}

// --- Contrast ---------------------------------------------------------------

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))

// The same table filter helm_site_filters.cc builds: light pages move their
// top quarter toward the tint, dark ones lift their bottom quarter.
function washed(rgb, tint, strength, dark) {
  const s = strength / 100
  return rgb.map((c, i) => {
    const v = c / 255, t = tint[i] / 255
    let out
    if (!dark) {
      const end = 1 - s * (1 - t)
      out = v <= 0.75 ? v : 0.75 + (v - 0.75) / 0.25 * (end - 0.75)
    } else {
      const start = s * t * 0.15
      out = v >= 0.25 ? v : start + v / 0.25 * (0.25 - start)
    }
    return Math.round(out * 255)
  })
}

// The page's colours as you see them now: Dark page darkens a light page.
function seen() {
  if (!measured) return null
  let { text, bg } = measured
  if (st.dark && lum(bg) > 0.4) {
    text = text.map(c => 255 - c)
    bg = bg.map(c => 255 - c)
  }
  return { text, bg }
}

const isDarkPage = () => { const s = seen(); return !!s && lum(s.bg) < 0.2 }

function contrastAt(strength) {
  const s = seen()
  if (!s || !entry.tint) return null
  const t = hex(entry.tint), dark = isDarkPage()
  return ratio(washed(s.text, t, strength, dark), washed(s.bg, t, strength, dark))
}

// The strongest wash that keeps text readable.
function maxStrength() {
  const s = seen()
  if (!s || !entry.tint) return 100
  const floor = Math.min(MIN_CONTRAST, ratio(s.text, s.bg))
  for (let v = 100; v >= 10; v--) if (contrastAt(v) >= floor - 0.005) return v
  return 10
}

// --- Rendering --------------------------------------------------------------

function radio(el, on) { el.setAttribute('aria-checked', String(on)); el.tabIndex = on ? 0 : -1 }

function renderTint() {
  const box = $('swatches')
  if (!box.childElementCount) {
    const none = document.createElement('button')
    none.type = 'button'; none.className = 'swatch none'; none.dataset.value = ''
    none.setAttribute('role', 'radio'); none.setAttribute('aria-label', 'No tint'); none.title = 'No tint'
    box.append(none)
    for (const t of TINTS) {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'swatch'; b.dataset.value = t.value
      b.style.setProperty('--c', t.value)
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', t.name); b.title = t.name
      box.append(b)
    }
    const custom = document.createElement('label')
    custom.className = 'swatch custom'; custom.title = 'Any colour'
    custom.setAttribute('role', 'radio'); custom.dataset.value = 'custom'
    const input = document.createElement('input')
    input.type = 'color'; input.id = 'custom'; input.setAttribute('aria-label', 'Any colour')
    custom.append(input)
    box.append(custom)
    box.addEventListener('click', e => {
      const b = e.target.closest('button.swatch')
      if (!b) return
      change({ tint: b.dataset.value, dark_wash: isDarkPage() })
      clampStrength()
    })
    input.addEventListener('input', () => { change({ tint: input.value, dark_wash: isDarkPage() }, 120); clampStrength() })
  }
  const preset = TINTS.some(t => t.value === entry.tint)
  for (const el of box.children) {
    const v = el.dataset.value
    radio(el, v === 'custom' ? (!!entry.tint && !preset) : v === entry.tint)
  }
  if (entry.tint && !preset) {
    $('custom').value = entry.tint
    box.lastElementChild.style.background = entry.tint
  } else {
    box.lastElementChild.style.background = ''
  }
  $('strength-row').hidden = !entry.tint
  $('strength').value = entry.tint_strength
  $('strength-out').textContent = `${entry.tint_strength}%`
  renderContrast()
}

function renderContrast(held = false) {
  const hint = $('contrast')
  hint.dataset.tone = held ? 'held' : ''
  if (!entry.tint) { hint.textContent = "Washes the lightest colours, mostly backgrounds. Text and darker colours stay as they are."; return }
  const now = contrastAt(entry.tint_strength)
  if (now === null) { hint.textContent = 'Text contrast: not measured on this page.'; return }
  const before = ratio(seen().text, seen().bg)
  hint.textContent = held
    ? `Held at ${entry.tint_strength}% so text stays readable (${now.toFixed(1)}:1).`
    : `Text contrast ${now.toFixed(1)}:1, was ${before.toFixed(1)}:1.`
}

function clampStrength() {
  const max = maxStrength()
  if (entry.tint && entry.tint_strength > max) {
    entry.tint_strength = max
    save()
    renderTint()
    renderContrast(true)
    return true
  }
  return false
}

function renderText() {
  const font = $('font')
  if (entry.font && ![...font.options].some(o => o.value === entry.font)) {
    const o = new Option(entry.font, entry.font)
    $('installed').prepend(o)
  }
  font.value = entry.font
  $('size').textContent = `${entry.text_size}%`
  $('smaller').disabled = entry.text_size <= SIZES[0]
  $('larger').disabled = entry.text_size >= SIZES[SIZES.length - 1]
  const box = $('width')
  if (!box.childElementCount) {
    for (const w of WIDTHS) {
      const b = document.createElement('button')
      b.type = 'button'; b.textContent = w.label; b.dataset.value = String(w.value)
      b.setAttribute('role', 'radio')
      if (w.value) b.title = `Lines stop at about ${w.value} characters`
      box.append(b)
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('button')
      if (b) change({ width: Number(b.dataset.value) })
    })
  }
  for (const b of box.children) radio(b, Number(b.dataset.value) === entry.width)
}

function renderPage() {
  $('dark').checked = st.dark
  $('dark-sub').textContent = st.darkEverywhere
    ? 'Dark pages are on for every site'
    : `Only on ${st.filterHost}`
  if (!st.ublock) {
    $('hidden-sub').textContent = 'Turn on uBlock Origin to hide items'
    $('pick').disabled = true
  } else {
    $('pick').disabled = false
    $('hidden-sub').textContent = hiddenItems.length === 1 ? '1 item on this site'
      : hiddenItems.length ? `${hiddenItems.length} items on this site` : 'None on this site'
  }
  const list = $('hidden')
  list.replaceChildren(...hiddenItems.map(item => {
    const li = document.createElement('li')
    const code = document.createElement('code')
    code.textContent = item.selector; code.title = item.line
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'quiet'; b.textContent = 'Show'
    b.setAttribute('aria-label', `Show ${item.selector} again`)
    b.addEventListener('click', () => {
      send('helmRestyleUnhide', [item.line])
      hiddenItems = hiddenItems.filter(i => i !== item)
      status('It shows again as the page reloads.')
      renderPage()
    })
    li.append(code, b)
    return li
  }))
}

function renderCss() {
  const css = $('css')
  if (document.activeElement !== css) css.value = entry.css
  const lines = entry.css.trim() ? entry.css.trim().split('\n').length : 0
  $('css-count').textContent = lines ? (lines === 1 ? '1 line' : `${lines} lines`) : ''
  $('css-warn').textContent = `Runs only on ${scopeName()}. It can change anything on those pages, so only paste CSS you trust.`
}

function render() {
  $('site').textContent = targetKey()
  const site = $('scope-site'), host = $('scope-host')
  site.textContent = st.site === st.host ? 'This site and subdomains' : `All of ${st.site}`
  host.textContent = st.site === st.host ? `Only ${st.host}` : `Only ${st.host}`
  radio(site, wholeSite); radio(host, !wholeSite)
  $('off').hidden = st.enabled
  renderTint(); renderText(); renderPage(); renderCss()
  const reset = $('reset')
  reset.textContent = undo ? 'Undo reset' : 'Reset'
  reset.disabled = !undo && !clean(entry)
}

function status(text, tone = '') {
  const el = $('status')
  el.textContent = text
  el.dataset.tone = tone
}

// --- Import and export ------------------------------------------------------

// The settings an export carries, without the CSS.
function settingsOf(e) {
  const c = clean(e) || { subdomains: wholeSite }
  delete c.css
  return c
}

async function exportFile() {
  const site = targetKey()
  const json = JSON.stringify({ helm_restyle: 1, site, ...(clean(entry) || { subdomains: wholeSite }) }, null, 2) + '\n'
  const css = `/* helm-restyle ${JSON.stringify({ site, ...settingsOf(entry) })} */\n${entry.css.trim()}\n`
  const r = await call('helmRestyleExport', `${site}-restyle.json`, json, css)
  if (r?.ok) status(`Saved ${r.name}`)
  else if (r && r.name) status(`Couldn't save ${r.name}`, 'error')
}

const SETTINGS_RE = /\/\*\s*helm-restyle\s+(\{[\s\S]*?\})\s*\*\/\s*/

// A file's restyle, checked field by field. Unknown fields are ignored.
function parseFile(name, text) {
  let data = null, css = null
  if (/\.json$/i.test(name) || /^\s*\{/.test(text)) {
    data = JSON.parse(text)
    if (!data || typeof data !== 'object') throw new Error('not a restyle')
    css = typeof data.css === 'string' ? data.css : ''
  } else {
    const m = SETTINGS_RE.exec(text)
    data = m ? JSON.parse(m[1]) : {}
    css = (m ? text.replace(SETTINGS_RE, '') : text).trim()
  }
  const out = { ...DEFAULTS }
  if (typeof data.tint === 'string' && /^#[0-9a-f]{6}$/i.test(data.tint)) out.tint = data.tint.toLowerCase()
  if (Number.isInteger(data.tint_strength)) out.tint_strength = Math.min(100, Math.max(0, data.tint_strength))
  if (typeof data.dark_wash === 'boolean') out.dark_wash = data.dark_wash
  if (typeof data.font === 'string' && data.font.length <= 100) out.font = data.font
  if (Number.isInteger(data.text_size)) out.text_size = Math.min(200, Math.max(50, data.text_size))
  if (Number.isInteger(data.width) && (data.width === 0 || (data.width >= 30 && data.width <= 200))) out.width = data.width
  out.css = String(css || '').slice(0, MAX_CSS)
  return { entry: out, site: typeof data.site === 'string' ? data.site : '', subdomains: typeof data.subdomains === 'boolean' ? data.subdomains : null }
}

const fontName = f => ({ '': "Site's own", system: 'System', serif: 'Serif', mono: 'Mono' })[f] ?? f
const widthName = w => (WIDTHS.find(x => x.value === w)?.label ?? `${w} characters`)
const tintName = t => (TINTS.find(x => x.value === t)?.name ?? t)

// What applying `next` would change, in words.
function describe(next) {
  const out = []
  if (next.tint !== entry.tint || (next.tint && next.tint_strength !== entry.tint_strength)) {
    out.push(next.tint ? `Tint: ${tintName(next.tint)} at ${next.tint_strength}%` : 'Tint: none')
  }
  if (next.font !== entry.font) out.push(`Font: ${fontName(next.font)}`)
  if (next.text_size !== entry.text_size) out.push(`Text size: ${next.text_size}%`)
  if (next.width !== entry.width) out.push(`Text width: ${widthName(next.width)}`)
  if (next.css.trim() !== entry.css.trim()) {
    const n = next.css.trim() ? next.css.trim().split('\n').length : 0
    out.push(n ? `Your CSS: ${n === 1 ? '1 line' : `${n} lines`}, replacing ${entry.css.trim() ? 'yours' : 'none'}` : 'Your CSS: removed')
  }
  return out
}

let pending = null

async function importFile() {
  const r = await call('helmRestyleImport')
  if (!r?.ok) { if (r?.name) status(`Couldn't read ${r.name}`, 'error'); return }
  let parsed
  try { parsed = parseFile(r.name, r.text) } catch { status(`${r.name} isn't a restyle file`, 'error'); return }
  const changes = describe(parsed.entry)
  $('preview-name').textContent = r.name
  $('preview-from').textContent = parsed.site && parsed.site !== targetKey()
    ? `Made for ${parsed.site}. Applying it changes ${scopeName()}:`
    : `Applying it changes ${scopeName()}:`
  $('preview-list').replaceChildren(...(changes.length ? changes : ["Nothing. It matches this site's restyle."]).map(t => {
    const li = document.createElement('li'); li.textContent = t; return li
  }))
  $('preview-apply').disabled = !changes.length
  pending = parsed.entry
  $('panel').hidden = true
  $('preview').hidden = false
  $(changes.length ? 'preview-apply' : 'preview-cancel').focus()
}

function closePreview() {
  pending = null
  $('preview').hidden = true
  $('panel').hidden = false
}

// --- Wiring -----------------------------------------------------------------

async function measure() {
  try { measured = await call('helmRestyleMeasure') } catch { measured = null }
  if (measured && entry.tint) {
    // A dark site gets the dark wash, which lifts its background instead.
    const dark = isDarkPage()
    if (dark !== !!entry.dark_wash) { entry.dark_wash = dark; if (key) save() }
    if (!clampStrength()) renderContrast()
  } else {
    renderContrast()
  }
}

async function loadHidden() {
  if (!st?.ublock) return
  try { hiddenItems = await call('helmRestyleHidden') } catch { hiddenItems = [] }
  renderPage()
}

let fontsLoaded = false
async function loadFonts() {
  if (fontsLoaded) return
  fontsLoaded = true
  const names = await call('helmRestyleFonts')
  const group = $('installed')
  const have = new Set([...group.children].map(o => o.value))
  group.append(...names.filter(n => !have.has(n)).map(n => new Option(n, n)))
  $('font').value = entry.font
}

function wire() {
  $('scope-site').addEventListener('click', () => { if (!wholeSite) { wholeSite = true; save(); render() } })
  $('scope-host').addEventListener('click', () => { if (wholeSite) { wholeSite = false; save(); render() } })
  $('strength').addEventListener('input', e => {
    const v = Number(e.target.value), max = maxStrength()
    change({ tint_strength: Math.min(v, max) }, 60)
    if (v > max) { e.target.value = max; renderContrast(true) }
  })
  $('font').addEventListener('focus', loadFonts)
  $('font').addEventListener('pointerdown', loadFonts)
  $('font').addEventListener('change', e => change({ font: e.target.value }))
  const step = d => {
    const i = SIZES.indexOf(entry.text_size)
    const next = i === -1 ? 100 : SIZES[Math.min(SIZES.length - 1, Math.max(0, i + d))]
    change({ text_size: next })
  }
  $('smaller').addEventListener('click', () => step(-1))
  $('larger').addEventListener('click', () => step(1))
  $('dark').addEventListener('change', e => {
    st.dark = e.target.checked
    send('helmRestyleDark', st.dark)
    render()
    // The page redraws dark; measure what it shows then.
    setTimeout(measure, 400)
  })
  $('pick').addEventListener('click', () => { send('helmRestylePick'); status('Click the item on the page, then Create.') })
  $('css').addEventListener('input', e => {
    if (e.target.value.length > MAX_CSS) { e.target.value = e.target.value.slice(0, MAX_CSS); status("That's the most CSS one site can have.", 'error') }
    change({ css: e.target.value }, 250)
  })
  $('css').addEventListener('keydown', e => {
    // Tab indents inside the editor; ⇧Tab still leaves it.
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      document.execCommand('insertText', false, '  ')
    }
  })
  $('export').addEventListener('click', exportFile)
  $('import').addEventListener('click', importFile)
  $('reset').addEventListener('click', () => {
    if (undo) {
      const back = undo
      undo = null
      change({ ...back, __keepUndo: true })
      delete entry.__keepUndo
      status('')
    } else {
      undo = { ...entry }
      change({ ...DEFAULTS, __keepUndo: true })
      delete entry.__keepUndo
      status(`${targetKey()} is back to its own look.`)
    }
    render()
  })
  $('done').addEventListener('click', () => send('helmRestyleClose'))
  $('preview-cancel').addEventListener('click', closePreview)
  $('preview-apply').addEventListener('click', () => {
    const next = pending
    closePreview()
    if (!next) return
    change({ ...next })
    clampStrength()
    measure()
    status('Imported.')
  })
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    if (!$('preview').hidden) { closePreview(); return }
    send('helmRestyleClose')
  })
  // Back from the page (after the picker, say): its hidden items may differ.
  window.addEventListener('focus', loadHidden)
}

// The site in the active tab, and everything the panel shows about it.
async function load() {
  st = await call('helmRestyleState')
  undo = null
  hiddenItems = []
  measured = null
  closePreview()
  status('')
  if (st.error) {
    $('panel').hidden = true
    $('error').textContent = st.error
    $('error').hidden = false
    return false
  }
  $('panel').hidden = false
  $('error').hidden = true
  key = st.key || ''
  const saved = key ? st.sites[key] : null
  entry = { ...DEFAULTS, ...(saved || {}) }
  delete entry.subdomains
  wholeSite = saved ? saved.subdomains === true : true
  $('css').value = entry.css
  render()
  return true
}

async function start() {
  wire()
  const ok = await load()
  send('helmRestyleShow')
  if (ok) { measure(); loadHidden() }
  // The browser keeps this page for the next time the panel opens, maybe
  // on another site: start again from that tab each time it's shown.
  let stale = false
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { stale = true; return }
    if (!stale) return
    stale = false
    if (await load()) { measure(); loadHidden() }
  })
}

start()
