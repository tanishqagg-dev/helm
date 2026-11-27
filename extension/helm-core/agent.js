// The agent panel's link to Hitch, run by the service worker. The worker owns
// the native port, so a task keeps going while the panel is hidden (Cmd+J) and
// shows up again when it reopens. Panels connect with
// chrome.runtime.connect({ name: 'agent' }) and receive { type: 'state', state }
// after every change. The wire protocol is in README.md ("Agent protocol").
//
// Passwords never pass through here. A permission request names a site and a
// username; the reply carries only the decision. Unknown fields from Hitch are
// dropped, so nothing else from a request reaches the panel or storage.
import { openHitchSession } from './hitch.js'
import { hostOf } from './site.js'

export const PROTOCOL = 1
const HELLO_TIMEOUT = 5000
const DECISIONS = new Set(['allow_once', 'always', 'deny'])
const STEP_STATUS = new Set(['run', 'wait', 'done', 'error'])
const RUNNING = new Set(['thinking', 'working', 'waiting'])
export const ALWAYS_KEY = 'agent:always'

const panels = new Map() // port -> { windowId, visible }
let hitch = null
let helloTimer = 0
const state = { hitch: 'idle', error: null, agent: null, task: null }

const text = (value, max) => typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, max) : ''
const running = () => !!state.task && RUNNING.has(state.task.phase)

function publish() {
  for (const port of panels.keys()) {
    try { port.postMessage({ type: 'state', state }) } catch {}
  }
}

// Sites the user answered "Always" for, as "origin username" pairs.
async function always() {
  const { [ALWAYS_KEY]: list } = await chrome.storage.local.get(ALWAYS_KEY)
  return Array.isArray(list) ? list : []
}

function cleanOrigin(value) {
  try {
    const url = new URL(value)
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null
    return url.origin
  } catch {
    return null
  }
}

function connect() {
  if (hitch) return
  state.hitch = 'checking'
  state.error = null
  publish()
  hitch = openHitchSession({ onMessage: fromHitch, onClose: closed })
  hitch.post({ type: 'hello', protocol: PROTOCOL, client: 'helm-core', version: chrome.runtime.getManifest().version })
  clearTimeout(helloTimer)
  helloTimer = setTimeout(() => {
    if (state.hitch !== 'checking') return
    hitch?.close()
    state.hitch = 'error'
    state.error = "Hitch didn't answer"
    publish()
  }, HELLO_TIMEOUT)
}

function closed(error) {
  hitch = null
  clearTimeout(helloTimer)
  if (!error) {
    if (state.hitch !== 'error') state.hitch = 'idle'
  } else if (error.code === 'missing') {
    state.hitch = 'missing'
  } else if (error.code === 'forbidden') {
    state.hitch = 'forbidden'
  } else {
    state.hitch = 'error'
    state.error = 'Hitch closed the connection'
  }
  if (running()) {
    const task = state.task
    task.phase = 'failed'
    task.status = 'Hitch disconnected'
    task.permission = null
    task.endedAt = Date.now()
    for (const step of task.steps) if (step.status === 'run' || step.status === 'wait') step.status = 'error'
  }
  publish()
}

function answer(id, decision, permission = state.task?.permission) {
  const task = state.task
  if (!task || !permission || permission.id !== id || !DECISIONS.has(decision)) return
  hitch?.post({ type: 'permission_answer', id, task: task.id, decision })
  if (task.permission?.id === id) task.permission = null
  task.lastDecision = decision
  if (decision === 'always') {
    always().then(list => {
      const entry = `${permission.origin} ${permission.username}`
      if (!list.includes(entry)) chrome.storage.local.set({ [ALWAYS_KEY]: [...list, entry].slice(-50) })
    })
  }
  if (RUNNING.has(task.phase)) {
    task.phase = decision === 'deny' ? 'thinking' : 'working'
    task.status = decision === 'deny' ? 'You said no' : `Working in ${hostOf(permission.origin)}`
  }
}

async function permission(message, task) {
  const id = text(message.id, 64)
  const origin = cleanOrigin(message.origin)
  const username = text(message.username, 200)
  if (!id) return
  if (message.kind !== 'password' || !origin) {
    // Only saved-password requests exist today. Anything else is refused.
    hitch?.post({ type: 'permission_answer', id, task: task.id, decision: 'deny' })
    return
  }
  const request = { id, kind: 'password', origin, username }
  if ((await always()).includes(`${origin} ${username}`)) {
    answer(id, 'always', request)
    task.remembered = hostOf(origin)
    return
  }
  task.permission = request
  task.phase = 'waiting'
  task.status = 'Waiting for your OK'
}

