// The command bar. Opened by the toolbar button or Cmd+E (_execute_action).
// Three groups, as in the prototype: Ask (hand the query to the agent panel),
// Helm (actions.js) and Tabs (fuzzy search over open tabs).
import { collectActions } from './actions.js'
import { askClaude } from './ask.js'
import { icon } from './icons.js'
import { animate, hoverPill, installSprings, ring, stagger } from './motion.js'
import { faviconFor, hostOf, siteAccess } from './site.js'

const CONTENT_SCRIPTS = ['hide-rules.js', 'hide.js', 'clean.js', 'content.js']
const $ = id => document.getElementById(id)
const input = $('query')
const list = $('list')
const site = $('site')
let context
let actions = []
let tabs = []
let shown = []
let selected = 0
let running = false
let boatHost = null

// Helm's motion: springs, the fluid ring round the field (quieter than the
// new tab's) and the shared highlight pill, which here is the selection.
installSprings()
const fieldRing = ring(document.querySelector('.cmd-in'), { intensity: 0.6 })
const pill = hoverPill(list, { items: () => [...list.querySelectorAll('.cmd-item')], follow: false })
let firstRender = true
animate(document.querySelector('.cmd-box'), [{ opacity: 0, transform: 'translateY(-10px) scale(.97)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'backwards' })
input.addEventListener('input', () => fieldRing.type())

// Fuzzy score: exact alias > title prefix > every word prefixed > initials > word prefix >
// subsequence (three or more characters only, so short queries stay precise).
function score(query, action) {
  const q = query.trim().toLowerCase()
  if (!q) return 1
  const title = action.title.toLowerCase()
  const words = title.split(/[^a-z0-9]+/).filter(Boolean)
  let best = 0
  for (const alias of action.aliases) {
    if (alias === q) best = Math.max(best, 100)
    else if (alias.startsWith(q)) best = Math.max(best, 80)
  }
  if (title.startsWith(q)) best = Math.max(best, 90)
  if (words.map(word => word[0]).join('').startsWith(q)) best = Math.max(best, 75)
  if (words.some(word => word.startsWith(q))) best = Math.max(best, 70)
  const tokens = q.split(/\s+/)
  if (tokens.length > 1 && tokens.every(token => words.some(word => word.startsWith(token)))) best = Math.max(best, 85)
  if (best || q.length < 3) return best
  // Characters in order; reward word starts and runs.
  let position = 0
  let points = 0
  let previous = -2
  for (const char of q) {
    const found = title.indexOf(char, position)
    if (found < 0) return 0
    points += 1 + (found === 0 || /[^a-z0-9]/.test(title[found - 1]) ? 2 : 0) + (found === previous + 1 ? 1 : 0)
    previous = found
    position = found + 1
  }
  return Math.min(60, 10 + points * 2)
}

const rank = (items, query, scorer = score) => items
  .map((item, order) => ({ item, order, points: scorer(query, item) }))
  .filter(entry => entry.points > 0)
  .sort((a, b) => b.points - a.points || a.order - b.order)
  .map(entry => entry.item)

// Tabs match on their title, their host, or the host's parts ("hub" finds github.com).
const tabScore = (query, item) => Math.max(score(query, item), score(query, { title: item.sub, aliases: [] }))

function tabItem(tab) {
  const host = hostOf(tab.url)
  const web = /^https?:/i.test(tab.url || '')
  return {
    id: `tab-${tab.id}`,
    kind: 'tab',
    title: tab.title || host || tab.url || 'Untitled tab',
    sub: host,
    aliases: host ? [host, ...host.split('.')] : [],
    favicon: web ? faviconFor(tab.url) : null,
    run: async () => {
      await chrome.tabs.update(tab.id, { active: true })
      if (tab.windowId !== context.tab?.windowId) await chrome.windows.update(tab.windowId, { focused: true })
    }
  }
}

function askItem(query) {
  return {
    id: 'ask',
    kind: 'ask',
    title: query ? `Ask Claude: “${query}”` : 'Ask Claude to do something in this tab',
    // No await before askClaude: sidePanel.open needs this key press's gesture.
    run: () => askClaude(query, context.tab.windowId)
  }
}

function groups() {
  const query = input.value.trim()
  const helm = query ? rank(actions, query) : actions
  const matchingTabs = query ? rank(tabs, query, tabScore).slice(0, 6) : tabs.slice(0, 4)
  const ask = askItem(query)
  // A matching action beats Ask, as in the prototype.
  const result = query && helm.length ? [['Helm', helm], ['Ask', [ask]]] : [['Ask', [ask]], ['Helm', helm]]
  if (matchingTabs.length) result.push(['Tabs', matchingTabs])
  return result.filter(([, items]) => items.length)
}

function row(item, index) {
  const element = document.createElement('li')
  element.id = `action-${item.id}`
  element.className = `cmd-item${item.kind === 'ask' ? ' ask-item' : ''}`
  element.setAttribute('role', 'option')
  element.setAttribute('aria-selected', String(index === selected))
  if (item.disabled) element.setAttribute('aria-disabled', 'true')
  const ico = document.createElement('span')
  ico.className = 'ico'
  if (item.kind === 'ask') ico.dataset.boat = ''
  else if (item.kind === 'tab') {
    if (item.favicon) {
      const image = document.createElement('img')
      image.alt = ''
      image.src = item.favicon
      ico.append(image)
    } else ico.innerHTML = icon('globe', 14)
  } else ico.innerHTML = icon(item.icon || 'sparkles', 14)
  const label = document.createElement('span')
  label.className = 'lbl'
  const title = document.createElement('span')
  title.className = 'title'
  title.textContent = item.title
  label.append(title)
  if (item.sub) {
    const sub = document.createElement('em')
    sub.textContent = item.sub
    label.append(sub)
  }
  const hint = document.createElement('span')
  hint.className = 'hint'
  hint.textContent = item.disabled ? 'Unavailable' : item.hint || ''
  const keys = document.createElement('span')
  keys.className = 'k'
  for (const key of item.keys || (index === selected ? ['↵'] : [])) {
    const kbd = document.createElement('kbd')
    kbd.textContent = key
    keys.append(kbd)
  }
  element.append(ico, label, hint, keys)
  element.addEventListener('mousemove', () => select(index))
  element.addEventListener('click', () => run(item))
  return element
}

function render() {
  const all = groups()
  shown = all.flatMap(([, items]) => items)
  selected = Math.min(selected, Math.max(0, shown.length - 1))
  list.replaceChildren(pill.element)
  let index = 0
  for (const [name, items] of all) {
    const label = document.createElement('li')
    label.className = 'cmd-group'
    label.setAttribute('role', 'presentation')
    label.textContent = name
    list.append(label)
    for (const item of items) list.append(row(item, index++))
  }
  input.setAttribute('aria-activedescendant', shown[selected] ? `action-${shown[selected].id}` : '')
  placeBoat()
  const current = shown[selected] && $(`action-${shown[selected].id}`)
  pill.to(current || null, firstRender)
  if (firstRender) {
    firstRender = false
    stagger(list.querySelectorAll('.cmd-item, .cmd-group'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { spring: 'smooth', each: 14, from: 40, fill: 'backwards' })
  }
}

function select(index) {
  if (index === selected || !shown.length) return
  const previous = shown[selected]
  selected = (index + shown.length) % shown.length
  for (const item of [previous, shown[selected]]) {
    const element = item && $(`action-${item.id}`)
    if (!element) continue
    const on = item === shown[selected]
    element.setAttribute('aria-selected', String(on))
    if (!item.keys) {
      const keys = element.querySelector('.k')
      keys.replaceChildren()
      if (on) {
        const kbd = document.createElement('kbd')
        kbd.textContent = '↵'
        keys.append(kbd)
      }
    }
  }
  input.setAttribute('aria-activedescendant', `action-${shown[selected].id}`)
  const element = $(`action-${shown[selected].id}`)
  element?.scrollIntoView({ block: 'nearest' })
  pill.to(element)
}

// The Ask row's boat. The mascot scripts load after the first render so they
// never delay the bar; the same boat moves into each new Ask row.
function placeBoat() {
  if (boatHost) list.querySelector('[data-boat]')?.append(boatHost)
}

function loadBoat() {
  const script = src => new Promise((resolve, reject) => {
    const element = document.createElement('script')
    element.src = src
    element.onload = resolve
    element.onerror = reject
    document.head.append(element)
  })
  script('vendor/mascot-states.js').then(() => script('vendor/mascot.js')).then(() => {
    boatHost = document.createElement('span')
    boatHost.className = 'boat'
    window.HelmMascot.mount(boatHost, { state: 'still', follow: false, blink: true })
    boatHost.style.width = ''
    placeBoat()
  }).catch(() => {})
}

function status(text, tone = '') {
  site.textContent = text
  site.dataset.tone = tone
}

function summary() {
  if (!context.access.ok) return context.access.reason
  if (!context.state) return `${context.access.host} · reload the page to use focus tools`
  const { hidden, cleaned } = context.state
  return `${context.access.host} · ${hidden} hidden · ${cleaned} auto-cleaned`
}

async function run(item) {
  if (running || !context) return
  if (item.disabled) {
    status(item.disabled, 'note')
    return
  }
  running = true
  document.body.dataset.busy = 'true'
  try {
    // Called synchronously: some actions need the gesture (sidePanel.open).
    const result = await item.run(context)
    if (result?.keepOpen) {
      status(result.message || summary())
      running = false
      delete document.body.dataset.busy
      return
    }
    window.close()
  } catch (error) {
    status(error.message, 'error')
    running = false
    delete document.body.dataset.busy
  }
}

async function pageState(tab) {
  const ask = () => chrome.tabs.sendMessage(tab.id, { type: 'state' }, { frameId: 0 })
  try {
    return (await ask())?.state ?? null
  } catch {
    // Tabs opened before Helm Core loaded have no content script yet.
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [0] }, files: CONTENT_SCRIPTS })
      return (await ask())?.state ?? null
    } catch {
      return null
    }
  }
}

