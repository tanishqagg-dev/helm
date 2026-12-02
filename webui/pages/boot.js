// Runs as the body starts parsing, before the first paint: picks the
// background the page will draw (the saved one, or Paper in light mode and
// Aurora in dark), so the new tab never flashes the wrong look. With your own
// photo, its 32 px preview paints at once and newtab.js swaps in the full one.
(() => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('helm-ntp:settings') || '{}') || {} } catch {}
  const light = matchMedia('(prefers-color-scheme: light)').matches
  // "auto" (or nothing saved) follows the window: Aurora in dark, Paper in
  // light, and Plain in the Apple native style (newtab.js keeps that note).
  const native = localStorage.getItem('helm-ntp:native') === '1'
  let bg = ['aurora', 'plain', 'paper', 'photo'].includes(saved.bg) ? saved.bg : (native ? 'plain' : light ? 'paper' : 'aurora')
  document.body.dataset.scheme = light ? 'light' : 'dark'
  document.body.dataset.layout = ['leading', 'minimal'].includes(saved.layout) ? saved.layout : 'centred'
  if (saved.logo === false) document.body.classList.add('no-logo')
  if (saved.labels === false) document.body.classList.add('no-labels')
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
  const poster = localStorage.getItem('helm-ntp:glow-poster')
  if (poster && poster.startsWith('data:image/png')) document.body.style.setProperty('--glow-poster', `url("${poster}")`)
})()
