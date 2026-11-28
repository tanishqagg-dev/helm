// The Customize panel (pencil, bottom right). Loaded on first click, with its
// own stylesheet. Every control applies at once and is saved to
// this page's storage; the photo stays in this profile's IndexedDB.
import { glowSwatches } from './glow.js'
import { icon } from './icons.js'
import { animate, reduced, stagger } from './motion.js'
import * as host from './host.js'
import { DEFAULTS, SOLIDS, browserEngine, deletePhoto, getPhoto, preparePhoto, putPhoto, reset, themeFor } from './ntp-settings.js'

const GLOWS = [['helm', 'Helm'], ['ocean', 'Ocean'], ['sunset', 'Sunset'], ['mono', 'Mono']]

function loadStyles() {
  return new Promise(resolve => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'ntp-customize.css'
    link.onload = link.onerror = resolve
    document.head.append(link)
  })
}

const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value
    else if (key === 'html') node.innerHTML = value
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else if (value === true) node.setAttribute(key, '')
    else if (value !== false && value != null) node.setAttribute(key, value)
  }
  node.append(...children.filter(child => child != null))
  return node
}

// A row of radio buttons drawn as a segmented control.
// Where each group's thumb was before the last re-render, so it can slide on.
const thumbs = new Map()
function segmented(label, name, options, current, onPick) {
  const group = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': label, 'data-name': name })
  group.append(el('span', { class: 'seg-thumb', 'aria-hidden': 'true' }))
  for (const [value, text] of options) {
    const id = `cz-${name}-${value}`
    const input = el('input', { type: 'radio', name: `cz-${name}`, id, value: String(value) })
    input.checked = String(current) === String(value)
    input.addEventListener('change', () => input.checked && onPick(value))
    group.append(input, el('label', { for: id }, text))
  }
  return group
}

function toggle(label, detail, checked, onFlip) {
  const id = `cz-sw-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`
  const input = el('input', { type: 'checkbox', role: 'switch', id, class: 'switch' })
  input.checked = checked
  input.addEventListener('change', () => onFlip(input.checked))
  return el('div', { class: 'row' },
    el('label', { for: id, class: 'row-label' }, label, detail ? el('span', { class: 'detail' }, detail) : null),
    input)
}

// The app icon is a browser pref, not a page setting: Helm lets Helm Core
// write it through the new tab handler, and macOS shows it in the Dock.
const APP_ICON_PREF = 'helium.helm.look.app_icon'
const LAYOUT_PREF = 'helium.browser.layout'     // 2 = vertical tabs
const COMPACT_PREF = 'helium.helm.look.compact' // toolbar inside the sidebar
const APP_ICONS = [['glow', 'Glow'], ['midnight', 'Midnight'], ['paper', 'Paper'], ['ember', 'Ember'], ['ocean', 'Ocean'], ['mono', 'Mono']]

