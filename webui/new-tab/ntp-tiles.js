// Shortcut tiles under the search box, like Chrome's new tab page: your most
// visited sites (the browser's TopSites) or your own list, one or two rows of five.
// The last list drawn is kept in localStorage, so tiles are there on the first
// paint instead of popping in once the async APIs answer.
import { icon } from './icons.js'
import { animate, hoverPill, reduced, stagger } from './motion.js'
import { MAX_SHORTCUTS, customShortcuts, hiddenSites, saveHidden, saveShortcuts } from './ntp-settings.js'
import * as host from './host.js'
import { addressFor, faviconFor, hostOf } from './site.js'

const PER_ROW = 5
const CACHE = 'helm.ntp.tiles'
const $ = id => document.getElementById(id)
const web = url => /^https?:/i.test(url || '')

// The favicon service answers every page, known or not; pages it has no icon
// for get the same default globe. Those tiles show a letter instead.
let fallbackBytes
function isFallbackIcon(buffer) {
  fallbackBytes ??= fetch(faviconFor('https://helm.invalid/', 48)).then(r => r.arrayBuffer()).catch(() => null)
  return fallbackBytes.then(fallback => {
    if (!fallback || fallback.byteLength !== buffer.byteLength) return false
    const a = new Uint8Array(fallback), b = new Uint8Array(buffer)
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
    return true
  })
}

function hue(text) {
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

// Magnetic hover: the squircle leans toward the cursor (up to 5 px and 7°) and
// lifts 3 px. The values go to CSS variables; a spring transition smooths them.
function magnetize(tile) {
  const icon = tile.querySelector('.icon')
  if (!icon) return
  let frame = 0
  tile.addEventListener('pointermove', event => {
    if (reduced()) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const r = tile.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, (event.clientX - r.left - r.width / 2) / (r.width / 2)))
      const y = Math.max(-1, Math.min(1, (event.clientY - r.top - 38) / 40))
      icon.style.setProperty('--mx', `${(x * 5).toFixed(2)}px`)
      icon.style.setProperty('--my', `${(y * 4 - 3).toFixed(2)}px`)
      icon.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`)
      icon.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`)
    })
  })
  tile.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame)
    for (const name of ['--mx', '--my', '--rx', '--ry']) icon.style.removeProperty(name)
  })
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE) || 'null') } catch { return null }
}