input.addEventListener('input', () => {
  selected = 0
  if (context) render()
})
input.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown' || (event.key === 'n' && event.ctrlKey)) {
    event.preventDefault()
    select(selected + 1)
  } else if (event.key === 'ArrowUp' || (event.key === 'p' && event.ctrlKey)) {
    event.preventDefault()
    select(selected - 1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (shown[selected]) run(shown[selected])
  } else if (event.key === 'Escape') {
    event.preventDefault()
    window.close()
  }
})

async function start() {
  input.focus()
  $('search-icon').innerHTML = icon('search', 17)
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const access = siteAccess(tab?.url)
  const [state, open, stored] = await Promise.all([
    access.ok ? pageState(tab) : null,
    chrome.tabs.query({}),
    chrome.storage.local.get('agent:always')
  ])
  // Most recently used first; the tab you're on is not a place to switch to.
  tabs = open.filter(item => item.id !== tab?.id)
    .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))
    .map(tabItem)
  context = {
    tab,
    access,
    state,
    approvals: stored['agent:always']?.length || 0,
    async page(type) {
      const response = await chrome.tabs.sendMessage(tab.id, { type }, { frameId: 0 })
      if (!response?.ok) throw new Error(response?.error || 'The page did not respond. Reload it and try again.')
      return response
    },
    worker: message => chrome.runtime.sendMessage(message)
  }
  actions = collectActions(context)
  render()
  status(summary())
  document.body.dataset.ready = 'true'
  setTimeout(loadBoat, 0)
}

start().catch(error => status(error.message, 'error'))
