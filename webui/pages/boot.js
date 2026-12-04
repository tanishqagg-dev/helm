// Runs from <head>, which holds back the first paint, and applies itself the
// moment <body> exists: picks the background the page will draw (the saved
// one, or Paper in light mode and Aurora in dark), so the new tab never
// flashes the wrong look. (From inside <body>, Chrome could paint the half-read
// page while it fetched this script: Aurora's near-black, then a 0.4 s fade to
// Plain.) With your own photo, its 32 px preview paints at once and newtab.js
// swaps in the full one.
// Setup's Cast off shows this page in a frame at #preview (onboarding
// CONTRACT.md, "Cast off"): the real first frame, so the crossfade into the
// new tab lands on the same pixels. It takes no input or focus and saves
// nothing, so the new tab that follows starts exactly as it would have.
if (location.hash.startsWith('#preview')) {
  document.documentElement.dataset.preview = ''
  if (/&still(&|$)/.test(location.hash)) document.documentElement.dataset.motion = 'off'
  document.documentElement.inert = true
  // Nothing persists: storage is a map that lives as long as this frame, so
  // the look from #preview&s=… reaches newtab.js and nothing else does.
  const mem = new Map()
  Storage.prototype.getItem = function (k) { k = String(k); return mem.has(k) ? mem.get(k) : null }
  Storage.prototype.setItem = function (k, v) { mem.set(String(k), String(v)) }
  // Setup passes the engine it will search with (#preview&…&engine=<name>):
  // a framed preview can't ask the browser, and would otherwise say Google.
  const engine = new URLSearchParams(location.hash.slice(1)).get('engine')
  if (engine) mem.set('helm.engine', JSON.stringify({ name: engine }))
  Storage.prototype.removeItem = function (k) { mem.delete(String(k)) }
}
const helmBoot = () => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('helm-ntp:settings') || '{}') || {} } catch {}
  // Setup's look (helium.helm.ntp.settings), passed as #from=setup&s=… or
  // #preview&s=…: on first run this page hasn't saved it yet, and a framed
  // preview can't read prefs, so both draw the chosen look from the first
  // frame.
  const fromSetup = new URLSearchParams(location.hash.slice(1)).get('s')
  if (fromSetup) {
    try {
      const look = JSON.parse(fromSetup)
      if (look && typeof look === 'object' && !Array.isArray(look)) {
        saved = look
        localStorage.setItem('helm-ntp:settings', JSON.stringify(look))
      }
    } catch {}
  }
  const light = matchMedia('(prefers-color-scheme: light)').matches
  // "auto" (or nothing saved) follows the window: Aurora in dark, Paper in
  // light, and Plain in the Apple native style (newtab.js keeps that note).
  const native = localStorage.getItem('helm-ntp:native') === '1'
  let bg = ['aurora', 'plain', 'paper', 'photo'].includes(saved.bg) ? saved.bg : (native ? 'plain' : light ? 'paper' : 'aurora')
  document.body.dataset.scheme = light ? 'light' : 'dark'
  document.body.dataset.layout = ['leading', 'minimal'].includes(saved.layout) ? saved.layout : 'centred'
  if (saved.logo === false) document.body.classList.add('no-logo')
  if (saved.labels === false) document.body.classList.add('no-labels')
  // Shortcut size and columns, so the tiles below draw at their size.
  if (['small', 'large'].includes(saved.size)) document.body.dataset.tiles = saved.size
  if (Number(saved.cols) >= 4) document.body.style.setProperty('--cols', String(Number(saved.cols)))
  if (typeof saved.dim === 'number') document.body.style.setProperty('--photo-dim', String(saved.dim / 100))
  if (typeof saved.blur === 'number') document.body.style.setProperty('--photo-blur', `${saved.blur}px`)
  if (bg === 'photo') {
    const preview = localStorage.getItem('helm-ntp:photo-preview')
    if (preview) document.body.style.setProperty('--photo', `url("${preview}")`)
    else bg = 'aurora'
  }
  // Setup hands off with chrome://newtab/#from=setup&theme=dark[&glow=off]:
  // its last frame is dark, so the first frame here is too, and newtab.js
  // then blends to the real look. "Glow off" in setup means Plain from now on.
  const handoff = new URLSearchParams(location.hash.slice(1))
  if (handoff.get('from') === 'setup') {
    window.helmFromSetup = true
    if (handoff.get('glow') === 'off' && !saved.bg) {
      bg = saved.bg = 'plain'
      try { localStorage.setItem('helm-ntp:settings', JSON.stringify(saved)) } catch {}
    }
    if (handoff.get('theme') === 'dark' && bg === 'paper') {
      document.documentElement.dataset.handoff = bg
      bg = 'aurora'
    }
    history.replaceState(null, '', location.pathname + location.search)
  }
  document.body.dataset.bg = bg
  // The glow's still frame as the last new tab tinted it (newtab.js
  // tintPoster), so it's there in the first frame. newtab.js redraws it if the
  // window colour has changed since.
  // Room for the shortcut rows before newtab.js draws them, so the centred
  // logo and search box don't move up when they arrive (6 to a row, 92 px,
  // at the default size and columns).
  const count = key => { try { return (JSON.parse(localStorage.getItem('helm-ntp:' + key) || 'null') || []).length } catch { return 0 } }
  const mode = saved.mode || 'most'
  const perRow = Number(saved.cols) >= 4 ? Number(saved.cols) : { small: 7, large: 5 }[saved.size] || 6
  const pitch = { small: 76, large: 116 }[saved.size] || 92
  const room = saved.rows === 0 ? Infinity : (saved.rows || 1) * perRow
  // Nothing saved yet (first run, or setup's framed preview, whose storage
  // is its own): assume one row of most-visited sites, so the preview and the
  // first new tab after it put the logo in the same place.
  const most = localStorage.getItem('helm-ntp:most') === null ? 6 : count('most')
  const tiles = mode === 'hidden' || saved.layout === 'minimal' ? 0
    : mode === 'most' ? most : mode === 'folder' ? count('folder-sites')
    : mode === 'mine' ? (localStorage.getItem('helm-ntp:shortcuts') ? count('shortcuts') + 1 : room) : 0
  const rows = Math.ceil(Math.min(tiles, room) / perRow)
  if (rows) document.body.style.setProperty('--tiles-room', `${rows * pitch}px`)
  // The last tiles newtab.js drew, put in as the parser reaches <nav
  // class="tiles">, so the first frame has the whole page: logo, search box,
  // the group names and shortcuts together. newtab.js keeps them if nothing
  // changed.
  const lastTiles = mode !== 'hidden' && saved.layout !== 'minimal' ? localStorage.getItem('helm-ntp:tiles-html') : null
  if (lastTiles) {
    const fill = () => {
      const nav = document.querySelector('nav.tiles')
      if (!nav) return false
      nav.innerHTML = lastTiles
      window.helmBootTiles = lastTiles
      return true
    }
    if (!fill()) {
      const parsed = new MutationObserver(() => { if (fill()) parsed.disconnect() })
      parsed.observe(document.body, { childList: true, subtree: true })
    }
  }
  const poster = localStorage.getItem('helm-ntp:glow-poster')
  if (poster && poster.startsWith('data:image/png')) document.body.style.setProperty('--glow-poster', `url("${poster}")`)
}
if (document.body) {
  helmBoot()
} else {
  // A microtask after the parser adds <body>, so before any frame is drawn.
  const watch = new MutationObserver(() => {
    if (!document.body) return
    watch.disconnect()
    helmBoot()
  })
  watch.observe(document.documentElement, { childList: true })
}
