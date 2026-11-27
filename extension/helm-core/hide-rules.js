// Stable selectors and fallback fingerprints for "hide an item" rules.
// Order of preference: a stable id, then data-* / aria-* / role attributes,
// then a tag:nth-of-type path anchored on the nearest stable ancestor.
// Class names are never used, so CSS-module hashes cannot break a rule.
globalThis.helmHideRules ??= (() => {
  const esc = CSS.escape
  const PRIORITY = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-cy', 'data-component',
    'data-module', 'data-section', 'data-region', 'data-widget', 'data-block', 'data-ad-slot', 'data-ad',
    'aria-label', 'role']
  // Attributes that describe state, not identity.
  const STATEFUL = /^(aria-(expanded|hidden|selected|checked|pressed|current|busy|disabled|invalid|live|activedescendant|owns|controls|labelledby|describedby|valuenow|valuetext|posinset|setsize|modal|atomic|relevant|sort)|data-(state|active|open|opened|closed|visible|hidden|show|shown|selected|focus|focused|focus-visible|hover|hovered|highlighted|pressed|checked|disabled|loading|loaded|index|key|id|uid|reactid|orientation|side|align|timestamp|ts|time|src|srcset|lazy|google-query-id|load-complete|ad-rendered|aos.*|v-[0-9a-f]+|headlessui-.*|radix-.*|react-.*|testing-.*|helm-.*))$/
  const GENERATED = /^[:«]|[:»]$|^(ember|yui_|ext-gen|gwt-|j_id|mui-|radix-|headlessui-|react-aria|rc-|downshift-|cdk-|mat-|tippy-|popover-)|[0-9a-f]{8}-[0-9a-f]{4}|\d{4,}/i

  // "x7Fk2", "a1b2c3": short tokens that mix letters and digits look hashed.
  const hashed = value => value.split(/[-_:.\s]+/).some(part =>
    part.length >= 5 && /\d/.test(part) && /[a-z]/i.test(part) && !/^[a-z]+\d{1,2}$/i.test(part))
  const unstable = value => !value || value.length > 80 || /[\n\r\t]/.test(value) || GENERATED.test(value) || hashed(value)

  const unique = (selector, element) => {
    try {
      const found = document.querySelectorAll(selector)
      return found.length === 1 && found[0] === element
    } catch {
      return false
    }
  }

  function attributeSelectors(element) {
    const names = element.getAttributeNames()
    const rest = names.filter(name => /^(data|aria)-/.test(name) && !PRIORITY.includes(name)).sort()
    const out = []
    for (const name of [...PRIORITY.filter(name => names.includes(name)), ...rest]) {
      if (STATEFUL.test(name)) continue
      const value = element.getAttribute(name)
      if (!unstable(value)) out.push(`${esc(element.localName)}[${esc(name)}="${esc(value)}"]`)
    }
    return out
  }

  function ownSelector(element) {
    if (element.id && !unstable(element.id) && unique(`#${esc(element.id)}`, element)) return `#${esc(element.id)}`
    return attributeSelectors(element).find(selector => unique(selector, element)) || null
  }

  function step(element) {
    let index = 1
    for (let sibling = element.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
      if (sibling.localName === element.localName) index++
    }
    return `${esc(element.localName)}:nth-of-type(${index})`
  }

  function selectorFor(element) {
    const own = ownSelector(element)
    if (own) return { selector: own, kind: 'attr' }
    const path = [step(element)]
    for (let node = element.parentElement; node; node = node.parentElement) {
      if (node === document.body || node === document.documentElement) {
        path.unshift(node.localName)
        break
      }
      const anchor = ownSelector(node)
      if (anchor) {
        const selector = [anchor, ...path].join(' > ')
        if (unique(selector, element)) return { selector, kind: 'path' }
      }
      path.unshift(step(node))
    }
    return { selector: path.join(' > '), kind: 'path' }
  }

  // First visible-ish words of an element, cheap even for huge subtrees.
  function snippet(element, length = 60) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    let text = ''
    for (let node = walker.nextNode(); node && text.length < length + 24; node = walker.nextNode()) {
      const parent = node.parentElement?.localName
      if (parent === 'script' || parent === 'style' || parent === 'noscript' || parent === 'template') continue
      text = `${text} ${node.data}`.replace(/\s+/g, ' ')
    }
    return text.trim().slice(0, length)
  }

  const round = value => Math.round(value / 8) * 8

  function fingerprint(element) {
    const box = element.getBoundingClientRect()
    return { tag: element.localName, width: round(box.width), height: round(box.height), text: snippet(element) }
  }

  function sizeMatches(element, print) {
    if (!print.width || !print.height) return false
    const box = element.getBoundingClientRect()
    return box.width > 0 && Math.abs(box.width - print.width) <= 24 && Math.abs(box.height - print.height) <= 24
  }

  // Re-find an element from its fingerprint after its selector stopped matching.
  function search(print, hidden) {
    let best = []
    let top = 0
    for (const element of document.getElementsByTagName(print.tag)) {
      if (print.text && snippet(element) !== print.text) continue
      const score = (print.text ? 2 : 0) + (hidden.has(element) || sizeMatches(element, print) ? 1 : 0)
      if (!score) continue
      if (score > top) {
        top = score
        best = [element]
      } else if (score === top) {
        best.push(element)
      }
    }
    if (best.length === 1) return best[0]
    // Nested wrappers that share the same text: hide the outermost one.
    return best.find(candidate => best.every(other => candidate.contains(other))) || null
  }

  // Returns { hide, keep }. Empty means the stylesheet already handles the rule.
  function resolve(rule, hidden) {
    const print = rule.fingerprint
    let matches = []
    try { matches = document.querySelectorAll(rule.selector) } catch {}
    if (rule.kind === 'attr') return matches.length ? {} : { hide: search(print, hidden) }
    const element = matches[0]
    if (!element) return { hide: search(print, hidden) }
    if (element.localName === print.tag && (!print.text || snippet(element) === print.text)) return {}
    // The path now points somewhere else. If the original is elsewhere, follow it.
    const found = search(print, hidden)
    if (found && found !== element) return { hide: found, keep: element }
    // Same tag, new text and no better match: content rotated (ads do this). Trust the path.
    return element.localName === print.tag ? {} : { keep: element }
  }

  return { selectorFor, fingerprint, resolve, snippet }
})()
