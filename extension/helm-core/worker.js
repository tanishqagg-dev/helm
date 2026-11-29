// Helm Core service worker. The command bar (popup.html) asks for screenshots
// here because only the worker can use chrome.debugger and chrome.downloads.
// It also holds the agent panel's Hitch session (agent.js) and the Cmd+J command.
import { attachPanel, panelOpenIn } from './agent.js'
import { capturePage } from './capture.js'
import { describeHitchError, HITCH_MAX_BYTES, HitchError, sendToHitch } from './hitch.js'
import { siteAccess } from './site.js'

const CHUNK_BYTES = 4 * 1024 * 1024
let busy = false
let creating = null

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return
  creating ??= chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['BLOBS'],
    justification: 'Stitch screenshot tiles into one PNG and hold it for saving and copying.'
  }).finally(() => { creating = null })
  await creating
}

async function offscreen(message) {
  const response = await chrome.runtime.sendMessage({ ...message, target: 'offscreen' })
  if (!response?.ok) throw new Error(response?.error || 'The screenshot compositor is unavailable.')
  return response.value
}

function fileName(host) {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return `${host.replace(/[^a-z0-9.-]+/gi, '-')}-${date}-${time}.png`
}

// Resolves true when the file is on disk, false if it failed, null if still going.
function downloaded(id) {
  return new Promise(resolve => {
    const done = value => {
      chrome.downloads.onChanged.removeListener(changed)
      clearTimeout(timer)
      resolve(value)
    }
    const changed = delta => {
      if (delta.id !== id) return
      if (delta.state?.current === 'complete') done(true)
      if (delta.state?.current === 'interrupted') done(false)
    }
    const timer = setTimeout(() => done(null), 8000)
    chrome.downloads.onChanged.addListener(changed)
    chrome.downloads.search({ id }).then(([item]) => {
      if (item?.state === 'complete') done(true)
      if (item?.state === 'interrupted') done(false)
    })
  })
}

async function stitch(id, { width, height, bands }) {
  if (bands.length === 1 && bands[0].tiles.length === 1) {
    return offscreen({ type: 'single', id, data: bands[0].tiles[0].data })
  }
  await offscreen({ type: 'begin', width, height })
  try {
    for (const band of bands) await offscreen({ type: 'band', rows: band.rows, tiles: band.tiles })
    return await offscreen({ type: 'finish', id })
  } catch (error) {
    await offscreen({ type: 'abort' }).catch(() => {})
    throw error
  }
}

// The toast is a closed-shadow-root element injected into the page on demand.
async function openToast(tabId) {
  await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, files: ['toast.js'] })
  const port = chrome.tabs.connect(tabId, { name: 'helm-toast', frameId: 0 })
  let closed = false
  port.onDisconnect.addListener(() => { closed = true })
  const post = message => { if (!closed) port.postMessage(message) }
  const next = type => new Promise(resolve => {
    const listener = message => {
      if (message?.type !== type) return
      port.onMessage.removeListener(listener)
      resolve(message)
    }
    port.onMessage.addListener(listener)
    port.onDisconnect.addListener(() => resolve(null))
  })
  return { port, post, next, get closed() { return closed } }
}

// The page writes the clipboard: Chrome only lets a focused document do that,
// and the offscreen document never has focus. The worker does not wait for
// the copy; a large image can take macOS several seconds to take in.
async function sendImage(toast, id, size) {
  toast.post({ type: 'image-start', size })
  for (let start = 0; start < size && !toast.closed; start += CHUNK_BYTES) {
    toast.post({ type: 'image-chunk', data: await offscreen({ type: 'read', id, start, end: Math.min(size, start + CHUNK_BYTES) }) })
  }
  toast.post({ type: 'image-end' })
}

function offerHitch(toast, tab, id, file) {
  toast.port.onMessage.addListener(async message => {
    if (message?.type !== 'send') return
    try {
      if (file.size * 4 / 3 > HITCH_MAX_BYTES) throw new HitchError('too-large', 'The PNG is over 64 MiB as base64.')
      const pngBase64 = await offscreen({ type: 'read', id, start: 0, end: file.size })
      await sendToHitch({
        type: 'screenshot', url: tab.url, title: tab.title, pngBase64, width: file.width, height: file.height
      })
      toast.post({ type: 'sent', ok: true, text: 'Sent to Hitch' })
    } catch (error) {
      toast.post({ type: 'sent', ok: false, text: describeHitchError(error) })
    }
  })
}

