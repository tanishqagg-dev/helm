// Auto-clean: hides cookie/consent banners, newsletter modals, "open in app"
// banners and floating mini players. On by default, switchable per site.
// It only considers fixed or sticky elements, needs both a geometry signal and
// a text/attribute signal, and refuses anything that looks like sign-in,
// payment, a main video, or something the reader has touched.
(() => {
  if (globalThis.helmClean) return
  const key = `clean:${location.origin}`
  const token = crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
  const ATTR = `data-helm-clean-${token}`
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(`[${ATTR}]:not(#h3lm-0):not(#h3lm-0):not(#h3lm-0) { display: none !important; }`)

  const CONSENT_ATTR = /cookie|consent|gdpr|ccpa|onetrust|optanon|didomi|cookiebot|cybot|truste|trustarc|qc-cmp|quantcast|\bcmp\b|cmp[-_]|usercentrics|osano|iubenda|sp_message|termly|klaro|cookieyes|cky-|cmplz|axeptio|tarteaucitron|evidon|privacy-banner/i
  const CONSENT_TEXT = /\bcookies?\b|\bconsent\b|\bgdpr\b|privacy (choices|preferences|settings)/i
  const CONSENT_ACTION = /accept|agree|allow|reject|decline|got it|i understand|manage|preferences|settings|continue/i
  const NEWSLETTER = /newsletter|subscribe|sign[ -]?up|join our (mailing )?list|mailing list|enter your email|get \d+% off|unlock \d+%|optin|opt-in|klaviyo|mailchimp|privy|omnisend|optinmonster|exit-intent|email-capture|lead-capture/i
  const APP = /open in (the )?app|get the app|download (the |our )?app|use the app|continue in (the )?app|install (the |our )?app|open app|view in app|better in the app|smart-?app-?banner|app-?banner|open-?in-?app|get-?the-?app|app-?promo|branch-banner/i
  const PAYMENT_TEXT = /\b(checkout|payment|billing|card number|cvv|cvc)\b/i
  const PLAYER = 'video, iframe[src*="youtube.com/embed"], iframe[src*="youtube-nocookie"], iframe[src*="player.vimeo"], '
    + 'iframe[src*="jwplayer"], iframe[src*="dailymotion"], iframe[src*="brightcove"], iframe[src*="wistia"]'
  const GUARD = 'input[type=password], input[autocomplete~="current-password"], input[autocomplete~="new-password"], '
    + 'input[autocomplete^="cc-"], input[name*="card" i], input[name*="cvc" i], iframe[src*="stripe"], '
    + 'iframe[src*="braintree"], iframe[src*="paypal"], iframe[src*="adyen"], iframe[src*="checkout"], [data-stripe]'
  const EMAIL = 'input[type=email], input[name*="email" i], input[autocomplete~="email"], input[placeholder*="email" i]'
  const BUTTONS = 'button, [role=button], a, input[type=button], input[type=submit]'
  const SKIP = new Set(['script', 'style', 'link', 'meta', 'noscript', 'template', 'svg', 'br', 'img', 'source', 'picture', 'canvas'])

  let settings = { off: false, allow: [] }
  let loaded = false
  const records = [] // { element, kind, signature, backdrops, dialog }
  let unlocked = null
  const touched = [] // WeakRefs to elements the reader pressed, typed in or focused

  const normalize = text => text.replace(/\s+/g, ' ').trim()
  const textOf = element => normalize((element.textContent || '').slice(0, 3000))
  const signature = (element, kind) => `${kind}|${element.localName}|${element.id}|${textOf(element).slice(0, 40)}`

  function attributeText(element) {
    const parts = []
    const nodes = [element, ...element.querySelectorAll('[id], [class], [aria-label], [role]')].slice(0, 40)
    for (const node of nodes) {
      parts.push(node.id, node.getAttribute('class'), node.getAttribute('aria-label'), node.getAttribute('role'))
      for (const name of node.getAttributeNames()) {
        if (name.startsWith('data-') && !name.startsWith('data-helm')) parts.push(name, node.getAttribute(name).slice(0, 60))
      }
    }
    return parts.filter(Boolean).join(' ')
  }

  const remember = event => {
    const target = event.composedPath?.()[0] || event.target
    if (target instanceof Node) touched.push(new WeakRef(target))
    if (touched.length > 20) touched.shift()
  }
  for (const type of ['pointerdown', 'keydown', 'focusin', 'input']) addEventListener(type, remember, { capture: true, passive: true })

  function guarded(element, text) {
    if (element.closest('helm-core-ui')) return true
    if (element.matches(GUARD) || element.querySelector(GUARD) || PAYMENT_TEXT.test(text)) return true
    const active = document.activeElement
    if (active && active !== document.body && active !== document.documentElement && element.contains(active)) return true
    if (touched.some(ref => { const node = ref.deref(); return node && element.contains(node) })) return true
    const full = document.fullscreenElement
    if (full && (element.contains(full) || full.contains(element))) return true
    if (document.pictureInPictureElement && element.contains(document.pictureInPictureElement)) return true
    return false
  }

  function classify(element, style, box, cover) {
    const vw = innerWidth
    const vh = innerHeight
    if (box.width < 40 || box.height < 20 || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return null
    if (element.getElementsByTagName('*').length > 600) return null // Too much page to be a banner.
    const touchesEdge = box.top <= 24 || box.bottom >= vh - 24 || box.left <= 24 || box.right >= vw - 24
    const text = textOf(element)

    const player = element.matches(PLAYER) ? element : element.querySelector(PLAYER)
    if (player) {
      // A floating mini player: a small fixed box near a corner. Big players are content.
      if (style.position !== 'fixed' || cover >= 0.25) return null
      const corner = (box.right >= vw - 48 || box.left <= 48) && (box.bottom >= vh - 160 || box.top <= 160)
      if (!corner) return null
      if (player.localName === 'video' && !player.paused && !player.muted && player.volume > 0) return null
      return guarded(element, text) ? null : 'player'
    }

    if (!(cover >= 0.25 || touchesEdge)) return null
    if (guarded(element, text)) return null
    const attrs = attributeText(element)
    const links = element.getElementsByTagName('a').length
    const navigation = element.matches('header, nav, [role=navigation]') || !!element.querySelector('nav, [role=navigation]') || links > 8
    const z = Number.parseInt(style.zIndex, 10) || 0

    if (CONSENT_ATTR.test(attrs) && !element.matches('header, nav')) return 'consent'
    if (!navigation && CONSENT_TEXT.test(text) && CONSENT_ACTION.test(text) && text.length < 2000 && element.querySelector(BUTTONS)) return 'consent'
    if (!navigation && element.querySelector(EMAIL) && (NEWSLETTER.test(attrs) || NEWSLETTER.test(text))
      && (cover >= 0.25 || z >= 100 || touchesEdge)) return 'newsletter'
    const wide = box.width >= vw * 0.6
    // Top or bottom strip; app banners often sit just under a fixed site header.
    const pinned = box.top <= vh * 0.15 || box.bottom >= vh * 0.85
    if (!navigation && wide && pinned && box.height <= vh * 0.35 && text.length < 600 && (APP.test(attrs) || APP.test(text))) return 'app'
    return null
  }

  // Full-screen, wordless overlays next to a removed modal are its backdrop.
  function backdropsNear(element) {
    const out = []
    for (const sibling of element.parentElement?.children || []) {
      if (sibling === element || sibling.hasAttribute(ATTR) || sibling.localName === 'helm-core-ui') continue
      const style = getComputedStyle(sibling)
      if (style.position !== 'fixed' || style.display === 'none') continue
      const box = sibling.getBoundingClientRect()
      if (box.width * box.height < innerWidth * innerHeight * 0.9) continue
      if (textOf(sibling).length > 2 || sibling.querySelector('img, video, iframe, input, button, a')) continue
      out.push(sibling)
    }
    return out
  }

  function clean(element, kind) {
    const record = { element, kind, signature: signature(element, kind), backdrops: [], dialog: false }
    if (element.localName === 'dialog' && element.matches(':modal')) {
      record.dialog = true
      element.close()
    }
    element.setAttribute(ATTR, '')
    if (kind === 'consent' || kind === 'newsletter') {
      for (const backdrop of backdropsNear(element)) {
        backdrop.setAttribute(ATTR, '')
        record.backdrops.push(backdrop)
      }
    }
    records.push(record)
  }

  function restore(record) {
    record.element.removeAttribute(ATTR)
    for (const backdrop of record.backdrops) backdrop.removeAttribute(ATTR)
    if (record.dialog && record.element.isConnected && !record.element.open) {
      try { record.element.showModal() } catch {}
    }
  }

  // Drop records the page removed; un-hide mini players that docked back into the page.
  function revalidate() {
    for (let i = records.length - 1; i >= 0; i--) {
      const record = records[i]
      if (!record.element.isConnected) records.splice(i, 1)
      else if (record.kind === 'player' && getComputedStyle(record.element).position !== 'fixed') {
        restore(record)
        records.splice(i, 1)
      }
    }
  }

  // Undo the usual scroll locks once the modal that set them is gone.
  function releaseScroll(blockers) {
    if (unlocked || blockers) return
    const html = document.documentElement
    const body = document.body
    const htmlStyle = getComputedStyle(html)
    const bodyStyle = getComputedStyle(body)
    const clipped = value => value === 'hidden' || value === 'clip'
    const fixedBody = bodyStyle.position === 'fixed'
    if (!clipped(htmlStyle.overflowY) && !clipped(bodyStyle.overflowY) && !fixedBody) return
    const saved = []
    const set = (element, name, value) => {
      saved.push([element, name, element.style.getPropertyValue(name), element.style.getPropertyPriority(name)])
      element.style.setProperty(name, value, 'important')
    }
    const offset = fixedBody ? -(Number.parseFloat(bodyStyle.top) || 0) : 0
    if (clipped(htmlStyle.overflowY)) set(html, 'overflow-y', 'auto')
    if (clipped(bodyStyle.overflowY)) set(body, 'overflow-y', 'visible')
    if (fixedBody) {
      set(body, 'position', 'static')
      set(body, 'top', 'auto')
    }
    unlocked = saved
    if (offset > 0) scrollTo({ top: offset, behavior: 'instant' })
  }

  function relock() {
    if (!unlocked) return
    for (const [element, name, value, priority] of unlocked.reverse()) {
      if (value) element.style.setProperty(name, value, priority)
      else element.style.removeProperty(name)
    }
    unlocked = null
  }

  function nextElement(node, descend) {
    if (descend && node.firstElementChild) return node.firstElementChild
    for (; node && node !== document.body; node = node.parentElement) {
      if (node.nextElementSibling) return node.nextElementSibling
    }
    return null
  }

  function scan() {
    if (settings.off || !loaded || !document.body || document.hidden) return
    revalidate()
    const viewport = innerWidth * innerHeight
    let blockers = 0
    let node = document.body.firstElementChild
    while (node) {
      let descend = !SKIP.has(node.localName) && node.localName !== 'helm-core-ui' && !node.hasAttribute(ATTR)
      if (descend) {
        const style = getComputedStyle(node)
        if (style.display === 'none') descend = false
        else if (style.position === 'fixed' || style.position === 'sticky') {
          const box = node.getBoundingClientRect()
          const width = Math.max(0, Math.min(box.right, innerWidth) - Math.max(box.left, 0))
          const height = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0))
          const cover = (width * height) / viewport
          const kind = width && height ? classify(node, style, box, cover) : null
          if (kind && !settings.allow.includes(signature(node, kind))) {
            clean(node, kind)
            descend = false
          } else if (style.position === 'fixed' && cover >= 0.5) {
            blockers++
          }
        }
      }
      node = nextElement(node, descend)
    }
    if (records.some(record => record.kind === 'consent' || record.kind === 'newsletter')) releaseScroll(blockers)
  }

  // Throttled and self-pacing: at most every 500 ms, slower on heavy pages.
  let last = -Infinity
  let cost = 0
  let timer = 0
  const run = () => {
    clearTimeout(timer)
    timer = 0
    const start = performance.now()
    scan()
    last = performance.now()
    cost = last - start
  }
  const schedule = () => {
    if (timer || settings.off) return
    const wait = last + Math.max(500, cost * 25) - performance.now()
    if (wait <= 0) run()
    else timer = setTimeout(run, wait)
  }
  const observer = new MutationObserver(schedule)

  function start() {
    observer.disconnect()
    observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'open', 'hidden'] })
    schedule()
  }
  function stop() {
    observer.disconnect()
    clearTimeout(timer)
    timer = 0
    for (const record of records.splice(0)) restore(record)
    relock()
  }
  addEventListener('scroll', schedule, { capture: true, passive: true })
  addEventListener('resize', schedule, { passive: true })
  document.addEventListener('visibilitychange', schedule)
  document.addEventListener('DOMContentLoaded', schedule)
  addEventListener('load', schedule)

  function useSettings(value) {
    settings = { off: !!value?.off, allow: Array.isArray(value?.allow) ? value.allow : [] }
    if (settings.off) stop()
    else start()
  }
  async function persist() {
    if (!settings.off && !settings.allow.length) await chrome.storage.local.remove(key)
    else await chrome.storage.local.set({ [key]: settings })
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !Object.hasOwn(changes, key)) return
    loaded = true
    useSettings(changes[key].newValue)
  })
  chrome.storage.local.get(key).then(result => {
    if (loaded) return
    loaded = true
    useSettings(result[key])
  })
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]

  globalThis.helmClean = {
    count: () => records.length,
    enabled: () => !settings.off,
    async toggle() {
      settings = { ...settings, off: !settings.off }
      if (settings.off) stop()
      else start()
      await persist()
      return !settings.off
    },
    // Restores what was cleaned here and remembers it, so this site keeps it.
    async undo() {
      const signatures = records.map(record => record.signature)
      for (const record of records.splice(0)) restore(record)
      relock()
      if (signatures.length) {
        settings = { ...settings, allow: [...new Set([...settings.allow, ...signatures])].slice(-200) }
        await persist()
      }
      return signatures.length
    }
  }
})()
