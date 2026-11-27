// Hide an item: per-site rules applied from document_start, plus the picker.
(() => {
  if (globalThis.helmHide) return
  const tools = globalThis.helmHideRules
  const key = `hide:${location.origin}`
  const token = crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
  const HIDE = `data-helm-hide-${token}`
  const KEEP = `data-helm-keep-${token}`
  // Three never-matching ids lift specificity above ordinary page rules.
  const BOOST = ':not(#h3lm-0):not(#h3lm-0):not(#h3lm-0)'
  const sheet = new CSSStyleSheet()
  const pickSheet = new CSSStyleSheet()
  pickSheet.replaceSync('iframe, embed, object { pointer-events: none !important; }')

  let rules = []
  let revealed = false
  let loaded = false
  let hidden = new Set()
  let kept = new Set()
  let picker = null

  const adopt = target => {
    if (!document.adoptedStyleSheets.includes(target)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, target]
  }
  const drop = target => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(item => item !== target)
  }

  function writeSheet() {
    const lines = []
    if (!revealed) {
      lines.push(`[${HIDE}]${BOOST} { display: none !important; }`)
      for (const rule of rules) {
        // Path rules can point at the wrong element after a redesign; KEEP marks those.
        const selector = rule.kind === 'attr' ? rule.selector : `:is(${rule.selector}):not([${KEEP}])`
        lines.push(`${selector}${BOOST} { display: none !important; }`)
      }
    }
    sheet.replaceSync(lines.join('\n'))
    adopt(sheet)
  }

  function mark(current, next, attribute) {
    for (const element of current) if (!next.has(element)) element.removeAttribute(attribute)
    for (const element of next) if (!element.hasAttribute(attribute)) element.setAttribute(attribute, '')
  }

  function apply() {
    const nextHidden = new Set()
    const nextKept = new Set()
    if (!revealed) {
      for (const rule of rules) {
        const { hide, keep } = tools.resolve(rule, hidden)
        if (hide) nextHidden.add(hide)
        if (keep) nextKept.add(keep)
      }
    }
    mark(hidden, nextHidden, HIDE)
    mark(kept, nextKept, KEEP)
    hidden = nextHidden
    kept = nextKept
  }

  // Throttled, leading edge: the first change in a quiet period is handled inside
  // the observer callback, before the browser paints. Slow pages back off.
  let last = -Infinity
  let cost = 0
  let timer = 0
  const run = () => {
    clearTimeout(timer)
    timer = 0
    const start = performance.now()
    apply()
    last = performance.now()
    cost = last - start
  }
  const schedule = () => {
    if (timer) return
    const wait = last + Math.max(100, cost * 20) - performance.now()
    if (wait <= 0) run()
    else timer = setTimeout(run, wait)
  }
  const observer = new MutationObserver(schedule)

  function refresh() {
    writeSheet()
    run()
    observer.disconnect()
    if (rules.length && !revealed) observer.observe(document, { childList: true, subtree: true })
  }

  // Lifts prehide.css, which holds pages with rules invisible until this point.
  function markReady() {
    if (document.documentElement) {
      document.documentElement.setAttribute('data-helm-core-ready', '')
      return
    }
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return
      observer.disconnect()
      document.documentElement.setAttribute('data-helm-core-ready', '')
    }).observe(document, { childList: true })
  }

  function setRules(list) {
    rules = Array.isArray(list) ? list : []
    refresh()
    markReady()
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !Object.hasOwn(changes, key)) return
    loaded = true
    setRules(changes[key].newValue)
  })
  chrome.storage.local.get(key).then(result => {
    if (!loaded) {
      loaded = true
      setRules(result[key])
    }
  })

  async function save(rule) {
    const { [key]: stored = [] } = await chrome.storage.local.get(key)
    if (!stored.some(item => item.selector === rule.selector)) await chrome.storage.local.set({ [key]: [...stored, rule] })
  }

  const PICKER_CSS = `
    .box { position: fixed; box-sizing: border-box; border: 2px solid #1F4BFF; border-radius: 3px;
      background: rgb(31 75 255 / .12); pointer-events: none; }
    .bar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); display: flex; gap: 12px;
      align-items: center; padding: 9px 14px; border-radius: 10px; background: #0B0F2A; color: #F7F5F0;
      font: 13px/1.3 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; white-space: nowrap;
      box-shadow: 0 8px 28px rgb(11 15 42 / .3); }
    .count { color: rgb(247 245 240 / .64); }
    .count:empty { display: none; }
    [hidden] { display: none !important; }`

  function startPicker() {
    const host = document.createElement('helm-core-ui')
    host.style.cssText = 'all: initial !important; position: fixed !important; inset: 0 !important;'
      + ' z-index: 2147483647 !important; pointer-events: none !important; display: block !important;'
    const root = host.attachShadow({ mode: 'closed' })
    root.innerHTML = `<style>${PICKER_CSS}</style><div class="box" hidden></div>`
      + '<div class="bar"><span>Click an item to hide it. ↑ selects a larger area. Esc when done.</span>'
      + '<span class="count"></span></div>'
    const box = root.querySelector('.box')
    const count = root.querySelector('.count')
    let base = null
    let current = null
    let trail = []
    let picked = 0

    const draw = () => {
      if (!current?.isConnected) {
        box.hidden = true
        return
      }
      const { left, top, width, height } = current.getBoundingClientRect()
      box.hidden = false
      Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })
    }
    const INLINE_OK = new Set(['img', 'video', 'iframe', 'svg', 'canvas', 'picture', 'input', 'button', 'select', 'textarea'])
    const choose = event => {
      let element = event.target
      if (!(element instanceof Element) || element === document.documentElement || element === document.body) return null
      // Words and links are rarely what someone means to hide; climb to their block.
      while (element.parentElement && element.parentElement !== document.body && !INLINE_OK.has(element.localName)
        && /^(inline|contents)$/.test(getComputedStyle(element).display)) element = element.parentElement
      return element
    }
    function hideCurrent() {
      const element = current
      if (!element) return
      const rule = { ...tools.selectorFor(element), fingerprint: tools.fingerprint(element), added: Date.now() }
      element.setAttribute(HIDE, '')
      hidden.add(element)
      revealed = false
      if (!rules.some(item => item.selector === rule.selector)) {
        rules = [...rules, rule]
        save(rule)
      }
      refresh()
      picked++
      count.textContent = `${picked} hidden`
      base = current = null
      trail = []
      draw()
    }

    const listeners = new AbortController()
    const on = (type, callback) => addEventListener(type, callback, { capture: true, signal: listeners.signal })
    const consume = event => {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    on('pointermove', event => {
      const element = choose(event)
      if (element === base) return
      base = current = element
      trail = []
      draw()
    })
    on('scroll', draw)
    on('resize', draw)
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'auxclick', 'dblclick', 'contextmenu', 'touchstart', 'touchend']) on(type, consume)
    on('click', event => {
      consume(event)
      const element = choose(event)
      if (element && element !== base) {
        base = current = element
        trail = []
      }
      hideCurrent()
    })
    on('keydown', event => {
      if (event.key === 'Escape') {
        consume(event)
        stop()
      } else if (event.key === 'ArrowUp' && current?.parentElement
        && current.parentElement !== document.body && current.parentElement !== document.documentElement) {
        consume(event)
        trail.push(current)
        current = current.parentElement
        draw()
      } else if (event.key === 'ArrowDown' && trail.length) {
        consume(event)
        current = trail.pop()
        draw()
      } else if (event.key === 'Enter' && current) {
        consume(event)
        hideCurrent()
      }
    })
    function stop() {
      listeners.abort()
      host.remove()
      drop(pickSheet)
      picker = null
    }
    adopt(pickSheet)
    document.documentElement.append(host)
    return { stop }
  }

  globalThis.helmHide = {
    pick() { picker ??= startPicker() },
    count: () => rules.length,
    revealed: () => revealed,
    toggleReveal() {
      revealed = !revealed
      refresh()
      return revealed
    },
    async forget() {
      revealed = false
      setRules([])
      await chrome.storage.local.remove(key)
    }
  }
})()