async function fromHitch(message) {
  if (!message || typeof message !== 'object') return
  const task = state.task
  const ours = task && message.task === task.id
  switch (message.type) {
    case 'hello':
      clearTimeout(helloTimer)
      state.hitch = 'ready'
      state.error = null
      state.agent = { name: text(message.agent, 60) || 'Your agent', model: text(message.model, 40) }
      break
    case 'status':
      if (!ours || !RUNNING.has(task.phase) || task.permission) return
      if (message.phase === 'thinking' || message.phase === 'working') task.phase = message.phase
      if (message.text) task.status = text(message.text, 140)
      break
    case 'step': {
      if (!ours || !STEP_STATUS.has(message.status)) return
      const id = text(message.id, 64)
      if (!id) return
      let step = task.steps.find(item => item.id === id)
      if (!step) {
        if (task.steps.length >= 200) return
        step = { id }
        task.steps.push(step)
      }
      step.status = message.status
      if (typeof message.text === 'string') step.text = text(message.text, 300)
      if (typeof message.detail === 'string') step.detail = text(message.detail, 200)
      break
    }
    case 'permission':
      if (!ours || !RUNNING.has(task.phase)) return
      await permission(message, task)
      break
    case 'done':
      if (!ours) return
      task.phase = message.ok === true ? 'done' : task.lastDecision === 'deny' ? 'denied' : 'failed'
      task.summary = text(message.summary, 1000) || null
      task.endedAt = Date.now()
      task.permission = null
      task.status = message.ok === true
        ? `Done in ${Math.max(1, Math.round((task.endedAt - task.startedAt) / 1000))} s`
        : text(message.error, 140) || (task.phase === 'denied' ? 'Stopped' : 'Claude stopped')
      break
    case 'error':
      state.error = text(message.message, 300) || 'Hitch reported an error'
      if (running()) {
        task.phase = 'failed'
        task.status = state.error
        task.permission = null
        task.endedAt = Date.now()
      }
      break
    default:
      return
  }
  publish()
}

function start(message, windowId) {
  if (state.hitch !== 'ready' || running()) return
  const prompt = text(message.prompt, 4000).trim()
  if (!prompt) return
  const tab = message.tab && typeof message.tab === 'object' ? message.tab : {}
  const url = /^https?:/i.test(tab.url || '') ? text(tab.url, 2048) : ''
  const task = {
    id: crypto.randomUUID(),
    prompt,
    tab: { id: Number.isInteger(tab.id) ? tab.id : null, url, title: text(tab.title, 300) },
    windowId,
    phase: 'thinking',
    status: url ? `Working in ${hostOf(url)}` : 'Thinking',
    steps: [],
    permission: null,
    summary: null,
    lastDecision: null,
    startedAt: Date.now(),
    endedAt: null
  }
  state.task = task
  hitch?.post({ type: 'task', id: task.id, prompt, tab: task.tab })
}

function stop() {
  const task = state.task
  if (!running()) return
  if (task.permission) answer(task.permission.id, 'deny')
  hitch?.post({ type: 'stop', task: task.id })
  task.phase = 'stopped'
  task.status = 'Stopped by you'
  task.endedAt = Date.now()
  task.permission = null
}

// A closed side panel can stay loaded but hidden, so track visibility, not ports.
export function panelOpenIn(windowId) {
  return [...panels.values()].some(panel => panel.windowId === windowId && panel.visible)
}

export function attachPanel(port) {
  panels.set(port, { windowId: null, visible: true })
  port.onMessage.addListener(message => {
    if (!message || typeof message !== 'object') return
    switch (message.type) {
      case 'hello':
        panels.set(port, { windowId: Number.isInteger(message.windowId) ? message.windowId : null, visible: message.visible !== false })
        connect()
        break
      case 'visible':
        panels.get(port).visible = message.visible === true
        return
      case 'probe':
        if (state.hitch !== 'ready') {
          hitch?.close()
          connect()
        }
        break
      case 'task':
        start(message, panels.get(port).windowId)
        break
      case 'answer':
        answer(text(message.id, 64), message.decision)
        break
      case 'stop':
        stop()
        break
      case 'clear':
        if (!running()) state.task = null
        break
      default:
        return
    }
    publish()
  })
  port.onDisconnect.addListener(() => {
    panels.delete(port)
    // Keep the connection while a task runs; otherwise let Hitch exit.
    if (!panels.size && !running()) hitch?.close()
  })
  port.postMessage({ type: 'state', state })
}

// For the test harness and debugging in the worker console.
globalThis.helmAgentState = () => structuredClone(state)
globalThis.helmPanels = () => [...panels.values()]
