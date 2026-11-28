// The search box: suggestions while typing, the keyboard, and search by image.
//
// Text goes to the engine picked in Customize (Google by default), addresses
// open directly. Images go to Google Lens whatever the engine: paste one
// (Cmd+V, anywhere on the page), drop one, pick one with the camera button,
// or paste an image link. Nothing about an image leaves the Mac until Enter;
// then it is a normal top-level form POST in this tab, the same request
// Chromium's own "Search image with Google Lens" sends.
import { icon } from './icons.js'
import { animate, hoverPill, reduced, ring as makeRing, stagger } from './motion.js'
import { ENGINES } from './ntp-settings.js'
import { addressFor, faviconFor, hostOf } from './site.js'

const LENS_UPLOAD = 'https://lens.google.com/v3/upload'
const LENS_BY_URL = 'https://lens.google.com/uploadbyurl'
const MAX_ROWS = 8
const MAX_UPLOAD_SIDE = 2000
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024
const DEBOUNCE_MS = 120

const $ = id => document.getElementById(id)
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg|tiff?|heic|heif|ico)$/i
// Hosts that only serve images, so their links count even without an extension.
const IMAGE_HOSTS = /^(images\.unsplash\.com|pbs\.twimg\.com|i\.imgur\.com|i\.redd\.it|preview\.redd\.it|encrypted-tbn\d\.gstatic\.com|lh\d\.googleusercontent\.com|i\.pinimg\.com|images\.pexels\.com)$/i

export function imageUrlFrom(text) {
  const value = String(text || '').trim()
  if (!value || /\s/.test(value)) return null
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(value)) return value
  let url
  try { url = new URL(value) } catch { return null }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  return IMAGE_EXT.test(url.pathname) || IMAGE_HOSTS.test(url.hostname) ? url.href : null
}

export function lensUploadUrl(text = '') {
  // The parameters Chromium adds for its own Lens requests (components/lens/lens_url_utils.cc):
  // entry point, desktop rendering, Chromium surface, start time. `q` makes it a multisearch.
  const params = new URLSearchParams({ ep: 'ccm', re: 'df', s: '4', st: String(Date.now()) })
  if (text) params.set('q', text)
  return `${LENS_UPLOAD}?${params}`
}

// Decode once to learn the size; re-encode only when it helps the upload
// (very large, or a format Lens may not take). Returns a File.
async function prepareImage(blob, name = 'image') {
  let bitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    // SVG and a few others only decode through an <img>.
    bitmap = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')) }
      img.src = url
    })
  }
  const width = bitmap.naturalWidth || bitmap.width
  const height = bitmap.naturalHeight || bitmap.height
  const plain = /^image\/(png|jpeg|webp|gif)$/.test(blob.type)
  if (plain && Math.max(width, height) <= MAX_UPLOAD_SIDE && blob.size <= MAX_UPLOAD_BYTES) {
    bitmap.close?.()
    return { file: blob instanceof File ? blob : new File([blob], `${name}.${blob.type.split('/')[1]}`, { type: blob.type }), width, height, resized: false }
  }
  const scale = Math.min(1, MAX_UPLOAD_SIDE / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const out = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })
  return { file: new File([out], `${name}.jpg`, { type: 'image/jpeg' }), width, height, resized: true }
}