export function mountCustomize({ getSettings, change, apply, photoChanged, setScrims, tiles, button }) {
  const ready = loadStyles()
  const panel = el('aside', { class: 'panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'cz-title', hidden: true })
  const body = el('div', { class: 'scroll' })
  const closeBtn = el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Close', title: 'Close', html: icon('x', 18), onclick: () => close() })
  const resetBtn = el('button', { type: 'button', class: 'reset', html: `${icon('rotate-ccw', 15)}<span>Reset to default</span>` })
  panel.append(
    el('header', {}, el('h2', { id: 'cz-title' }, 'Customize'), closeBtn),
    body,
    el('footer', {}, resetBtn, el('p', { class: 'foot-note' }, 'Your shortcuts and photo are kept.'))
  )
  document.body.append(panel)
  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true })
  panel.append(fileInput)

  const appIcon = { available: true, value: 'glow', vertical: false, compact: false }
  const readBrowserPrefs = () => appIcon.available
    ? host.getPrefs([APP_ICON_PREF, LAYOUT_PREF, COMPACT_PREF])
      .then(prefs => {
        appIcon.value = prefs[APP_ICON_PREF] || 'glow'
        appIcon.vertical = prefs[LAYOUT_PREF] === 2
        appIcon.compact = prefs[COMPACT_PREF] === true
      })
      .catch(() => { appIcon.available = false })
    : Promise.resolve()
  let appIconReady = readBrowserPrefs()
  // The layout can change from the window menu or Settings while this is open.
  host.on('prefs-changed', () => {
    {
      appIconReady = readBrowserPrefs()
      if (!panel.hidden) render()
    }
  })

  let swatchCache = { theme: '', urls: [] }
  let busyPhoto = false
  let photoRecord = null

  async function glowPreviews(theme) {
    if (swatchCache.theme !== theme) {
      swatchCache = { theme, urls: await glowSwatches(GLOWS.map(([palette]) => ({ palette, light: theme === 'light' }))) }
    }
    return swatchCache.urls
  }

  async function render() {
    const s = getSettings()
    const theme = themeFor(s)
    const [previews, photo] = await Promise.all([glowPreviews(theme), getPhoto(), appIconReady])
    photoRecord = photo
    const focusedId = document.activeElement?.id
    const scrollTop = body.scrollTop
    const pick = async patch => { await change(patch); render() }

    // App icon
    let appIconSection = null
    if (appIcon.available) {
      const icons = el('div', { class: 'swatches icons', role: 'radiogroup', 'aria-label': 'App icon' })
      for (const [key, name] of APP_ICONS) {
        const id = `cz-icon-${key}`
        const input = el('input', { type: 'radio', name: 'cz-icon', id, value: key })
        input.checked = appIcon.value === key
        input.addEventListener('change', async () => {
          if (!input.checked) return
          appIcon.value = key
          await host.setPref(APP_ICON_PREF, key).catch(() => {})
          render()
        })
        icons.append(input, el('label', { for: id, class: 'swatch', title: name },
          el('span', { class: 'preview app-icon', style: `background-image:url("app-icons/${key}.webp")` }),
          el('span', { class: 'name' }, name)))
      }
      appIconSection = el('section', {}, el('h3', {}, 'App icon'), icons,
        el('p', { class: 'note' }, 'Shows in the Dock and the app switcher while Helm is open.'))
    }

    // Sidebar (vertical tabs only)
    let sidebarSection = null
    if (appIcon.available && appIcon.vertical) {
      sidebarSection = el('section', {}, el('h3', {}, 'Sidebar'),
        toggle('Compact sidebar', 'The address bar and buttons move into the sidebar; pages get the full height',
          appIcon.compact, async on => {
            appIcon.compact = on
            await host.setPref(COMPACT_PREF, on).catch(() => {})
          }))
    }

    // Appearance
    const appearance = el('section', {},
      el('h3', {}, 'Appearance'),
      segmented('Appearance', 'theme', [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']], s.theme, theme => pick({ theme })))

    // Background
    const swatches = el('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Background' })
    const swatch = (value, name, preview, checked, extra = {}) => {
      const id = `cz-bg-${value.replace(':', '-')}`
      const input = el('input', { type: 'radio', name: 'cz-bg', id, value })
      input.checked = checked
      input.addEventListener('change', () => {
        if (!input.checked) return
        const [bg, variant] = value.split(':')
        if (bg === 'glow') pick({ bg, glow: variant })
        else if (bg === 'solid') pick({ bg, solid: variant })
        else pick({ bg })
      })
      swatches.append(input, el('label', { for: id, class: 'swatch', title: extra.title || name, ...extra.attrs }, preview, el('span', { class: 'name' }, name)))
      return input
    }
    GLOWS.forEach(([palette, name], i) => {
      swatch(`glow:${palette}`, name, el('span', { class: 'preview', style: `background-image:url("${previews[i]}")` }), s.bg === 'glow' && s.glow === palette)
    })
    for (const [key, names] of Object.entries(SOLIDS)) {
      const preview = el('span', { class: 'preview solid', 'data-solid': key })
      swatch(`solid:${key}`, theme === 'dark' ? names.dark : names.light, preview, s.bg === 'solid' && s.solid === key,
        { title: `${names.dark} in dark mode, ${names.light} in light mode` })
    }
    if (photo?.lqip) {
      swatch('photo', 'Your photo', el('span', { class: 'preview photo', style: `background-image:url("${photo.lqip}")` }), s.bg === 'photo')
    } else {
      swatches.append(el('button', {
        type: 'button', class: 'swatch upload', onclick: () => fileInput.click(), 'aria-label': 'Upload your own photo'
      }, el('span', { class: 'preview add', html: busyPhoto ? '<span class="spinner"></span>' : icon('upload', 18) }), el('span', { class: 'name' }, 'Your photo')))
    }

    const background = el('section', {}, el('h3', {}, 'Background'), swatches)
    if (s.bg === 'glow') {
      background.append(el('div', { class: 'row' }, el('span', { class: 'row-label' }, 'Motion'),
        segmented('Glow motion', 'motion', [['live', 'Live'], ['still', 'Still']], s.motion, motion => pick({ motion }))))
    }
    if (s.bg === 'photo' && photo) {
      const value = el('output', { for: 'cz-dim' }, `${Math.round(s.dim * 100)}%`)
      const range = el('input', { type: 'range', id: 'cz-dim', min: '0', max: '70', step: '1', value: String(Math.round(s.dim * 100)) })
      range.addEventListener('input', () => {
        const dim = Number(range.value) / 100
        value.textContent = `${range.value}%`
        setScrims({ ...getSettings(), dim })
      })
      range.addEventListener('change', () => pick({ dim: Number(range.value) / 100 }))
      background.append(
        el('div', { class: 'row' }, el('label', { for: 'cz-dim', class: 'row-label' }, 'Dim'), value),
        range,
        el('p', { class: 'note' }, 'Text keeps its contrast at any setting: Helm darkens behind it as much as this photo needs.'),
        el('div', { class: 'buttons' },
          el('button', { type: 'button', class: 'pill', onclick: () => fileInput.click() }, 'Change photo'),
          el('button', { type: 'button', class: 'pill quiet', onclick: removePhoto }, 'Remove')))
    }

    // Shortcuts
    const shortcuts = el('section', {}, el('h3', {}, 'Shortcuts'),
      toggle('Show shortcuts', null, s.shortcuts, on => pick({ shortcuts: on })))
    if (s.shortcuts) {
      shortcuts.append(
        segmented('Which shortcuts', 'source', [['top', 'Most visited'], ['custom', 'My shortcuts']], s.source, async source => {
          if (source === 'custom') await tiles.seed(tiles.sites())
          pick({ source })
        }),
        el('div', { class: 'row' }, el('span', { class: 'row-label' }, 'Rows'),
          segmented('Rows of shortcuts', 'rows', [[1, '1'], [2, '2']], s.rows, rows => pick({ rows: Number(rows) }))))
      shortcuts.append(el('p', { class: 'note' }, s.source === 'top'
        ? 'Sites you visit most, from this profile’s history. Hover a tile to remove it.'
        : 'Add, edit or remove them from the tiles themselves.'))
    }

    // Search: always Helm's engine, changed in Settings.
    const engine = browserEngine()
    const search = el('section', {}, el('h3', {}, 'Search'),
      el('div', { class: 'row' }, el('span', { class: 'row-label' }, engine.name,
        el('span', { class: 'detail' }, 'Helm’s search engine')),
        el('button', { type: 'button', class: 'pill', onclick: () => host.openTab('chrome://settings/search') }, 'Change')),
      el('p', { class: 'note' }, 'Searching with an image always uses Google Lens.'),
      toggle('Suggestions while typing', engine.suggest ? `Sends what you type to ${engine.name}, without cookies` : `${engine.name} has no suggestions`,
        s.suggest, on => pick({ suggest: on })))

    // Page
    const page = el('section', {}, el('h3', {}, 'On the page'),
      el('div', { class: 'row' }, el('span', { class: 'row-label' }, 'Logo'),
        segmented('Logo', 'logo', [['wordmark', 'Wordmark'], ['glyph', 'Glyph'], ['hidden', 'None']], s.logo, logo => pick({ logo }))),
      toggle('Clock and greeting', null, s.clock, on => pick({ clock: on })),
      toggle('Paper Boat', null, s.boat, on => pick({ boat: on })))

    for (const group of body.querySelectorAll('.seg')) {
      const thumb = group.querySelector('.seg-thumb')
      thumbs.set(group.dataset.name, thumb.getBoundingClientRect())
    }
    body.replaceChildren(...[appIconSection, sidebarSection, appearance, background, shortcuts, search, page].filter(Boolean))
    body.scrollTop = scrollTop
    placeThumbs()
    const same = focusedId && document.getElementById(focusedId)
    if (same && panel.contains(same)) same.focus()
    resetBtn.disabled = JSON.stringify(s) === JSON.stringify({ ...DEFAULTS })
  }

  // Each segmented control's thumb sits under its checked option and slides
  // there with a spring when the choice changes.
  function placeThumbs() {
    for (const group of body.querySelectorAll('.seg')) {
      const thumb = group.querySelector('.seg-thumb')
      const label = group.querySelector('input:checked + label')
      if (!label) { thumb.style.opacity = '0'; continue }
      thumb.style.opacity = ''
      thumb.style.width = `${label.offsetWidth}px`
      thumb.style.transform = `translateX(${label.offsetLeft - 3}px)`
      const was = thumbs.get(group.dataset.name)
      const now = thumb.getBoundingClientRect()
      if (was && was.width && Math.abs(was.left - now.left) > 1) {
        animate(thumb, [{ transform: `translateX(${label.offsetLeft - 3 + was.left - now.left}px)` }, { transform: `translateX(${label.offsetLeft - 3}px)` }],
          { spring: 'snappy', fill: 'none' })
      }
    }
  }

  async function removePhoto() {
    await deletePhoto()
    if (getSettings().bg === 'photo') await change({ bg: 'glow' })
    await photoChanged()
    render()
  }

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    busyPhoto = true
    render()
    try {
      const record = await preparePhoto(file)
      await putPhoto(record)
      await change({ bg: 'photo' })
      await photoChanged()
    } catch (error) {
      console.warn('Helm photo:', error)
    } finally {
      busyPhoto = false
      render()
    }
  })

  resetBtn.addEventListener('click', async () => {
    const next = await reset()
    await apply(next)
    await render()
    // The button disables itself once everything is default; keep focus in the panel.
    ;(resetBtn.disabled ? panel.querySelector('input:checked') || closeBtn : resetBtn).focus({ preventScroll: true })
  })

  // ------------------------------------------------------------ open / close
  let isOpen = false
  let motion = null
  // The panel grows out of the pencil: scale from the button's centre with a
  // spring, a blur that clears, then the sections arrive a beat apart.
  function origin() {
    const b = button.getBoundingClientRect()
    const p = panel.getBoundingClientRect()
    return `${b.left + b.width / 2 - p.left}px ${b.top + b.height / 2 - p.top}px`
  }
  async function open() {
    await ready
    await render()
    isOpen = true
    panel.hidden = false
    motion?.cancel()
    panel.style.transformOrigin = origin()
    motion = animate(panel, [
      { opacity: 0, transform: 'scale(.42)', filter: 'blur(8px)' },
      { opacity: 1, filter: 'blur(0px)', offset: 0.35 },
      { opacity: 1, transform: 'none', filter: 'blur(0px)' }
    ], { spring: 'smooth', fill: 'none' })
    stagger(body.children, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { spring: 'smooth', each: 34, from: 90, fill: 'backwards' })
    placeThumbs()
    button.setAttribute('aria-expanded', 'true')
    ;(panel.querySelector('input:checked') || closeBtn).focus({ preventScroll: true })
    document.body.dataset.customize = 'open'
  }
  function close() {
    if (!isOpen) return
    isOpen = false
    button.setAttribute('aria-expanded', 'false')
    document.body.dataset.customize = 'closed'
    motion?.cancel()
    panel.style.transformOrigin = origin()
    motion = animate(panel, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.55)', filter: 'blur(6px)' }],
      { duration: reduced() ? 120 : 220, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'forwards' })
    motion.finished.then(() => {
      if (isOpen) return
      panel.hidden = true
      motion.cancel()
    }, () => {})
    button.focus({ preventScroll: true })
  }
  // Esc closes from anywhere while the panel is open (not only from inside it).
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen && !document.querySelector('dialog[open]') && document.activeElement?.id !== 'q') {
      event.preventDefault()
      close()
    }
  })
  document.addEventListener('pointerdown', event => {
    if (isOpen && !panel.contains(event.target) && !button.contains(event.target) && !event.target.closest?.('dialog')) close()
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (isOpen) render() })

  return { toggle: () => (isOpen ? close() : open()), open, close, render, element: panel }
}
