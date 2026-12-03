// The new tab page's line to the browser. Helm serves this page itself
// (chrome://new-tab-page, HelmNewTabUI); everything the page needs from the
// browser goes through chrome.send to HelmNewTabHandler, and answers come back
// through the two functions WebUI calls on window.cr.

const pending = new Map()
const listeners = new Map()
let nextId = 0

globalThis.cr = Object.assign(globalThis.cr || {}, {
  webUIResponse(id, ok, value) {
    const entry = pending.get(id)
    if (!entry) return
    pending.delete(id)
    ok ? entry.resolve(value) : entry.reject(new Error(String(value)))
  },
  webUIListenerCallback(name, ...args) {
    for (const callback of listeners.get(name) || []) callback(...args)
  }
})

function call(message, ...args) {
  const id = `helm-${++nextId}`
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    chrome.send(message, [id, ...args])
  })
}

export function on(name, callback) {
  if (!listeners.has(name)) listeners.set(name, new Set())
  listeners.get(name).add(callback)
  // The handler only sends events once the page has asked for something.
  chrome.send('helmNtpListen', [name])
}

// Most visited sites: [{ url, title }].
export const topSites = () => call('helmNtpTopSites')

// Helm's search engine: { name, keyword, hasSuggest, prepopulateId }.
export const engine = () => call('helmNtpEngine')
// What the user typed on setup's Cast off before this page took over.
export const typedAhead = () => call('helmNtpTypedAhead')

// Return in the search box. The browser reads the text the way the address
// bar does (Helium's bangs first, then AutocompleteClassifier): an address,
// a chrome:// page, file://, localhost:3000, an IP address, or a search. It
// answers { ok: true, kind: 'url' | 'search' } and opens it in this tab, or
// { ok: false, error: 'no-engine' | 'nothing' | 'script' } and opens nothing.
export const go = text => call('helmNtpGo', String(text))
// The same reading without opening anything, for the first suggestion row:
// { kind, url, engine } or { error }.
export const classify = text => call('helmNtpClassify', String(text))
// Always a search, even for words that look like an address: a bang, the
// site search whose keyword is `keyword` ("yt cats"), else Helm's engine.
// Answers like go().
export const search = (text, keyword) => call('helmNtpSearch', String(text), keyword ? String(keyword) : '')

// A site's icon as the browser has it: the one an open tab of that site shows
// (the sidebar's), else the favicon cache. A data: URL, or null.
export const siteIcon = (pageUrl, size = 48) => call('helmNtpFavicon', String(pageUrl), size)

// The profile's site searches: [{ keyword, name, url }].
export const aliases = () => call('helmNtpAliases')

// The engine's suggestions for `text`, fetched by the browser without cookies:
// { words: [...], titles: [...], types: [...] } or null.
export const suggest = text => call('helmNtpSuggest', String(text))

// Helm prefs the page may read and write (see kHelmNtpPrefs in the handler).
export const getPrefs = names => call('helmNtpGetPrefs', names)
export const setPref = (name, value) => call('helmNtpSetPref', name, value)

// Shortcuts from a bookmarks folder: every folder ([{ id, title, depth }]),
// and one folder's sites in its order ({ id, title, sites: [{ url, title }] });
// no id means Favourites (or Favorites) if there's one, else the bookmarks
// bar. "bookmarks-changed" fires on edits.
export const bookmarkFolders = () => call('helmNtpBookmarkFolders')
export const folderSites = id => call('helmNtpFolderSites', String(id || ''))

// History, newest first; with text, the pages matching it: [{ url, title, time }].
export const history = (text = '', max = 20) => call('helmNtpHistory', String(text), max)

// Opens a URL (including chrome:// pages) in a new foreground tab.
export const openTab = url => chrome.send('helmNtpOpenTab', [String(url)])

// Open tabs in this profile ({ id, url, title }), and switching to one.
export const openTabs = () => call('helmNtpOpenTabs')
export const switchTab = id => chrome.send('helmNtpSwitchTab', [Number(id)])

// Recently closed tabs and windows ({ id, url, title, tabs }), and restoring.
export const closed = () => call('helmNtpClosed')
export const restore = id => chrome.send('helmNtpRestore', [Number(id)])

// Unread reading list items ({ url, title }).
export const readingList = () => call('helmNtpReadingList')

// Favicons come from the browser's own favicon service. With `empty`, a site
// it has no icon for fails to load instead of drawing the grey globe, so the
// page can show the site's initial.
export const favicon = (pageUrl, size = 32, empty = false) =>
  `chrome://favicon2/?size=${size}&scaleFactor=${Math.max(1, Math.ceil(devicePixelRatio || 1))}x` +
  `&pageUrl=${encodeURIComponent(pageUrl)}&allowGoogleServerFallback=0${empty ? '&forceEmptyDefaultFavicon=1' : ''}`

// Settings storage: this page's own localStorage (chrome://new-tab-page is a
// per-profile origin), with the shape the extension's storage had, so the rest of
// the page didn't need to change. Other open new tabs hear about changes
// through the `storage` event.
const PREFIX = 'helm.store.'
export const storage = {
  async get(key) {
    const keys = Array.isArray(key) ? key : [key]
    const out = {}
    for (const k of keys) {
      const raw = localStorage.getItem(PREFIX + k)
      if (raw !== null) {
        try { out[k] = JSON.parse(raw) } catch {}
      }
    }
    return out
  },
  async set(items) {
    for (const [k, v] of Object.entries(items)) localStorage.setItem(PREFIX + k, JSON.stringify(v))
    for (const callback of storageListeners) {
      callback(Object.fromEntries(Object.entries(items).map(([k, v]) => [k, { newValue: v }])))
    }
  },
  onChanged: {
    addListener(callback) { storageListeners.add(callback) }
  }
}
const storageListeners = new Set()
addEventListener('storage', event => {
  if (!event.key?.startsWith(PREFIX)) return
  const k = event.key.slice(PREFIX.length)
  let value
  try { value = event.newValue === null ? undefined : JSON.parse(event.newValue) } catch { return }
  for (const callback of storageListeners) callback({ [k]: { newValue: value } })
})

// The raw bridge, for other Helm pages (the command bar).
export { call }
