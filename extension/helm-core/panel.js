// The agent side panel. It draws whatever state it is given: the worker's
// Hitch session (agent.js) or, in demo mode, the scripted replay (demo.js).
import { ASK_KEY } from './ask.js'
import { createDemo } from './demo.js'
import { icon } from './icons.js'
import { animate, hoverPill, installSprings, ring, stagger } from './motion.js'
import { faviconFor, hostOf } from './site.js'

const $ = id => document.getElementById(id)
const body = $('body')
const prompt = $('prompt')
const params = new URLSearchParams(location.search)
const RUNNING = new Set(['thinking', 'working', 'waiting'])
const BOAT_FOR = { thinking: 'thinking', working: 'working', waiting: 'permission', done: 'done', denied: 'shy', stopped: 'still', failed: 'still' }
const MARK = { run: 'circle-dashed', wait: 'hand', done: 'check', error: 'x' }

let windowId = null
let activeTab = null
let port = null
let live = null
let demo = null
let current = null
let view = null
let shown = {}
let autoSend = false
let celebrate = 0
let boatState = null

// Helm's motion: springs, a quiet fluid ring round the composer, and the shared
// highlight pill gliding between the header's buttons and the idle ideas.
installSprings()
const composerRing = ring($('composer'), { intensity: 0.55 })
prompt.addEventListener('focus', () => composerRing.focus(true))
prompt.addEventListener('blur', () => composerRing.focus(false))
prompt.addEventListener('input', () => composerRing.type())
const head = document.querySelector('.ag-head')
hoverPill(head, { items: () => [...head.querySelectorAll('button:not([hidden])')] })
const pillFor = container => {
  const pill = hoverPill(container, { items: () => [...container.querySelectorAll('button')] })
  container.addEventListener('focusin', event => pill.to(event.target.closest('button'), 'keep-pointer'))
  container.addEventListener('focusout', () => pill.to(null, 'keep-pointer'))
  return pill
}

const boatHost = $('boat')
const boat = window.HelmMascot ? HelmMascot.mount(boatHost, { state: 'listening', follow: true, blink: true }) : null
boatHost.style.width = ''

function setBoat(name) {
  if (name === boatState) return
  boatState = name
  clearTimeout(celebrate)
  if (!boat) return
  boat.follow = name === 'listening'
  boat.set(name).catch(() => {})
  // As in the prototype, the boat celebrates a moment after it lands "done".
  if (name === 'done') celebrate = setTimeout(() => { if (boatState === 'done') { boatState = 'celebrate'; boat.set('celebrate').catch(() => {}) } }, 1400)
  document.body.dataset.boat = name
}

const running = state => !!state?.task && RUNNING.has(state.task.phase)
const agentName = state => (state?.agent?.name || 'Claude').replace(/^Claude Code$/, 'Claude')
const canSend = (state = current) => state?.hitch === 'ready' && !running(state)
const announce = text => { $('announce').textContent = text }
const source = () => demo || { send: message => port?.postMessage(message) }
let said = ''
const announceOnce = text => { if (text !== said) announce(said = text) }
const pendingSince = Date.now()

function header(state) {
  const who = $('who')
  if (state.demo) who.textContent = 'Demo · replays the design, touches no pages'
  else if (state.hitch === 'ready') who.textContent = `${state.agent?.name || 'Your agent'} via Hitch · your subscription`
  else if (state.hitch === 'checking' || state.hitch === 'idle') who.textContent = 'Connecting to Hitch'
  else who.textContent = 'Hitch is not connected'
  $('model').textContent = state.hitch === 'ready' ? state.agent?.model || '' : ''
  $('stop').hidden = !running(state)
  prompt.placeholder = `Tell ${agentName(state)} what to do in this tab…`
}

// ------------------------------------------------------------ no Hitch
const EMPTY = {
  missing: ['Connect Claude Code, Codex or T3 Code with Hitch',
    'Hitch is a small app on this Mac. It lets the agent you already pay for work in your tabs, and Helm asks you before anything sensitive.',
    'Native host company.overboard.hitch is not installed'],
  forbidden: ["Hitch doesn't allow Helm yet",
    'Hitch is installed, but its native host manifest does not list Helm Core. Reinstalling Hitch fixes it.',
    `chrome-extension://${chrome.runtime.id}/ is not in allowed_origins`],
  error: ["Hitch didn't answer", 'Make sure Hitch is running, then check again.', '']
}

