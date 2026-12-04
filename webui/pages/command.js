// Helm's command bar (⌘E). One field over every source Vivaldi's Quick
// Commands searches: a calculator, Go (open what you typed, or search it),
// this window's tabs, other windows' tabs, actions (Helm's and Chromium's
// commands, presets and your command chains), bookmarks, history, recently
// closed tabs and Settings pages. Settings > Keyboard & commands turns each
// source on or off and orders them (helium.helm.commands.sources). Served
// natively at chrome://helm-command.top-chrome; HelmCommandHandler does the
// work, and nothing leaves the Mac.
import { call, favicon } from './host.js'
import { calculate } from './calc.js'

const $ = id => document.getElementById(id)
const input = $('q')
const list = $('list')
const status = $('status')
const send = (message, ...args) => chrome.send(message, args)

let state = { mode: 'command', tabs: [], engine: 'Google', vertical: false, compact: false, icon: 'glow', ublock: false, bound: {}, commands: [] }
// ⌘T and New Tab open this same page as the new tab card (mode "newtab"):
// going somewhere opens a new tab, and nothing typed opens a new tab page.
const card = () => state.mode === 'newtab'
let shown = []
let selected = 0
// Whether you've moved the highlight since you last typed. Until you do, a
// late answer (bookmarks, history) may take the default highlight.
let moved = false
let busy = false