export function mountTiles({ getSettings, announce, useCustom }) {
  const nav = $('tiles')
  let items = []        // what is drawn: [{ title, url, mono }]
  let drawnKey = ''
  let first = true
  let toastTimer = 0
  let menu = null

  const limit = () => getSettings().rows * PER_ROW
  const mode = () => getSettings().source

  async function load() {
    if (mode() === 'custom') return (await customShortcuts()).map(item => ({ title: item.title || hostOf(item.url), url: item.url }))
    const [sites, hidden] = await Promise.all([host.topSites().catch(() => []), hiddenSites()])
    const hide = new Set(hidden)
    const seen = new Set()
    return sites.filter(site => {
      const host = hostOf(site.url)
      if (!web(site.url) || !host || seen.has(host) || hide.has(site.url)) return false
      seen.add(host)
      return true
    }).map(site => ({ title: site.title || hostOf(site.url), url: site.url }))
  }

  function tile(item, index) {
    const wrap = document.createElement('div')
    wrap.className = 'tile'
    wrap.style.setProperty('--i', index)
    const link = document.createElement('a')
    link.href = item.url
    link.title = `${item.title}\n${item.url}`
    const iconSpan = document.createElement('span')
    iconSpan.className = 'icon'
    const host = hostOf(item.url)
    const monogram = () => {
      const letter = document.createElement('span')
      letter.className = 'monogram'
      letter.textContent = (item.title || host || '?').trim().charAt(0).toUpperCase()
      letter.style.setProperty('--mono-bg', `oklch(0.56 0.13 ${hue(host)})`)
      iconSpan.replaceChildren(letter)
    }
    if (item.mono) monogram()
    else {
      const img = document.createElement('img')
      img.alt = ''
      img.src = faviconFor(item.url, 48)
      iconSpan.append(img)
      fetch(img.src).then(r => r.arrayBuffer()).then(isFallbackIcon).then(fallback => {
        if (!fallback) return
        item.mono = true
        monogram()
        writeCache()
      }).catch(() => {})
    }
    const title = document.createElement('span')
    title.className = 'title'
    title.textContent = item.title
    link.append(iconSpan, title)
    const more = document.createElement('button')
    more.type = 'button'
    more.className = 'more'
    if (mode() === 'custom') {
      more.innerHTML = icon('ellipsis-vertical', 16)
      more.setAttribute('aria-label', `More actions for ${item.title}`)
      more.setAttribute('aria-haspopup', 'menu')
      more.setAttribute('aria-expanded', 'false')
      more.title = 'More actions'
      more.addEventListener('click', event => openMenu(event.currentTarget, item))
    } else {
      more.innerHTML = icon('x', 15)
      more.setAttribute('aria-label', `Remove ${item.title} from shortcuts`)
      more.title = 'Remove'
      more.addEventListener('click', () => removeTop(item))
    }
    wrap.append(link, more)
    wrap.dataset.url = item.url
    magnetize(wrap)
    return wrap
  }

  function addTile(index) {
    const wrap = document.createElement('div')
    wrap.className = 'tile add-tile'
    wrap.style.setProperty('--i', index)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'add'
    button.innerHTML = `<span class="icon">${icon('plus', 22)}</span><span class="title">Add shortcut</span>`
    button.addEventListener('click', () => edit(null))
    wrap.append(button)
    wrap.dataset.url = 'add'
    magnetize(wrap)
    return wrap
  }

  function writeCache() {
    try { localStorage.setItem(CACHE, JSON.stringify({ source: mode(), items: items.slice(0, 2 * PER_ROW) })) } catch {}
  }

  function draw(list, entrance) {
    const key = JSON.stringify([mode(), limit(), list.map(item => [item.url, item.title])])
    if (key === drawnKey) return
    drawnKey = key
    items = list
    const shown = list.slice(0, limit())
    const children = shown.map(tile)
    // My shortcuts end with "Add shortcut" while there's room. A new profile
    // has no history yet, so Most visited shows the same tile instead of nothing.
    if ((mode() === 'custom' && list.length < MAX_SHORTCUTS && shown.length < limit()) || (mode() === 'top' && !list.length)) {
      children.push(addTile(shown.length))
    }
    // FLIP: tiles that stay slide from where they were; new ones pop in.
    const before = new Map([...nav.children].map(child => [child.dataset.url, child.getBoundingClientRect()]))
    const hadTiles = nav.children.length > 0
    nav.replaceChildren(...children)
    nav.dataset.count = String(shown.length)
    document.body.dataset.tiles = `${mode()}:${shown.length}`
    if (entrance) {
      const setup = document.documentElement.dataset.arrival === 'setup'
      stagger(children, [{ opacity: 0, transform: `translateY(${setup ? 10 : 8}px) scale(.94)` }, { opacity: 1, transform: 'none' }],
        { spring: 'smooth', each: setup ? 34 : 26, from: setup ? 60 : 0, fill: 'backwards' })
    } else if (hadTiles) {
      for (const child of children) {
        const was = before.get(child.dataset.url)
        const now = child.getBoundingClientRect()
        if (!was) animate(child, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'none' })
        else if (Math.abs(was.left - now.left) > 1 || Math.abs(was.top - now.top) > 1) {
          animate(child, [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { spring: 'smooth', fill: 'none' })
        }
      }
    }
  }

  async function render() {
    const settings = getSettings()
    if (!settings.shortcuts) {
      nav.replaceChildren()
      drawnKey = ''
      document.body.dataset.tiles = 'off'
      return
    }
    if (first) {
      first = false
      const cached = readCache()
      if (cached?.source === mode() && Array.isArray(cached.items)) draw(cached.items, true)
    }
    const list = await load()
    const known = new Map(items.map(item => [item.url, item.mono]))
    const entrance = !nav.children.length
    draw(list.map(item => ({ ...item, mono: known.get(item.url) || false })), entrance)
    writeCache()
  }

  // ------------------------------------------------------------ remove with undo
  function toast(message, undo) {
    const box = $('toast')
    clearTimeout(toastTimer)
    const text = document.createElement('span')
    text.textContent = message
    const undoBtn = document.createElement('button')
    undoBtn.type = 'button'
    undoBtn.textContent = 'Undo'
    undoBtn.addEventListener('click', async () => { hideToast(); await undo(); announce('Restored') })
    const x = document.createElement('button')
    x.type = 'button'
    x.className = 'x'
    x.setAttribute('aria-label', 'Dismiss')
    x.innerHTML = icon('x', 15)
    x.addEventListener('click', hideToast)
    box.replaceChildren(text, undoBtn, x)
    const wasHidden = box.hidden
    box.hidden = false
    if (wasHidden) animate(box, [{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'none' })
    toastTimer = setTimeout(hideToast, 6000)
  }

  function hideToast() {
    const box = $('toast')
    if (box.hidden) return
    animate(box, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.97)' }], { duration: 160, easing: 'ease-in', fill: 'none' })
      .finished.then(() => { box.hidden = true }, () => {})
  }

  async function removeTop(item) {
    const hidden = await hiddenSites()
    await saveHidden([...hidden.filter(url => url !== item.url), item.url])
    await render()
    toast('Shortcut removed', async () => {
      await saveHidden((await hiddenSites()).filter(url => url !== item.url))
      await render()
    })
  }

  async function removeCustom(item) {
    const list = await customShortcuts()
    const index = list.findIndex(entry => entry.url === item.url)
    if (index < 0) return
    const [removed] = list.splice(index, 1)
    await saveShortcuts(list)
    await render()
    toast('Shortcut removed', async () => {
      const now = await customShortcuts()
      now.splice(index, 0, removed)
      await saveShortcuts(now)
      await render()
    })
  }

  // ------------------------------------------------------------ menu
  function closeMenu() {
    if (!menu) return
    menu.anchor.setAttribute('aria-expanded', 'false')
    menu.el.remove()
    menu = null
  }
  function openMenu(anchor, item) {
    if (menu?.anchor === anchor) return closeMenu()
    closeMenu()
    const el = document.createElement('div')
    el.className = 'menu'
    el.setAttribute('role', 'menu')
    const entry = (label, iconName, run) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('role', 'menuitem')
      b.innerHTML = icon(iconName, 15)
      b.append(label)
      b.addEventListener('click', () => { closeMenu(); run() })
      return b
    }
    el.append(entry('Edit shortcut', 'pencil', () => edit(item)), entry('Remove', 'trash-2', () => removeCustom(item)))
    document.body.append(el)
    const pill = hoverPill(el, { items: () => [...el.querySelectorAll('button')] })
    el.addEventListener('focusin', event => pill.to(event.target.closest('button'), 'keep-pointer'))
    animate(el, [{ opacity: 0, transform: 'translateY(-6px) scale(.92)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'none' })
    const r = anchor.getBoundingClientRect()
    el.style.left = `${Math.min(innerWidth - el.offsetWidth - 8, r.left)}px`
    el.style.top = `${r.bottom + 6}px`
    anchor.setAttribute('aria-expanded', 'true')
    menu = { el, anchor }
    el.querySelector('button').focus()
    el.addEventListener('keydown', event => {
      const buttons = [...el.querySelectorAll('button')]
      const at = buttons.indexOf(document.activeElement)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        buttons[(at + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length].focus()
      } else if (event.key === 'Escape' || event.key === 'Tab') {
        event.preventDefault()
        closeMenu()
        anchor.focus()
      }
    })
  }
  document.addEventListener('pointerdown', event => { if (menu && !menu.el.contains(event.target) && event.target !== menu.anchor) closeMenu() })

  // ------------------------------------------------------------ add / edit dialog
  let dialog = null
  function edit(item) {
    if (!dialog) {
      dialog = document.createElement('dialog')
      dialog.className = 'edit'
      dialog.innerHTML = `<form method="dialog" novalidate>
        <h2 id="edit-title"></h2>
        <label for="edit-name">Name</label>
        <input id="edit-name" maxlength="80" autocomplete="off" spellcheck="false">
        <label for="edit-url">URL</label>
        <input id="edit-url" autocomplete="off" spellcheck="false" inputmode="url" placeholder="example.com">
        <p class="error" id="edit-error" aria-live="polite"></p>
        <div class="actions">
          <button type="button" class="pill quiet" id="edit-remove">Remove</button>
          <span class="spacer"></span>
          <button type="button" class="pill" id="edit-cancel">Cancel</button>
          <button type="submit" class="pill primary" id="edit-done">Done</button>
        </div>
      </form>`
      dialog.setAttribute('aria-labelledby', 'edit-title')
      document.body.append(dialog)
      dialog.querySelector('#edit-cancel').addEventListener('click', () => dialog.close())
      dialog.querySelector('#edit-url').addEventListener('input', validate)
    }
    const name = dialog.querySelector('#edit-name')
    const url = dialog.querySelector('#edit-url')
    dialog.querySelector('#edit-title').textContent = item ? 'Edit shortcut' : 'Add shortcut'
    name.value = item?.title || ''
    url.value = item?.url || ''
    dialog.querySelector('#edit-error').textContent = ''
    const remove = dialog.querySelector('#edit-remove')
    remove.hidden = !item
    remove.onclick = () => { dialog.close(); removeCustom(item) }
    dialog.querySelector('form').onsubmit = async event => {
      event.preventDefault()
      const target = normalize(url.value)
      if (!target) return validate(true)
      const list = await customShortcuts()
      const title = name.value.trim() || hostOf(target)
      if (item) {
        const index = list.findIndex(entry => entry.url === item.url)
        if (index >= 0) list[index] = { title, url: target }
        else list.push({ title, url: target })
      } else {
        if (list.some(entry => entry.url === target)) {
          dialog.querySelector('#edit-error').textContent = 'That shortcut is already here.'
          return
        }
        list.push({ title, url: target })
      }
      await saveShortcuts(list)
      dialog.close()
      // Adding from the empty Most visited row switches to My shortcuts.
      if (mode() === 'top') await useCustom()
      await render()
      announce(item ? 'Shortcut saved' : 'Shortcut added')
    }
    validate()
    dialog.showModal()
    animate(dialog, [{ opacity: 0, transform: 'translateY(10px) scale(.94)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'none' })
    ;(item ? name : url).focus()
  }
  const normalize = value => {
    const text = value.trim()
    if (/^https?:\/\//i.test(text)) {
      try { return new URL(text).href } catch { return null }
    }
    return addressFor(text)
  }
  function validate(showError) {
    const value = dialog.querySelector('#edit-url').value
    const ok = !!normalize(value)
    dialog.querySelector('#edit-done').disabled = !ok
    dialog.querySelector('#edit-error').textContent = showError === true && !ok ? 'Enter a web address, like example.com' : ''
  }

  return {
    render,
    sites: () => items,
    async seed(list) {
      // Fill "My shortcuts" from what is showing now, the first time it's picked.
      if ((await customShortcuts()).length) return
      await saveShortcuts(list.slice(0, MAX_SHORTCUTS).map(({ title, url }) => ({ title, url })))
    }
  }
}
