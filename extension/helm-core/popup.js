// The command bar. Opened by the toolbar button or Cmd+E (_execute_action).
import { collectActions } from './actions.js'
import { siteAccess } from './site.js'

const CONTENT_SCRIPTS = ['hide-rules.js', 'hide.js', 'clean.js', 'content.js']
const $ = id => document.getElementById(id)
const input = $('query')
const list = $('list')
const site = $('site')
let context
let actions = []
let shown = []
let selected = 0
let running = false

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

function render() {
  const query = input.value
  shown = actions
    .map((action, order) => ({ action, order, points: score(query, action) }))
    .filter(item => item.points > 0)
    .sort((a, b) => b.points - a.points || a.order - b.order)
    .map(item => item.action)
  selected = Math.min(selected, Math.max(0, shown.length - 1))
  list.replaceChildren()
  let group = null
  shown.forEach((action, index) => {
    if (!query.trim() && action.group !== group) {
      group = action.group
      const label = document.createElement('li')
      label.className = 'group'
      label.setAttribute('role', 'presentation')
      label.textContent = group
      list.append(label)
    }
    const item = document.createElement('li')
    item.id = `action-${action.id}`
    item.setAttribute('role', 'option')
    item.setAttribute('aria-selected', String(index === selected))
    if (action.disabled) item.setAttribute('aria-disabled', 'true')
    const title = document.createElement('span')
    title.className = 'title'
    title.textContent = action.title
    const hint = document.createElement('span')
    hint.className = 'hint'
    hint.textContent = action.disabled ? 'Unavailable' : action.hint || ''
    item.append(title, hint)
    item.addEventListener('mousemove', () => select(index))
    item.addEventListener('click', () => run(action))
    list.append(item)
  })
  if (!shown.length) {
    const empty = document.createElement('li')
    empty.className = 'empty'
    empty.setAttribute('role', 'presentation')
    empty.textContent = 'No matching actions'
    list.append(empty)
  }
  input.setAttribute('aria-activedescendant', shown[selected] ? `action-${shown[selected].id}` : '')
}

function select(index) {
  if (index === selected || !shown.length) return
  selected = (index + shown.length) % shown.length
  for (const item of list.querySelectorAll('[role=option]')) {
    item.setAttribute('aria-selected', String(item.id === `action-${shown[selected].id}`))
  }
  input.setAttribute('aria-activedescendant', `action-${shown[selected].id}`)
  $(`action-${shown[selected].id}`)?.scrollIntoView({ block: 'nearest' })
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

async function run(action) {
  if (running) return
  if (action.disabled) {
    status(action.disabled, 'note')
    return
  }
  running = true
  document.body.dataset.busy = 'true'
  try {
    const result = await action.run(context)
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
  render()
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
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const access = siteAccess(tab?.url)
  const state = access.ok ? await pageState(tab) : null
  context = {
    tab,
    access,
    state,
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
}

start().catch(error => status(error.message, 'error'))