async function screenshot(tabId) {
  let toast = null
  try {
    const tab = await chrome.tabs.get(tabId)
    const access = siteAccess(tab.url)
    if (!access.ok) throw new Error(access.reason)
    chrome.action?.setBadgeText({ text: '', tabId }).catch(() => {})
    toast = await openToast(tabId).catch(() => null)
    toast?.post({ type: 'status', text: 'Capturing page…' })
    const clock = performance.now()
    const timings = {}
    const lap = name => { timings[name] = Math.round(performance.now() - clock) }
    await ensureOffscreen()
    const shot = await capturePage(tabId)
    lap('captured')
    const id = crypto.randomUUID()
    const file = await stitch(id, shot)
    lap('stitched')
    const downloadId = await chrome.downloads.download({
      url: file.url, filename: fileName(access.host), conflictAction: 'uniquify', saveAs: false
    })
    const saving = downloaded(downloadId)
    // Read by the test harness; handy when a capture feels slow.
    const report = globalThis.helmLastCapture = {
      timings, width: file.width, height: file.height, bytes: file.size, bands: shot.bands.length, copied: null, saved: null
    }
    if (toast) {
      offerHitch(toast, tab, id, file)
      toast.next('copied').then(message => {
        report.copied = message?.ok ?? false
        lap('copied')
      })
      await sendImage(toast, id, file.size)
    }
    report.saved = await saving
    lap('saved')
    toast?.post({ type: 'saved', saved: report.saved })
  } catch (error) {
    if (toast) toast.post({ type: 'error', text: `Screenshot failed. ${error.message}` })
    else {
      chrome.action?.setBadgeBackgroundColor({ color: '#FF2D3A', tabId }).catch(() => {})
      chrome.action?.setBadgeText({ text: '!', tabId }).catch(() => {})
      chrome.action?.setTitle({ title: `Screenshot failed. ${error.message}`, tabId }).catch(() => {})
    }
  }
}

// Helm Core puts nothing into pages by default: cookie banners and nags are
// uBlock's annoyance lists, and the command bar injects its scripts on demand.
// Only sites with hidden-item rules get scripts on every visit: prehide.css at
// document_start keeps the page invisible until hide.js has read its rules (an
// async storage read that otherwise loses the race with first paint). Kept in
// sync with storage.
const PREHIDE_ID = 'helm-prehide'
async function syncPrehide() {
  const stored = await chrome.storage.local.get(null)
  const matches = Object.entries(stored)
    .filter(([key, rules]) => key.startsWith('hide:') && Array.isArray(rules) && rules.length)
    .map(([key]) => `${key.slice(5)}/*`)
  const [existing] = await chrome.scripting.getRegisteredContentScripts({ ids: [PREHIDE_ID] })
  if (!matches.length) {
    if (existing) await chrome.scripting.unregisterContentScripts({ ids: [PREHIDE_ID] })
    return
  }
  const script = { id: PREHIDE_ID, matches, css: ['prehide.css'], js: ['hide-rules.js', 'hide.js', 'content.js'], runAt: 'document_start', allFrames: false, persistAcrossSessions: true }
  if (existing) await chrome.scripting.updateContentScripts([script])
  else await chrome.scripting.registerContentScripts([script])
}
let prehideQueue = Promise.resolve()
const queuePrehide = () => {
  prehideQueue = prehideQueue.then(syncPrehide).catch(error => console.warn('Helm Core prehide:', error.message))
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && Object.keys(changes).some(key => key.startsWith('hide:'))) queuePrehide()
})
// No onStartup or onInstalled listener: either one starts this worker (and an
// extension process) at launch. The registration persists across sessions
// and updates, and storage.onChanged above keeps it in step with the rules.

// The agent panel (panel.html) keeps a port open to the worker.
chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'agent' || port.sender?.id !== chrome.runtime.id) return
  let page = ''
  try { page = new URL(port.sender.url).pathname } catch {}
  if (page !== '/panel.html') return port.disconnect()
  attachPanel(port)
})

// Cmd+J (Ctrl+J elsewhere) shows or hides the agent panel in this window.
// sidePanel.open() needs the shortcut's user gesture, so it runs synchronously.
chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== 'toggle-agent' || !tab) return
  const windowId = tab.windowId
  globalThis.helmLastToggle = { at: Date.now(), windowId, wasOpen: panelOpenIn(windowId) }
  if (panelOpenIn(windowId) && chrome.sidePanel.close) {
    chrome.sidePanel.close({ windowId }).catch(error => console.warn('Helm Core panel:', error.message))
  } else {
    chrome.sidePanel.open({ windowId }).catch(error => {
      globalThis.helmLastToggle.error = error.message
      console.warn('Helm Core panel:', error.message)
    })
  }
})

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.target === 'offscreen') return
  // Only extension pages (the command bar) may start a capture.
  if (message?.type !== 'screenshot' || sender.tab || !Number.isInteger(message.tabId)) return
  if (busy) {
    reply({ ok: false, error: 'A screenshot is already running.' })
    return
  }
  busy = true
  reply({ ok: true })
  screenshot(message.tabId).finally(() => { busy = false })
})