function renderEmpty(state) {
  if (view !== 'empty') {
    view = 'empty'
    body.innerHTML = `<div class="ag-empty"><span class="boat-slot"></span><h2></h2><p></p>
      <button class="btn" type="button" id="retry">Check again</button><small class="mono"></small></div>`
    body.querySelector('.boat-slot').replaceWith(boatHost)
    $('retry').addEventListener('click', () => port?.postMessage({ type: 'probe' }))
  }
  // While a re-check runs, keep the last answer on screen.
  if (state.hitch === 'checking' || state.hitch === 'idle') {
    $('retry').textContent = 'Checking…'
    return
  }
  const [title, text, note] = EMPTY[state.hitch] || EMPTY.error
  body.querySelector('h2').textContent = title
  body.querySelector('p').textContent = text
  body.querySelector('small').textContent = state.hitch === 'error' ? state.error || note : note
  $('retry').textContent = 'Check again'
  setBoat('sleeping')
  announceOnce(title)
}

// ------------------------------------------------------------ ready, no task
function renderIdle(state) {
  if (view !== `idle${state.demo ? '-demo' : ''}`) {
    view = `idle${state.demo ? '-demo' : ''}`
    const ideas = state.demo
      ? [['sparkles', 'Star the helm repo on GitHub']]
      : [['sparkles', 'Summarize this page'], ['columns-2', 'Compare my open tabs']]
    body.innerHTML = `<div class="ag-hero"><span class="boat-slot"></span><div><div class="task"></div><div class="status"></div></div></div>
      <div class="chips">${ideas.map(([name, text]) => `<button class="chip" type="button" data-ask="${text}">${icon(name, 14)}<span>${text}</span></button>`).join('')}</div>`
    body.querySelector('.boat-slot').replaceWith(boatHost)
    pillFor(body.querySelector('.chips'))
    stagger(body.querySelectorAll('.ag-hero, .chips > *'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { spring: 'snappy', each: 30, fill: 'backwards' })
    body.querySelectorAll('[data-ask]').forEach(chip => chip.addEventListener('click', () => {
      prompt.value = chip.dataset.ask
      submit()
    }))
  }
  body.querySelector('.task').textContent = `What should ${agentName(state)} do?`
  body.querySelector('.status').textContent = state.hitch === 'ready'
    ? 'It works in your tabs while you keep browsing. You approve anything sensitive.'
    : 'Connecting to Hitch…'
  setBoat('listening')
}

// ------------------------------------------------------------ a task
function stepItem() {
  const item = document.createElement('li')
  item.className = 'step'
  item.innerHTML = '<span class="mark"></span><span class="what"><span class="text"></span><small></small></span>'
  return item
}

function updateStep(item, step) {
  const mark = step.status === 'done' && step.mark === 'key' ? 'key-round' : MARK[step.status]
  if (item.dataset.s !== step.status || item.dataset.mark !== mark) {
    item.dataset.s = step.status
    item.dataset.mark = mark
    item.querySelector('.mark').innerHTML = icon(mark, 13)
  }
  item.querySelector('.text').textContent = step.text || ''
  const detail = item.querySelector('small')
  detail.textContent = step.detail || ''
  detail.hidden = !step.detail
}

function permissionCard(permission, state) {
  const host = hostOf(permission.origin)
  const who = agentName(state)
  const card = document.createElement('div')
  card.className = 'ask'
  card.dataset.id = permission.id
  card.setAttribute('role', 'group')
  card.setAttribute('aria-label', 'Needs you')
  card.innerHTML = `<span class="need">${icon('key-round', 13)}Needs you</span><p><b></b> <span></span></p>
    <div class="fine">${icon('lock', 13)}<span></span></div>
    <div class="acts"><button class="btn primary" type="button" data-a="allow_once">Allow once</button>
    <button class="btn" type="button" data-a="always"></button><button class="btn ghost-b" type="button" data-a="deny">Deny</button></div>`
  card.querySelector('b').textContent = `${who} wants to sign in to ${host}`
  card.querySelector('p span').textContent = permission.username ? `as ${permission.username} with your saved password.` : 'with your saved password.'
  card.querySelector('.fine span').textContent = `Helm types the password into the page. ${who} only sees dots, and the password never leaves this Mac.`
  card.querySelector('[data-a=always]').textContent = `Always for ${host}`
  pillFor(card.querySelector('.acts'))
  animate(card, [{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { spring: 'pop', fill: 'backwards' })
  card.addEventListener('click', event => {
    const button = event.target.closest('[data-a]')
    if (!button) return
    card.querySelectorAll('button').forEach(item => { item.disabled = true })
    // The answer is only the decision. The password stays with Helm.
    source().send({ type: 'answer', id: permission.id, decision: button.dataset.a })
    prompt.focus()
  })
  announceOnce(`${who} needs your OK to sign in to ${host} with your saved password.`)
  return card
}

function reveal(element) {
  element.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function renderTask(state) {
  const task = state.task
  if (view !== 'task' || shown.task !== task.id) {
    view = 'task'
    shown = { task: task.id, steps: new Map(), card: null, summary: null }
    body.innerHTML = `<div class="ag-hero"><span class="boat-slot"></span><div><div class="task"></div><div class="status"></div></div></div>
      <ul class="steps" aria-label="Steps"></ul>`
    body.querySelector('.boat-slot').replaceWith(boatHost)
    body.querySelector('.task').textContent = task.prompt
  }
  body.querySelector('.status').textContent = task.status || ''
  const list = body.querySelector('.steps')
  for (const step of task.steps) {
    let item = shown.steps.get(step.id)
    if (!item) {
      item = stepItem()
      list.append(item)
      shown.steps.set(step.id, item)
      updateStep(item, step)
      reveal(item)
    } else {
      updateStep(item, step)
    }
  }
  if (task.permission && shown.card?.dataset.id !== task.permission.id) {
    shown.card?.remove()
    shown.card = permissionCard(task.permission, state)
    body.append(shown.card)
    reveal(shown.card)
  } else if (!task.permission && shown.card) {
    shown.card.remove()
    shown.card = null
  }
  if (task.summary && !shown.summary) {
    const [lead, ...rest] = task.summary.split(/(?<=[.!?])\s+/)
    shown.summary = document.createElement('div')
    shown.summary.className = 'summary'
    const bold = document.createElement('b')
    bold.textContent = lead
    shown.summary.append(bold, rest.length ? ` ${rest.join(' ')}` : '')
    body.append(shown.summary)
    reveal(shown.summary)
  }
  if (task.phase === 'done') announceOnce(`Done. ${task.summary || ''}`)
  else if (task.phase === 'failed' || task.phase === 'stopped' || task.phase === 'denied') announceOnce(task.status || 'Stopped')
  setBoat(BOAT_FOR[task.phase] || 'still')
}

// ------------------------------------------------------------ render
function render(state) {
  current = state
  document.body.dataset.hitch = state.hitch
  document.body.dataset.phase = state.task?.phase || 'none'
  document.body.dataset.mode = state.demo ? 'demo' : 'live'
  header(state)
  const waiting = state.hitch === 'checking' || state.hitch === 'idle'
  if ((['missing', 'forbidden', 'error'].includes(state.hitch) || (waiting && view === 'empty')) && !running(state)) {
    if (!waiting) autoSend = false
    renderEmpty(state)
  } else if (waiting && !view && !state.task && Date.now() - pendingSince < 600) {
    // Hitch usually answers within a few ms; don't flash the ready view first.
    setTimeout(() => current === state && render(state), 600)
  } else if (!state.task) renderIdle(state)
  else renderTask(state)
  renderTabref()
  updateSend()
  if (autoSend && canSend()) submit()
}

function renderTabref() {
  const tab = current?.demo ? current.task?.tab || { url: 'https://github.com/tanishqagg-dev/helm' } : activeTab
  const chip = $('tabref')
  if (!tab) return chip.replaceChildren()
  const web = /^https?:/i.test(tab.url || '')
  const image = document.createElement('img')
  image.alt = ''
  image.src = web ? faviconFor(tab.url, 16) : 'icons/helm-16.png'
  const label = document.createElement('span')
  label.textContent = web ? hostOf(tab.url) : tab.title || 'This tab'
  chip.replaceChildren(image, label)
}

function updateSend() {
  const text = prompt.value.trim()
  $('send').disabled = !(text.startsWith('/') || (text && canSend()))
}

// ------------------------------------------------------------ actions
function submit() {
  const text = prompt.value.trim()
  if (text) composerRing.flash()
  if (/^\/demo(\s+on)?$/i.test(text)) {
    prompt.value = ''
    return enterDemo({ autoplay: true })
  }
  if (/^\/(demo\s+off|live)$/i.test(text)) {
    prompt.value = ''
    return leaveDemo()
  }
  autoSend = false
  if (!text || !canSend()) return updateSend()
  prompt.value = ''
  updateSend()
  const tab = current?.demo ? null : activeTab
  source().send({ type: 'task', prompt: text, tab: tab ? { id: tab.id, url: tab.url || '', title: tab.title || '' } : null })
}

function enterDemo({ autoplay, speed = Number(params.get('demo')) || 1 } = {}) {
  demo?.stop()
  view = null
  boatState = null
  demo = createDemo(render, { speed: Math.min(8, Math.max(0.25, speed)) })
  demo.send({ type: 'clear' })
  if (autoplay) setTimeout(() => demo?.send({ type: 'task' }), 1500 / speed)
}

function leaveDemo() {
  demo?.stop()
  demo = null
  view = null
  render(live || { hitch: 'checking', task: null })
}

$('composer').addEventListener('submit', event => {
  event.preventDefault()
  submit()
})
prompt.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    submit()
  }
})
prompt.addEventListener('input', updateSend)
$('stop').addEventListener('click', () => source().send({ type: 'stop' }))
$('close').addEventListener('click', () => (chrome.sidePanel.close ? chrome.sidePanel.close({ windowId }) : Promise.reject()).catch(() => window.close()))
$('stop').innerHTML = icon('circle-stop', 16)
$('close').innerHTML = icon('x', 16)
$('close').title = /Mac/.test(navigator.platform) ? 'Close (⌘J)' : 'Close (Ctrl+J)'
$('send').innerHTML = icon('send', 14)

// ------------------------------------------------------------ the browser
async function trackTab() {
  if (windowId === null) return
  ;[activeTab] = await chrome.tabs.query({ active: true, windowId })
  renderTabref()
}

// Text handed over from the command bar or the new tab page (ask.js).
async function takeAsk() {
  const { [ASK_KEY]: ask } = await chrome.storage.session.get(ASK_KEY)
  if (!ask || (ask.windowId != null && ask.windowId !== windowId)) return
  await chrome.storage.session.remove(ASK_KEY)
  if (Date.now() - ask.at > 60_000) return
  prompt.value = ask.text || ''
  prompt.focus()
  autoSend = !!ask.text && !demo
  updateSend()
  if (autoSend && canSend()) submit()
}

function connectWorker() {
  try {
    port = chrome.runtime.connect({ name: 'agent' })
  } catch {
    return
  }
  port.onMessage.addListener(message => {
    if (message?.type !== 'state') return
    live = message.state
    if (!demo) render(live)
  })
  // The worker can restart; the panel reconnects and gets a fresh snapshot.
  port.onDisconnect.addListener(() => {
    port = null
    setTimeout(connectWorker, 500)
  })
  port.postMessage({ type: 'hello', windowId, visible: !document.hidden })
}
// Closing the side panel can leave this page loaded but hidden; Cmd+J needs to know.
document.addEventListener('visibilitychange', () => {
  port?.postMessage({ type: 'visible', visible: !document.hidden })
  if (!document.hidden) prompt.focus()
})

async function start() {
  windowId = (await chrome.windows.getCurrent()).id
  chrome.tabs.onActivated.addListener(info => { if (info.windowId === windowId) trackTab() })
  chrome.tabs.onUpdated.addListener((id, change, tab) => {
    if (tab.active && tab.windowId === windowId && (change.url || change.title || change.status === 'complete')) trackTab()
  })
  chrome.storage.session.onChanged.addListener(changes => { if (changes[ASK_KEY]?.newValue) takeAsk() })
  await trackTab()
  if (params.has('demo')) enterDemo({ autoplay: !params.has('manual') })
  else render({ hitch: 'checking', task: null })
  connectWorker()
  await takeAsk()
  prompt.focus()
  document.body.dataset.ready = 'true'
}

start()