const prettyBytes = n => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`

export function mountSearch({ getSettings, localSites, announce, onFocus = () => {} }) {
  const form = $('search')
  const box = $('box')
  const input = $('q')
  const list = $('suggest')
  const card = $('suggest-card')
  const attachEl = $('attach')
  const clearBtn = $('clear')
  const lensBtn = $('lens')
  const fileInput = $('file')
  clearBtn.innerHTML = icon('x', 18)
  lensBtn.innerHTML = icon('camera', 20)
  // The fluid ring round the pill, and one highlight that springs between rows.
  const ring = makeRing(form)
  const pill = hoverPill(card, { items: () => [...list.children] })
  const glintEl = document.createElement('span')
  glintEl.className = 'glint'
  glintEl.setAttribute('aria-hidden', 'true')
  input.before(glintEl)
  const measure = document.createElement('canvas').getContext('2d')
  let closing = null

  let attachment = null      // { kind: 'file', file, preview, width, height } | { kind: 'url', url }
  let rows = []
  let active = -1
  let typed = ''
  let timer = 0
  let inflight = null
  const cache = new Map()

  // ------------------------------------------------------------ placeholder
  function placeholder() {
    const engine = ENGINES[getSettings().engine]
    const text = attachment ? 'Add words to your search'
      : engine.search ? `Search ${engine.name} or type a URL` : 'Search the web or type a URL'
    input.placeholder = text
    input.setAttribute('aria-label', attachment ? 'Add words to your image search' : text)
  }

  // ------------------------------------------------------------ dropdown
  function open(next) {
    rows = next
    active = -1
    if (!rows.length) return close()
    const fresh = card.hidden || !!closing
    closing?.cancel()
    closing = null
    list.replaceChildren(...rows.map(renderRow))
    pill.reset()
    card.hidden = false
    box.classList.add('open')
    input.setAttribute('aria-expanded', 'true')
    input.removeAttribute('aria-activedescendant')
    if (fresh) {
      // The card drops in from the pill; its rows follow a beat apart.
      animate(card, [{ opacity: 0, transform: 'translateY(-8px) scale(.975)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'none' })
      stagger(list.children, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { spring: 'smooth', each: 16, from: 30, fill: 'backwards' })
    }
  }
  function close() {
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    box.classList.remove('open')
    rows = []
    active = -1
    if (card.hidden || closing) return
    closing = animate(card, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-4px) scale(.985)' }], { duration: 150, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' })
    closing.finished.then(() => {
      if (!closing) return
      closing = null
      card.hidden = true
      list.replaceChildren()
      pill.reset()
      card.getAnimations().forEach(animation => animation.cancel())
    }, () => {})
  }
  function renderRow(row, index) {
    const li = document.createElement('li')
    li.id = `s${index}`
    li.setAttribute('role', 'option')
    li.setAttribute('aria-selected', 'false')
    const iconSpan = document.createElement('span')
    iconSpan.className = 'icon'
    if (row.kind === 'query') iconSpan.innerHTML = icon('search', 16)
    else {
      const img = document.createElement('img')
      img.alt = ''
      img.src = faviconFor(row.url)
      iconSpan.append(img)
    }
    const text = document.createElement('span')
    text.className = 'text'
    if (row.kind === 'query') {
      const lower = row.text.toLowerCase()
      const prefix = typed.toLowerCase()
      if (prefix && lower.startsWith(prefix) && row.text.length > typed.length) {
        const bold = document.createElement('b')
        bold.textContent = row.text.slice(typed.length)
        text.append(row.text.slice(0, typed.length), bold)
      } else text.textContent = row.text
    } else {
      text.textContent = row.title
      if (row.kind === 'site' && row.title !== row.display) {
        const url = document.createElement('span')
        url.className = 'url'
        url.textContent = ` – ${row.display}`
        text.append(url)
      }
    }
    li.append(iconSpan, text)
    if (row.hint) {
      const hint = document.createElement('span')
      hint.className = 'hint'
      hint.textContent = row.hint
      li.append(hint)
    }
    li.addEventListener('mousedown', event => event.preventDefault())
    li.addEventListener('click', () => go(row))
    return li
  }
  function select(index) {
    const items = list.children
    if (items[active]) items[active].setAttribute('aria-selected', 'false')
    active = index
    if (index < 0) {
      input.value = typed
      input.removeAttribute('aria-activedescendant')
      pill.to(null)
      return
    }
    items[index].setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', items[index].id)
    pill.to(items[index])
    input.value = rows[index].kind === 'query' ? rows[index].text : rows[index].display
  }

  // ------------------------------------------------------------ suggestions
  function baseRows(text) {
    const out = []
    const url = addressFor(text)
    if (url) out.push({ kind: 'url', url, title: text, display: text, hint: 'Open' })
    const needle = text.toLowerCase()
    if (needle.length >= 1) {
      for (const site of localSites()) {
        const host = hostOf(site.url)
        const title = site.title || host
        const hit = host.startsWith(needle) || host.split('.').some(part => part.startsWith(needle))
          || title.toLowerCase().split(/\s+/).some(word => word.startsWith(needle))
        if (hit && !out.some(row => row.url && hostOf(row.url) === host)) out.push({ kind: 'site', url: site.url, title, display: host })
        if (out.length >= 3) break
      }
    }
    return out
  }

  async function fetchSuggestions(text) {
    const settings = getSettings()
    const engine = ENGINES[settings.engine]
    if (!settings.suggest || !engine.suggest) return []
    const key = `${settings.engine}\n${text}`
    if (cache.has(key)) return cache.get(key)
    inflight?.abort()
    const controller = new AbortController()
    inflight = controller
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(2500)])
    // No cookies and no referrer: the engine sees the partial query and an IP, nothing else.
    const response = await fetch(engine.suggest(text), { credentials: 'omit', referrerPolicy: 'no-referrer', signal })
    if (!response.ok) return []
    const data = await response.json()
    const words = Array.isArray(data?.[1]) ? data[1] : []
    const types = data?.[4]?.['google:suggesttype'] || []
    const titles = Array.isArray(data?.[2]) ? data[2] : []
    const out = words.map((word, i) => {
      if (typeof word !== 'string' || !word.trim()) return null
      if (types[i] === 'NAVIGATION' && /^https?:\/\//i.test(word)) {
        return { kind: 'nav', url: word, title: titles[i] || hostOf(word), display: hostOf(word), hint: hostOf(word) }
      }
      return { kind: 'query', text: word }
    }).filter(Boolean)
    cache.set(key, out)
    if (cache.size > 60) cache.delete(cache.keys().next().value)
    return out
  }

  function refresh() {
    clearTimeout(timer)
    typed = input.value
    const text = typed.trim()
    clearBtn.hidden = !typed
    if (!text || attachment) {
      inflight?.abort()
      return close()
    }
    // Local rows (an address, your own sites) show at once; the engine's
    // suggestions join them after the debounce.
    const base = baseRows(text)
    if (base.length) open(base)
    else if (!rows.length || rows.every(row => row.kind !== 'query')) close()
    document.body.dataset.suggesting = 'pending'
    timer = setTimeout(async () => {
      let remote = []
      try { remote = await fetchSuggestions(text) } catch {}
      if (input.value.trim() !== text || active >= 0 || document.activeElement !== input) {
        document.body.dataset.suggesting = 'stale'
        return
      }
      const seen = new Set(base.map(row => (row.display || '').toLowerCase()))
      const fromEngine = remote.filter(row => {
        const id = (row.text || row.display || '').toLowerCase()
        if (seen.has(id)) return false
        seen.add(id)
        return true
      })
      open([...base, ...fromEngine].slice(0, MAX_ROWS))
      document.body.dataset.suggesting = String(fromEngine.length)
    }, DEBOUNCE_MS)
  }

  // ------------------------------------------------------------ going places
  function busy(on) {
    box.classList.toggle('busy', on)
    box.setAttribute('aria-busy', String(on))
  }
  function navigate(url) {
    busy(true)
    ring.flash()
    location.assign(url)
  }
  function search(text) {
    const engine = ENGINES[getSettings().engine]
    if (engine.search) return navigate(engine.search(text))
    busy(true)
    ring.flash()
    chrome.search.query({ text, disposition: 'CURRENT_TAB' })
  }
  function go(row) {
    close()
    if (row.kind === 'query') {
      input.value = row.text
      return search(row.text)
    }
    input.value = row.display || row.url
    navigate(row.url)
  }

  async function submitImage(text) {
    busy(true)
    ring.flash()
    try {
      let file = attachment.file
      if (attachment.kind === 'url') {
        // Fetch the picture now, on Enter, so it uploads like a pasted one and
        // words can go with it. If the host refuses, Lens fetches it itself.
        try {
          if (attachment.url.startsWith('data:')) file = (await prepareImage(await (await fetch(attachment.url)).blob(), 'pasted')).file
          else {
            const response = await fetch(attachment.url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
            const blob = response.ok ? await response.blob() : null
            if (!blob || !blob.type.startsWith('image/') || blob.size > 20 * 1024 * 1024) throw new Error('not an image')
            file = (await prepareImage(blob, 'linked')).file
          }
        } catch {
          const params = new URLSearchParams({ url: attachment.url })
          if (text) params.set('q', text)
          return location.assign(`${LENS_BY_URL}?${params}`)
        }
      }
      const post = document.createElement('form')
      post.method = 'post'
      post.enctype = 'multipart/form-data'
      post.action = lensUploadUrl(text)
      post.hidden = true
      const field = document.createElement('input')
      field.type = 'file'
      field.name = 'encoded_image'
      const transfer = new DataTransfer()
      transfer.items.add(file)
      field.files = transfer.files
      post.append(field)
      document.body.append(post)
      document.body.dataset.lensAction = post.action.replace(/st=\d+/, 'st=…')
      post.submit()
    } catch (error) {
      busy(false)
      announce(`Couldn't send the image: ${error.message}`)
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
    if (active >= 0 && rows[active]) return go(rows[active])
    const text = input.value.trim()
    if (attachment) {
      close()
      return submitImage(text)
    }
    if (!text) return
    close()
    const url = addressFor(text)
    if (url) navigate(url)
    else search(text)
  })

  // ------------------------------------------------------------ keyboard
  // Each keystroke: a glint at the caret and a small surge along the ring.
  function glint() {
    if (reduced() || !input.value) return
    const style = getComputedStyle(input)
    measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    measure.letterSpacing = style.letterSpacing
    const before = input.value.slice(0, input.selectionStart ?? input.value.length)
    const x = input.offsetLeft + parseFloat(style.paddingLeft) + measure.measureText(before).width - input.scrollLeft
    glintEl.style.left = `${Math.min(x, input.offsetLeft + input.clientWidth - 2)}px`
    animate(glintEl, [{ opacity: 1, transform: 'scaleY(1.1)' }, { opacity: 0, transform: 'scaleY(.5)' }], { duration: 460, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' })
  }
  input.addEventListener('input', () => {
    ring.type()
    glint()
    refresh()
  })
  input.addEventListener('focus', () => {
    form.classList.add('focused')
    ring.focus(true)
    onFocus()
    if (input.value.trim() && !attachment) refresh()
  })
  input.addEventListener('blur', () => {
    form.classList.remove('focused')
    ring.focus(false)
    setTimeout(() => { if (document.activeElement !== input) close() }, 0)
  })
  box.addEventListener('pointerenter', () => ring.hover(true))
  box.addEventListener('pointerleave', () => ring.hover(false))
  // autofocus may have focused the field before these listeners existed.
  if (document.activeElement === input) {
    form.classList.add('focused')
    ring.focus(true)
  }
  input.addEventListener('keydown', event => {
    if (event.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (list.hidden) {
        if (input.value.trim()) refresh()
        return
      }
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      let next = active + step
      if (next >= rows.length) next = -1
      if (next < -1) next = rows.length - 1
      select(next)
    } else if (event.key === 'Escape') {
      if (!list.hidden) {
        event.preventDefault()
        select(-1)
        close()
      } else if (input.value) {
        event.preventDefault()
        input.value = ''
        refresh()
      }
    } else if (event.key === 'Backspace' && attachment && input.selectionStart === 0 && input.selectionEnd === 0) {
      event.preventDefault()
      detach()
    }
  })
  clearBtn.addEventListener('click', () => {
    input.value = ''
    refresh()
    input.focus()
  })

  // ------------------------------------------------------------ images
  function renderAttachment() {
    attachEl.replaceChildren()
    attachEl.hidden = !attachment
    box.classList.toggle('has-image', !!attachment)
    if (attachment) {
      if (attachment.kind === 'file') {
        const thumb = document.createElement('span')
        thumb.className = 'thumb'
        const img = document.createElement('img')
        img.alt = ''
        img.src = attachment.preview
        thumb.append(img)
        const meta = document.createElement('span')
        meta.className = 'meta'
        meta.textContent = `${attachment.width} × ${attachment.height}`
        attachEl.append(thumb, meta)
        attachEl.title = `${attachment.name}, ${attachment.width} × ${attachment.height}, ${prettyBytes(attachment.bytes)}${attachment.resized ? ', resized for upload' : ''}`
      } else {
        const link = document.createElement('span')
        link.className = 'link-icon'
        link.innerHTML = icon('link', 18)
        const name = document.createElement('span')
        name.className = 'name'
        name.textContent = attachment.url.startsWith('data:') ? 'Pasted image' : hostOf(attachment.url) || 'Image link'
        attachEl.append(link, name)
        attachEl.title = attachment.url.startsWith('data:') ? 'Pasted image' : attachment.url
      }
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'remove'
      remove.setAttribute('aria-label', 'Remove image')
      remove.title = 'Remove image'
      remove.innerHTML = icon('x', 14, 2)
      remove.addEventListener('click', () => { detach(); input.focus() })
      attachEl.append(remove)
      attachEl.setAttribute('role', 'group')
      attachEl.setAttribute('aria-label', attachment.kind === 'file' ? `Image to search, ${attachment.width} by ${attachment.height}` : 'Image link to search')
    }
    clearBtn.hidden = !input.value
    placeholder()
    document.body.dataset.attachment = attachment ? attachment.kind : ''
    if (attachment) {
      // The chip pops in with a little overshoot; light runs once round the ring.
      animate(attachEl, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { spring: 'pop', fill: 'none' })
      ring.sweep()
    }
  }

  function detach() {
    const preview = attachment?.preview
    attachment = null
    placeholder()
    // Shrink the chip away, then clear it.
    animate(attachEl, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 160, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' })
      .finished.then(() => {
        if (attachment) return
        attachEl.getAnimations().forEach(a => a.cancel())
        renderAttachment()
        if (preview) URL.revokeObjectURL(preview)
      }, () => {})
    document.body.dataset.attachment = ''
    announce('Image removed')
  }

  async function attachFile(blob, name = 'Pasted image') {
    if (!blob || !/^image\//.test(blob.type)) {
      announce('That file isn’t an image')
      return
    }
    try {
      const prepared = await prepareImage(blob, 'image')
      if (attachment?.preview) URL.revokeObjectURL(attachment.preview)
      attachment = {
        kind: 'file', file: prepared.file, preview: URL.createObjectURL(prepared.file), width: prepared.width, height: prepared.height,
        bytes: prepared.file.size, resized: prepared.resized, name: blob.name || name
      }
      close()
      renderAttachment()
      input.focus()
      announce('Image added. Press Enter to search it with Google Lens, or add words first.')
    } catch {
      announce('Helm couldn’t read that image')
    }
  }

  function attachUrl(url) {
    if (url.startsWith('data:')) {
      fetch(url).then(response => response.blob()).then(blob => attachFile(blob)).catch(() => announce('Helm couldn’t read that image'))
      return
    }
    if (attachment?.preview) URL.revokeObjectURL(attachment.preview)
    attachment = { kind: 'url', url }
    close()
    renderAttachment()
    input.focus()
    announce('Image link added. Press Enter to search it with Google Lens.')
  }

  lensBtn.addEventListener('click', () => fileInput.click())
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (file) attachFile(file, file.name)
  })

  const imageFile = transfer => {
    for (const file of transfer?.files || []) if (file.type.startsWith('image/')) return file
    for (const item of transfer?.items || []) if (item.kind === 'file' && item.type.startsWith('image/')) return item.getAsFile()
    return null
  }
  const editable = target => target instanceof HTMLElement && target !== input && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

  // Cmd+V anywhere on the page: a screenshot or copied image becomes the
  // search; an image link becomes one too; other text lands in the box.
  document.addEventListener('paste', event => {
    if (editable(event.target)) return
    const file = imageFile(event.clipboardData)
    if (file) {
      event.preventDefault()
      attachFile(file, file.name && file.name !== 'image.png' ? file.name : 'Pasted image')
      return
    }
    const text = event.clipboardData?.getData('text/plain') || ''
    const imageUrl = imageUrlFrom(text)
    if (imageUrl && !input.value.trim()) {
      event.preventDefault()
      attachUrl(imageUrl)
      return
    }
    if (event.target !== input && text) {
      event.preventDefault()
      input.focus()
      input.setRangeText(text.trim(), input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, 'end')
      refresh()
    }
  })

  // Drag an image file, or an image from another page, anywhere onto the page.
  let depth = 0
  const carriesImage = transfer => [...(transfer?.types || [])].some(type => type === 'Files' || type === 'text/uri-list')
  document.addEventListener('dragenter', event => {
    if (!carriesImage(event.dataTransfer)) return
    event.preventDefault()
    depth++
    document.body.classList.add('dragging')
  })
  document.addEventListener('dragover', event => {
    if (!carriesImage(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  })
  document.addEventListener('dragleave', () => {
    if (--depth <= 0) {
      depth = 0
      document.body.classList.remove('dragging')
    }
  })
  document.addEventListener('drop', event => {
    depth = 0
    document.body.classList.remove('dragging')
    const transfer = event.dataTransfer
    if (!transfer) return
    event.preventDefault()
    const file = imageFile(transfer)
    if (file) return attachFile(file, file.name)
    const html = transfer.getData('text/html')
    const src = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img[src]')?.src
    if (src && /^(https?|data):/i.test(src)) return attachUrl(src)
    const link = (transfer.getData('text/uri-list') || transfer.getData('text/plain') || '').split('\n').find(line => line && !line.startsWith('#'))?.trim()
    if (!link) return
    const imageUrl = imageUrlFrom(link)
    if (imageUrl) return attachUrl(imageUrl)
    input.value = link
    input.focus()
    refresh()
  })

  // "/" focuses the box, as on google.com; so does typing with nothing focused.
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (document.activeElement && document.activeElement !== document.body) return
    if (document.querySelector('dialog[open], .panel:not([hidden]), .menu')) return
    if (event.key === '/') {
      event.preventDefault()
      input.focus()
    } else if (event.key.length === 1 && event.key !== ' ') input.focus()
  })

  // Back from a results page restores this page from the back/forward cache.
  addEventListener('pageshow', () => busy(false))

  placeholder()
  return {
    input,
    ring,
    update() {
      placeholder()
      cache.clear()
      if (document.activeElement === input && input.value.trim()) refresh()
    },
    attachFile,
    attachUrl,
    get attachment() { return attachment }
  }
}
