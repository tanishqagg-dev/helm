// Runs before the new tab's first paint (a plain, blocking script in <head>).
// It reads the copy of the settings that ntp-settings.js keeps in
// localStorage and sets the attributes newtab.css draws from, so the page
// never flashes the default look first. chrome.storage.sync stays the source
// of truth; newtab.js corrects anything that changed on another device.
(() => {
  const root = document.documentElement
  let s = {}
  try { s = JSON.parse(localStorage.getItem('helm.ntp') || '{}') || {} } catch {}
  const one = (value, allowed) => allowed.includes(value) ? value : allowed[0]
  // Setup hands off with #from=setup&theme=dark (and &glow=off): its last frame
  // is drawn dark, so this first frame is too, whatever the Mac's appearance.
  // newtab.js then blends to the real theme. Nothing here is saved.
  const hash = new URLSearchParams(location.hash.slice(1))
  const setup = hash.get('from') === 'setup'
  const theme = setup && hash.get('theme') === 'dark' ? 'dark'
    : s.theme === 'light' || s.theme === 'dark' ? s.theme
      : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  let bg = one(s.bg, ['glow', 'solid', 'photo'])
  if (setup && hash.get('glow') === 'off') {
    bg = 'solid'
    s.solid = 'ink'
  }
  const lqip = localStorage.getItem('helm.ntp.lqip')
  if (bg === 'photo' && !lqip) bg = 'glow'
  const glow = one(s.glow, ['helm', 'ocean', 'sunset', 'mono'])
  const motion = one(s.motion, ['live', 'still'])
  Object.assign(root.dataset, {
    theme,
    // Text drawn straight on the background. A photo's tone is set below, from the photo.
    tone: theme,
    bg, glow, motion,
    solid: one(s.solid, ['ink', 'midnight', 'graphite', 'harbor']),
    logo: one(s.logo, ['wordmark', 'glyph', 'hidden']),
    boat: String(s.boat !== false),
    clock: String(s.clock === true),
    shortcuts: String(s.shortcuts !== false),
    rows: String(s.rows === 2 ? 2 : 1)
  })
  if (setup) root.dataset.arrival = 'setup'
  if (bg === 'glow') {
    const poster = localStorage.getItem(`helm.ntp.poster:${glow}:${theme[0]}:${motion}`)
    if (poster) root.style.setProperty('--poster', `url("${poster}")`)
    else if (glow !== 'helm' || theme !== 'dark') root.dataset.poster = 'none'
  }
  if (bg === 'photo') {
    root.style.setProperty('--lqip', `url("${lqip}")`)
    const dim = Number.isFinite(s.dim) ? Math.min(0.7, Math.max(0, s.dim)) : 0.2
    root.style.setProperty('--dim', dim)
    try {
      const scrim = JSON.parse(localStorage.getItem('helm.ntp.scrim') || '{}')
      // Copy of scrimAlpha() in ntp-settings.js: extra scrim where text sits,
      // after the dim, so text keeps 4.5:1 against this photo.
      const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
      const tone = scrim.tone === 'light' ? 'light' : 'dark'
      root.dataset.tone = tone
      for (const key of ['center', 'corner', 'edge']) {
        const region = scrim[key] || { hi: [0, 0, 0], lo: [255, 255, 255] }
        const base = (tone === 'dark' ? region.hi : region.lo).map(v => v * (1 - dim))
        let a = 0
        while (a < 0.9 && (tone === 'dark' ? lum(base.map(v => v * (1 - a))) > 0.16 : lum(base.map(v => v + a * (255 - v))) < 0.25)) a += 0.01
        root.style.setProperty(`--scrim-${key}`, a.toFixed(2))
      }
    } catch {}
  }
})()
