// New tab page: the live glow, "Where to?", the user's own sites, the boat.
import { askClaude, isMac } from './ask.js'
import { mountGlow } from './glow.js'
import { icon } from './icons.js'
import { addressFor, faviconFor, hostOf } from './site.js'

const $ = id => document.getElementById(id)
const input = $('q')
let tab = null
const current = chrome.tabs.getCurrent().then(found => { tab = found })

$('go').innerHTML = icon('corner-down-left', 15)
if (!isMac) $('ask').querySelector('kbd').textContent = 'Ctrl ↵'

mountGlow($('glow')).then(glow => { window.helmGlow = glow }, error => console.warn('Helm glow:', error.message))

// Enter opens addresses and searches everything else with the default engine.
$('search').addEventListener('submit', event => {
  event.preventDefault()
  const text = input.value.trim()
  if (!text) return
  const url = addressFor(text)
  if (url) (tab ? chrome.tabs.update(tab.id, { url }) : chrome.tabs.update({ url }))
  else chrome.search.query({ text, disposition: 'CURRENT_TAB' })
})

function ask() {
  if (!tab) return
  askClaude(input.value.trim(), tab.windowId)
  input.value = ''
}
$('ask').addEventListener('click', ask)
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (isMac ? event.metaKey : event.ctrlKey)) {
    event.preventDefault()
    ask()
  }
})

function chip(url, label, extra = {}) {
  const element = document.createElement(extra.onClick ? 'button' : 'a')
  element.className = 'chip'
  if (!extra.onClick) element.href = url
  else element.addEventListener('click', extra.onClick)
  if (extra.title) element.title = extra.title
  if (extra.label) element.setAttribute('aria-label', extra.label)
  const image = document.createElement('img')
  image.alt = ''
  image.src = faviconFor(url)
  const text = document.createElement('span')
  text.textContent = label
  element.append(image, text)
  return element
}

const web = url => /^https?:/i.test(url || '')

// Most visited, from the user's history (chrome.topSites), one per host.
async function topSites() {
  const sites = await chrome.topSites.get().catch(() => [])
  const seen = new Set()
  const picks = sites.filter(site => {
    const host = hostOf(site.url)
    if (!web(site.url) || !host || seen.has(host)) return false
    seen.add(host)
    return true
  }).slice(0, 4)
  $('top').replaceChildren(...picks.map(site => chip(site.url, hostOf(site.url), { title: site.title || site.url })))
  $('top').hidden = !picks.length
  return picks.length
}

// Recently closed tabs (chrome.sessions). Reopening replaces this new tab.
async function recentlyClosed() {
  const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 10 }).catch(() => [])
  const seen = new Set()
  const picks = sessions.map(entry => entry.tab)
    .filter(closed => closed && web(closed.url) && !seen.has(closed.url) && seen.add(closed.url))
    .slice(0, 3)
  $('recent').replaceChildren(...picks.map(closed => chip(closed.url, closed.title || hostOf(closed.url), {
    title: `Reopen ${closed.title || closed.url}`,
    label: `Reopen ${closed.title || hostOf(closed.url)}`,
    async onClick() {
      await current
      await chrome.sessions.restore(closed.sessionId)
      if (tab) chrome.tabs.remove(tab.id).catch(() => {})
    }
  })))
  $('recent').hidden = !picks.length
  return picks.length
}

async function suggestions() {
  const [top, recent] = await Promise.all([topSites(), recentlyClosed()])
  document.body.dataset.suggestions = `${top},${recent}`
}
suggestions()
chrome.sessions.onChanged.addListener(() => recentlyClosed())

// The boat sails in once its scripts (deferred, after first paint) are in.
if (window.HelmMascot) window.helmBoat = HelmMascot.mount($('boat'), { state: 'sailing', follow: false, blink: true })
document.body.dataset.ready = 'true'