const I = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const ICON = {
  search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  globe: I('<circle cx="12" cy="12" r="9"/><path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18M3 12h18"/>'),
  camera: I('<path d="M14 4a2 2 0 0 1 1.76 1.05l.49.9A2 2 0 0 0 18 7h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2a2 2 0 0 0 1.76-1.05l.49-.9A2 2 0 0 1 10 4z"/><circle cx="12" cy="13" r="3"/>'),
  hide: I('<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6"/>'),
  zap: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  agent: I('<path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M18.4 5.6l-2.1 2.1M21 12h-3"/><circle cx="12" cy="14" r="5"/>'),
  sidebar: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'),
  top: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  window: I('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18"/>'),
  incognito: I('<circle cx="7" cy="15" r="3"/><circle cx="17" cy="15" r="3"/><path d="M10 15h4M3 10h18M6 10l2-5h8l2 5"/>'),
  undo: I('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  copy: I('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  x: I('<path d="M17 7 7 17M7 7l10 10"/>'),
  star: I('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  find: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>'),
  print: I('<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>'),
  expand: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  zoomIn: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6M11 8v6"/>'),
  zoomOut: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>'),
  code: I('<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 4l-4 16"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  download: I('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>'),
  book: I('<path d="M6 3h12v18l-6-4-6 4z"/>'),
  puzzle: I('<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/>'),
  palette: I('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1.4 1.1-2.4 2.5-2.4H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="11" r="1"/>'),
  chart: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  calc: I('<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/>'),
  chain: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  moon: I('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  windows: I('<rect x="7" y="3" width="14" height="12" rx="2.5"/><path d="M17 15v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h2"/>')
}

// Helm's and Chromium's actions. `when` hides an action that doesn't apply.
const ACTIONS = [
  { id: 'screenshot', title: 'Screenshot full page', words: 'capture image save copy png', icon: 'camera', stay: true },
  // Apple's player: a WebKit window for video that needs FairPlay (Netflix opens there by itself).
  { id: 'player:webkit', title: "Open in Apple's player", words: 'netflix drm fairplay webkit safari video protected stream watch', icon: 'window', when: s => !!s.site },
  { id: 'hide', title: 'Hide an item on this page', words: 'block element remove clean distraction picker', icon: 'hide', when: s => s.ublock, sub: 'Stays hidden' },
  { id: 'zap', title: 'Remove an item until reload', words: 'zap element delete', icon: 'zap', when: s => s.ublock },
  // Gone while Settings > System > AI features is off.
  { id: 'agent', title: 'Agent panel', words: 'ai claude assistant side panel', icon: 'agent', keys: ['⌘', 'J'], when: s => s.ai !== false },
  // Settings' Toolbar in the sidebar switch. The layouts themselves are the
  // browser's commands (Tabs in the sidebar, Tabs on top, Compact tabs, Tabs
  // on top when needed), listed with the rest.
  { id: 'compact', title: s => s.compact ? 'Toolbar above the page' : 'Toolbar in the sidebar', words: 'layout compact toolbar address bar sidebar', icon: 'sidebar', when: s => s.vertical },
  { id: 'new-tab', title: 'New tab', words: 'open', icon: 'plus', keys: ['⌘', 'T'] },
  { id: 'new-window', title: 'New window', words: 'open', icon: 'window', keys: ['⌘', 'N'] },
  { id: 'incognito', title: 'New incognito window', words: 'private', icon: 'incognito', keys: ['⇧', '⌘', 'N'] },
  { id: 'reopen', title: 'Reopen closed tab', words: 'restore undo', icon: 'undo', keys: ['⇧', '⌘', 'T'] },
  { id: 'duplicate', title: 'Duplicate tab', words: 'copy clone', icon: 'copy' },
  { id: 'close-tab', title: 'Close tab', words: '', icon: 'x', keys: ['⌘', 'W'] },
  { id: 'bookmark', title: 'Bookmark this page', words: 'save star favourite', icon: 'star', keys: ['⌘', 'D'] },
  { id: 'find', title: 'Find on page', words: 'search text', icon: 'find', keys: ['⌘', 'F'] },
  { id: 'print', title: 'Print', words: 'pdf', icon: 'print', keys: ['⌘', 'P'] },
  { id: 'fullscreen', title: 'Full screen', words: 'present', icon: 'expand' },
  { id: 'zoom-in', title: 'Zoom in', words: 'bigger larger', icon: 'zoomIn', keys: ['⌘', '+'] },
  { id: 'zoom-out', title: 'Zoom out', words: 'smaller', icon: 'zoomOut', keys: ['⌘', '−'] },
  { id: 'zoom-reset', title: 'Actual size', words: 'zoom reset 100', icon: 'zoomIn', keys: ['⌘', '0'] },
  { id: 'devtools', title: 'Developer tools', words: 'inspect console devtools', icon: 'code', keys: ['⌥', '⌘', 'I'] },
  { id: 'source', title: 'View page source', words: 'html', icon: 'code' },
  { id: 'settings', title: 'Settings', words: 'preferences options', icon: 'gear', keys: ['⌘', ','] },
  { id: 'go:chrome://settings/appearance', title: 'Make Helm yours', words: 'customize theme accent colour color dark light mode corners appearance', icon: 'palette' },
  { id: 'history', title: 'History', words: 'visited', icon: 'clock', keys: ['⌘', 'Y'] },
  { id: 'downloads', title: 'Downloads', words: 'files', icon: 'download' },
  { id: 'bookmarks', title: 'Bookmarks', words: 'favourites', icon: 'book' },
  { id: 'extensions', title: 'Extensions', words: 'add-ons plugins', icon: 'puzzle' },
  { id: 'task-manager', title: 'Task manager', words: 'memory cpu processes', icon: 'chart' },
  // SO3: one folder per site for the loose tabs; the row previews them.
  { id: 'group:site', title: 'Group tabs by site', words: 'folders folder organise organize tidy sort sites',
    sub: s => (s.siteGroups || []).map(g => `${g.site} (${g.count})`).join(' · '), icon: 'sidebar',
    when: s => !s.spaces && (s.siteGroups || []).length > 0 },
  // Your own name for the tab, typed over its title in the sidebar.
  { id: 'rename', title: 'Rename this tab', words: 'name title label tab nickname', icon: 'sidebar', when: s => !!s.canRename },
  { id: 'rename:reset', title: 'Reset this tab\'s name', words: 'rename name title original page', icon: 'undo', when: s => !!s.named },
  // Unloads the tab now; it loads again when you go back to it.
  { id: 'sleep', title: 'Sleep this tab', words: 'unload discard hibernate suspend snooze memory free up', icon: 'moon', when: s => !!s.canSleep },
  { id: 'group:undo', title: 'Undo grouping by site', words: 'folders ungroup', icon: 'undo', when: s => !!s.groupUndo },
  // Page filters for the site you're on (V16), saved per site.
  { id: 'filter:grayscale', title: s => s.filters?.grayscale ? `Stop grayscale on ${s.site}` : `Grayscale ${s.site}`, words: 'filter black white colour color gray grey', icon: 'palette', when: s => !!s.site },
  // Dark pages: Blink's own dark mode for this site, on or off whatever
  // Settings says for every site.
  { id: 'filter:dark', title: s => s.dark ? `Turn off dark page on ${s.site}` : `Dark page for ${s.site}`, words: 'filter dark mode night theme black invert', icon: 'moon', when: s => !!s.site },
  { id: 'filter:contrast', title: s => s.filters?.contrast ? `Normal contrast on ${s.site}` : `More contrast on ${s.site}`, words: 'filter contrast readable', icon: 'palette', when: s => !!s.site },
  { id: 'filter:clear', title: s => `Clear ${s.site}'s filters`, words: 'filter reset', icon: 'palette', when: s => !!s.site && !!s.filters },
  ...['glow', 'midnight', 'paper', 'ember', 'ocean', 'mono'].map(name => ({
    id: `icon:${name}`, title: `App icon: ${name[0].toUpperCase()}${name.slice(1)}`, words: 'dock icon', icon: 'palette', stay: true,
    when: s => s.icon !== name
  }))
]

// Fuzzy score: exact or prefix of the title or a keyword beats word starts,
// initials and (three or more characters) in-order letters.
function score(query, title, words = '') {
  const q = query.trim().toLowerCase()
  if (!q) return 1
  const t = title.toLowerCase()
  const parts = `${t} ${words}`.split(/[^a-z0-9]+/).filter(Boolean)
  let best = 0
  if (t === q) best = 100
  else if (t.startsWith(q)) best = 90
  const tokens = q.split(/\s+/)
  if (tokens.length > 1 && tokens.every(token => parts.some(part => part.startsWith(token)))) best = Math.max(best, 85)
  if (parts.some(part => part === q)) best = Math.max(best, 80)
  if (t.split(/[^a-z0-9]+/).filter(Boolean).map(w => w[0]).join('').startsWith(q)) best = Math.max(best, 75)
  if (parts.some(part => part.startsWith(q))) best = Math.max(best, 70)
  if (!best && q.length >= 2 && `${t} ${words}`.includes(q)) best = 40
  if (best || q.length < 3) return best
  let at = 0
  let points = 0
  for (const char of q) {
    const found = t.indexOf(char, at)
    if (found < 0) return 0
    points += found === 0 || /[^a-z0-9]/.test(t[found - 1]) ? 3 : 1
    at = found + 1
  }
  return Math.min(60, 10 + points * 2)
}

const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
const looksLikeUrl = q => /^(https?:\/\/|chrome:\/\/|helm:\/\/)\S+$/i.test(q) || /^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?(\/\S*)?$/i.test(q)
const titleOf = action => typeof action.title === 'function' ? action.title(state) : action.title
// The shortcut a row shows: what Settings > Keyboard has now, or none.
const keysOf = action => action.live ? action.keys
  : action.id in (state.bound || {}) ? state.bound[action.id].slice(0, 1) : action.keys
// The top row for typed text says what Return does, naming the real engine
// (Sol review 2, finding 7): Search Google for “helm test”.
const searchTitle = (engine, text) => `Search ${engine} for \u201C${text}\u201D`
// Where an open tab is, for its row: Switch to tab in Work, or in the window
// whose front tab is “Inbox” (a window has no name of its own).
function switchLabel(tab, other) {
  const places = []
  if (tab.space) places.push(tab.space)
  const window = (tab.window || '').length > 32 ? `${tab.window.slice(0, 31).trim()}\u2026` : tab.window
  if (other) places.push(window ? `window \u201C${window}\u201D` : 'another window')
  return places.length ? `Switch to tab in ${places.join(', ')}` : 'Switch to tab'
}

// SO1 (UI council track 5): one source at a time. ">" lists only actions,
// "@" only tabs (every window's) and "?" only searches what follows;
// otherwise every source that's on, with an exact match on top.
const SOURCES = { '>': 'actions', '@': 'tabs', '?': 'search' }
const SOURCE_NAMES = { actions: 'Actions only', tabs: 'Tabs only', search: 'Search only' }

// Every source, in Helm's order. Settings > Keyboard & commands saves your
// order and switches as [{id, on}] (helium.helm.commands.sources); a source
// the list leaves out is on, after the rest. Go is always on.
const SOURCE_ORDER = ['calculator', 'go', 'tabs', 'windows', 'actions', 'bookmarks', 'history', 'closed', 'settings']
function sourceOrder() {
  const saved = Array.isArray(state.sources) ? state.sources : []
  const seen = new Set()
  const order = []
  for (const entry of saved) {
    if (!entry || !SOURCE_ORDER.includes(entry.id) || seen.has(entry.id)) continue
    seen.add(entry.id)
    if (entry.on !== false || entry.id === 'go') order.push(entry.id)
  }
  return [...order, ...SOURCE_ORDER.filter(id => !seen.has(id))]
}
// How many rows each source shows for typed text.
const LIMIT = { tabs: 5, windows: 4, actions: 8, bookmarks: 4, history: 5, closed: 3, settings: 4 }

// Answers that arrive after the first frame (bookmarks and history), for
// the text they answered. The first frame never waits for them.
const late = { query: '', bookmarks: [], history: [] }
let lateTimer = 0
function askLate(q) {
  if (late.query === q) return
  late.query = q
  late.bookmarks = []
  late.history = []
  clearTimeout(lateTimer)
  // A sum isn't looked up: "12*7" would only find addresses with 12 and 7.
  if (!q || card() || calculate(q)) return
  const on = sourceOrder()
  if (on.includes('bookmarks')) {
    call('helmCmdBookmarks', q).then(list => {
      if (late.query !== q) return
      late.bookmarks = list || []
      render(true)
    }).catch(() => {})
  }
  // History waits for a pause in typing.
  if (on.includes('history')) {
    lateTimer = setTimeout(() => {
      call('helmCmdHistory', q).then(list => {
        if (late.query !== q) return
        late.history = list || []
        render(true)
      }).catch(() => {})
    }, 90)
  }
}

// Settings pages, from the docs' front matter (settings-index.js, written by
// docs-site/build.py). Loaded the first time you type, not with the bar.
let settingsIndex = null
let settingsLoading = false
function loadSettings() {
  if (settingsIndex || settingsLoading) return
  settingsLoading = true
  import('./settings-index.js').then(module => {
    settingsIndex = module.SETTINGS || []
    render(true)
  }).catch(() => { settingsIndex = [] })
}

// A page's path, for telling apart pages on one site: /docs/alpha.html.
// A long one keeps its end, where pages differ.
function pathOf(url) {
  try {
    const u = new URL(url)
    const path = `${u.pathname}${u.search}${u.hash}`
    return path.length > 32 ? `\u2026${path.slice(-31)}` : path
  } catch { return url }
}
// Open tabs on exactly the same address show once: the one you were on
// most recently, saying how many are open (2 open). Tabs with the same title on the
// same site show their paths, so you can tell them apart (Sol review 3,
// issue 4).
function tidyTabs(list) {
  const newest = new Map()
  const count = new Map()
  for (const tab of list) {
    const was = newest.get(tab.url)
    if (!was || (tab.last || 0) > (was.last || 0)) newest.set(tab.url, tab)
    count.set(tab.url, (count.get(tab.url) || 0) + 1)
  }
  const kept = list.filter(tab => newest.get(tab.url) === tab)
  const twinKey = tab => `${(tab.title || '').toLowerCase()}\n${hostOf(tab.url)}`
  const urls = new Map()
  for (const tab of kept) urls.set(twinKey(tab), (urls.get(twinKey(tab)) || 0) + 1)
  for (const tab of kept) {
    tab.site = urls.get(twinKey(tab)) > 1 ? pathOf(tab.url) : hostOf(tab.url)
    tab.copies = count.get(tab.url)
  }
  return kept
}
// "3 open" on a tab that stands for three on the same address.
const copiesOf = tab => tab.copies > 1 ? `${tab.copies} open` : ''
// A local row (tab, bookmark, history, recently closed) that is exactly
// what you typed: its title, or its address with or without https:// and
// www.
const bare = text => text.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
const isExact = (q, row) => !!q && !!row && ((row.title || '').toLowerCase() === q.toLowerCase() ||
  (!!row.url && (row.url === q || bare(row.url) === bare(q))))

const pageRow = (kind, page, extra = {}) => ({
  kind, url: page.url, title: page.title || hostOf(page.url) || page.url, sub: hostOf(page.url), ...extra })
const matchPage = (q, page) => score(q, page.title || '', `${page.page || ''} ${hostOf(page.url)} ${hostOf(page.url).split('.').join(' ')} ${page.url}`)

function groups() {
  let q = input.value.trim()
  const prefix = /^([>@?])\s*/.exec(q)
  const only = prefix ? SOURCES[prefix[1]] : ''
  if (prefix) q = q.slice(prefix[0].length)
  if (only === 'search') {
    // A leading "?" is the omnibox's own "search this, even if it looks
    // like an address".
    return q ? [['Search', [{ kind: 'go', text: `?${q}`, title: searchTitle(state.engine, q), lead: ICON.search }]]] : []
  }
  // The new tab card keeps its own three groups: Go, this window's tabs and
  // actions.
  const order = card() ? ['go', 'tabs', 'actions'] : sourceOrder()
  const has = id => order.includes(id)
  const byId = {}

  if (q && !only && has('calculator')) {
    const sum = calculate(q)
    if (sum) byId.calculator = [{ kind: 'calc', text: sum.text, title: sum.text, sub: `${q} =`, lead: ICON.calc, hint: 'Copy' }]
  }
  if (q && !only) {
    // "yt cats" searches the site whose keyword is "yt" (SO3); the row says
    // which site before you press Enter.
    const m = /^(\S+)\s+(.+)$/.exec(q)
    const site = m && (state.aliases || []).find(a => a.keyword.toLowerCase() === m[1].toLowerCase())
    byId.go = [site
      ? { kind: 'go', text: q, title: searchTitle(site.name, m[2]), lead: ICON.search }
      : looksLikeUrl(q)
      ? { kind: 'go', text: q, title: q.replace(/^https?:\/\//, ''), sub: 'Open', lead: ICON.globe }
      : { kind: 'go', text: q, title: searchTitle(state.engine, q), lead: ICON.search }]
  }

  // Other windows' tabs only for typed text, or with "@". Duplicates fold
  // across windows too: the most recent one stays.
  const withOthers = (q || only === 'tabs') && !card() && (has('windows') || only === 'tabs')
  const pool = tidyTabs([
    ...(has('tabs') || only === 'tabs' ? state.tabs : []).filter(tab => !tab.active).map(tab => ({ ...tab, here: true })),
    ...(withOthers ? state.others || [] : []).map(tab => ({ ...tab }))])
  const tabs = pool.filter(tab => tab.here)
    .map(tab => ({ kind: 'tab', index: tab.index, title: tab.title || hostOf(tab.url) || tab.url, url: tab.url,
      // The card's selected row says Switch to tab on its own (its hint).
      // A tab you renamed keeps its page's title next to its name.
      sub: card() ? [tab.page, copiesOf(tab), tab.site].filter(Boolean).join(' \u00B7 ')
        : [tab.page, switchLabel(tab, false), copiesOf(tab), tab.site].filter(Boolean).join(' \u00B7 '),
      points: isExact(q, tab) ? 100 : score(q, tab.title || '', `${tab.page || ''} ${hostOf(tab.url)} ${hostOf(tab.url).split('.').join(' ')}`) }))
    .filter(tab => tab.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, only === 'tabs' ? 12 : q ? LIMIT.tabs : 4)
  const others = withOthers
    ? pool.filter(tab => !tab.here)
      .map(tab => pageRow('other', tab, { id: tab.id, sub: [tab.page, switchLabel(tab, true), copiesOf(tab), tab.site].filter(Boolean).join(' \u00B7 '), lead: ICON.windows, points: matchPage(q, tab) }))
      .filter(tab => tab.points > 0)
      .sort((a, b) => b.points - a.points)
      .slice(0, only === 'tabs' ? 12 : LIMIT.windows)
    : []
  if (only === 'tabs') {
    const all = [...tabs, ...others]
    return all.length ? [['Tabs', all]] : []
  }
  // The new tab card starts with just your open tabs; actions show once you type.
  if (card() && !q) return tabs.length ? [['Tabs', tabs]] : []
  byId.tabs = tabs
  byId.windows = others

  // Every command Settings > Keyboard lists (S7), with the shortcuts it has
  // now; the bar's own actions show their live shortcuts too. Command chains
  // are commands too (IDC_HELM_CHAIN_1 to 20).
  const own = has('actions') || only === 'actions' ? ACTIONS.filter(action => !action.when || action.when(state)) : []
  const titles = new Set(own.map(action => titleOf(action).toLowerCase()))
  const listed = (has('actions') || only === 'actions' ? state.commands || [] : [])
    .filter(command => !titles.has(command.name.toLowerCase()))
    .map(command => {
      const chain = command.id >= 40750 && command.id <= 40769
      return { id: `cmd:${command.id}`, title: command.name, words: chain ? 'chain command chain' : 'command', icon: chain ? 'chain' : 'gear', keys: command.keys, live: true }
    })
  const actions = [...own, ...listed]
    .map(action => ({ kind: 'action', action, title: titleOf(action), sub: typeof action.sub === 'function' ? action.sub(state) : action.sub || '', keys: keysOf(action), lead: ICON[action.icon] || ICON.gear,
      points: score(q, titleOf(action), action.words) }))
    .filter(item => item.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, only === 'actions' ? 12 : q ? LIMIT.actions : 6)
  if (only === 'actions') return actions.length ? [['Actions', actions]] : []
  byId.actions = actions

  if (q && !card()) {
    // A page that's open already shows as its tab, not again below.
    const open = new Set([...state.tabs, ...(state.others || [])].map(tab => tab.url))
    // A closed tab shows once, under Recently closed, where Return brings
    // it back where it was.
    // The same page closed twice shows once, the latest; closed pages with
    // the same title on one site show their paths, like open tabs.
    const closedOnce = (state.closed || []).filter((entry, i, all) =>
      entry.tabs > 1 || all.findIndex(other => !(other.tabs > 1) && other.url === entry.url) === i)
    const closedTwins = new Map()
    for (const entry of closedOnce) {
      const key = `${(entry.title || '').toLowerCase()}\n${hostOf(entry.url)}`
      closedTwins.set(key, (closedTwins.get(key) || 0) + 1)
    }
    const closedSite = entry => closedTwins.get(`${(entry.title || '').toLowerCase()}\n${hostOf(entry.url)}`) > 1
      ? pathOf(entry.url) : hostOf(entry.url)
    byId.closed = has('closed') ? closedOnce
      .map(entry => pageRow('closed', entry, { id: entry.id, sub: entry.tabs > 1 ? `Window, ${entry.tabs} tabs` : closedSite(entry), lead: ICON.undo, points: matchPage(q, entry) }))
      .filter(entry => entry.points > 0)
      .sort((a, b) => b.points - a.points)
      .slice(0, LIMIT.closed) : []
    const seen = new Set([...open, ...byId.closed.map(entry => entry.url)])
    const fresh = page => !seen.has(page.url) && seen.add(page.url)
    byId.bookmarks = late.query === q
      ? late.bookmarks.filter(fresh).slice(0, LIMIT.bookmarks).map(page => pageRow('page', page, { lead: ICON.star }))
      : []
    byId.history = late.query === q
      ? late.history.filter(fresh).slice(0, LIMIT.history).map(page => pageRow('page', page, { lead: ICON.clock }))
      : []
    if (has('settings')) loadSettings()
    byId.settings = (settingsIndex || [])
      .map(page => ({ kind: 'setting', route: page.p, title: page.t, sub: page.m, lead: ICON.gear, points: score(q, page.t, page.y) }))
      .filter(page => page.points >= 40)
      .sort((a, b) => b.points - a.points)
      .slice(0, LIMIT.settings)
  }

  const NAMES = { calculator: 'Calculator', go: 'Go', tabs: 'Tabs', windows: 'Other windows', actions: q ? 'Actions' : 'Suggested',
    bookmarks: 'Bookmarks', history: 'History', closed: 'Recently closed', settings: 'Settings' }
  const out = []
  for (const id of order) {
    if (byId[id]?.length) out.push([NAMES[id], byId[id]])
  }
  // Exact matches stay predictable. A tab, bookmark, history page or closed
  // tab whose title or address is exactly what you typed comes first, with
  // the search row right under it, one arrow away (Sol review 3, issue 4).
  // Otherwise a strong action match, then the rest in your order, so the
  // search row leads when nothing local matches exactly. A sum's answer
  // stays on top.
  const top = out.findIndex(([name]) => name !== 'Calculator')
  const lift = (name, item) => {
    const group = out.find(([n]) => n === name)
    if (!group) return
    group[1] = group[1].filter(row => row !== item)
    out.splice(Math.max(0, top), 0, [name, [item]])
  }
  let exact = null
  for (const id of ['tabs', 'windows', 'bookmarks', 'history', 'closed']) {
    const hit = has(id) && (byId[id] || []).find(row => isExact(q, row))
    if (hit) { exact = [NAMES[id], hit]; break }
  }
  if (q && actions[0]?.points >= 80 && has('actions')) lift('Actions', actions[0])
  if (exact) {
    if (byId.go?.length) lift('Go', byId.go[0])
    lift(...exact)
  }
  return out.filter(([, items]) => items.length)
}

// A row's identity, so a late answer (bookmarks, history, Settings) doesn't
// move the selection off the row you're on.
const keyOf = item => item && `${item.kind}:${item.index ?? item.id ?? item.url ?? item.route ?? item.action?.id ?? item.text}`

function render(keep = false) {
  // Keep the highlight on the row you moved to; until you move it, the
  // default (top) row may change as late answers come in.
  const was = keep && moved ? keyOf(shown[selected]) : ''
  const all = groups()
  // Which source a prefix picked, or nothing.
  const prefix = /^([>@?])/.exec(input.value.trim())
  if (prefix) say(`${SOURCE_NAMES[SOURCES[prefix[1]]]} · delete ${prefix[1]} for everything`)
  else if (status.dataset.tone === 'source') say('')
  if (prefix) status.dataset.tone = 'source'
  shown = all.flatMap(([, items]) => items)
  if (was) {
    const index = shown.findIndex(item => keyOf(item) === was)
    if (index >= 0) selected = index
  }
  if (keep && !moved) selected = 0
  selected = Math.min(selected, Math.max(0, shown.length - 1))
  list.replaceChildren()
  let index = 0
  for (const [name, items] of all) {
    const label = document.createElement('li')
    label.className = 'group'
    label.setAttribute('role', 'presentation')
    label.textContent = name
    list.append(label)
    for (const item of items) list.append(row(item, index++))
  }
  input.setAttribute('aria-activedescendant', shown.length ? `r-${selected}` : '')
}

function row(item, index) {
  const li = document.createElement('li')
  li.className = 'item'
  li.id = `r-${index}`
  li.setAttribute('role', 'option')
  li.setAttribute('aria-selected', String(index === selected))
  const lead = document.createElement('span')
  lead.className = 'lead'
  if (['tab', 'other', 'page', 'closed'].includes(item.kind) && /^https?:/i.test(item.url)) {
    const img = document.createElement('img')
    img.alt = ''
    img.src = favicon(item.url, 16)
    lead.append(img)
  } else {
    lead.innerHTML = item.lead || ICON.globe
  }
  const title = document.createElement('span')
  title.className = 't'
  title.textContent = item.title
  li.append(lead, title)
  // The selected row's quiet hint on the right, in the new tab card: only on
  // rows that don't simply search, Switch to tab and Open (an address).
  const label = item.kind === 'tab' || item.kind === 'other' ? 'Switch to tab' : item.kind === 'go' && looksLikeUrl(item.text) ? 'Open' : item.hint || ''
  if (item.sub) {
    const sub = document.createElement('span')
    // When the card's hint says the same (Open), the hint replaces it.
    sub.className = item.sub === label ? 's same' : 's'
    sub.textContent = item.sub
    li.append(sub)
  }
  if (item.keys) {
    const keys = document.createElement('span')
    keys.className = 'k'
    for (const key of item.keys) {
      const kbd = document.createElement('kbd')
      kbd.textContent = key
      keys.append(kbd)
    }
    li.append(keys)
  }
  if (label) {
    const hint = document.createElement('span')
    hint.className = 'hint'
    hint.textContent = label
    hint.append(Object.assign(document.createElement('kbd'), { textContent: '↵' }))
    li.append(hint)
  }
  li.addEventListener('mousemove', () => { moved = true; select(index) })
  li.addEventListener('click', event => run(item, card() ? !event.metaKey : event.metaKey))
  return li
}

function select(index) {
  if (!shown.length || index === selected) return
  list.querySelector(`#r-${selected}`)?.setAttribute('aria-selected', 'false')
  selected = (index + shown.length) % shown.length
  const element = list.querySelector(`#r-${selected}`)
  element?.setAttribute('aria-selected', 'true')
  element?.scrollIntoView({ block: 'nearest' })
  input.setAttribute('aria-activedescendant', `r-${selected}`)
}

function say(text, tone = '') {
  status.textContent = text
  status.dataset.tone = tone
}

async function run(item, newTab = false) {
  if (!item || busy) return
  if (item.kind === 'go') return send('helmCmdGo', item.text, newTab)
  if (item.kind === 'tab') return send('helmCmdTab', item.index)
  if (item.kind === 'other') return send('helmCmdSwitch', item.id)
  if (item.kind === 'page') return send('helmCmdGo', item.url, newTab)
  if (item.kind === 'closed') return send('helmCmdRestore', item.id)
  if (item.kind === 'setting') return send('helmCmdSettings', item.route)
  if (item.kind === 'calc') {
    // Return copies the answer; the bar stays so you see it worked.
    send('helmCmdCopy', item.text)
    return say(`Copied ${item.text}`, 'ok')
  }
  const id = item.action.id
  if (id.startsWith('go:')) return send('helmCmdGo', id.slice(3), true)
  busy = true
  if (id === 'screenshot') say('Capturing the whole page…')
  try {
    const result = await call('helmCmdRun', id)
    if (result?.message) say(result.message, result.ok ? 'ok' : 'error')
    if (result?.ok && !result.close) await refresh()
  } finally {
    busy = false
  }
}

input.addEventListener('input', () => {
  selected = 0
  moved = false
  // Bookmarks and history only answer plain text, not ">", "@" or "?".
  const raw = input.value.trim()
  askLate(/^[>@?]/.test(raw) ? '' : raw)
  render()
})
input.addEventListener('keydown', event => {
  if (event.key === 'ArrowDown' || (event.key === 'n' && event.ctrlKey)) {
    event.preventDefault()
    moved = true
    select(selected + 1)
  } else if (event.key === 'ArrowUp' || (event.key === 'p' && event.ctrlKey)) {
    event.preventDefault()
    moved = true
    select(selected - 1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const here = event.metaKey || event.ctrlKey
    // The card opens things in a new tab (⌘↵ for this tab); with nothing
    // typed, Enter gives you an ordinary new tab page.
    if (card() && !input.value.trim()) return send('helmCmdNewTabPage')
    run(shown[selected], card() ? !here : here)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    send('helmCmdClose')
  }
})

const PLACEHOLDER = {
  command: 'Search tabs, history and commands, or type an address',
  newtab: 'Search or type a URL',
}
async function refresh() {
  try { state = { ...state, ...(await call('helmCmdState')) } } catch {}
  document.body.dataset.mode = state.mode
  // LG3: on Liquid Glass the page draws no background of its own.
  document.documentElement.toggleAttribute('data-glass', !!state.glass)
  document.body.dataset.pill = String(!!state.pill)
  input.placeholder = PLACEHOLDER[state.mode] || PLACEHOLDER.command
  input.setAttribute('aria-label', input.placeholder)
  render()
}

// The theme's colours (chrome://theme/colors.css). Reloaded each time the bar
// opens, so a new accent shows up without restarting Helm.
const theme = document.getElementById('theme')
const reloadTheme = () => { theme.href = `chrome://theme/colors.css?sets=ui,chrome&t=${Date.now()}` }

// The bar is preloaded and reused: every time it's shown, start fresh.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  input.value = ''
  askLate('')
  selected = 0
  moved = false
  say('')
  reloadTheme()
  // The bubble is reused, and it only appears once the page says it's ready:
  // every open, not just the first.
  refresh().then(() => {
    // Replay the card's grow each time it opens (the page is reused).
    document.body.classList.remove('enter')
    void document.body.offsetWidth
    document.body.classList.add('enter')
    send('helmCmdShow')
  })
  input.focus()
})

render()
refresh().then(() => {
  send('helmCmdShow')
  input.focus()
})
