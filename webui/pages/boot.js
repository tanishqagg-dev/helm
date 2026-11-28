// Runs as the body starts parsing, before the first paint: picks the
// background the page will draw (the saved one, or Paper in light mode and
// Aurora in dark), so the new tab never flashes the wrong look. With your own
// photo, its 32 px preview paints at once and newtab.js swaps in the full one.
(() => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('helm-ntp:settings') || '{}') || {} } catch {}
  const light = matchMedia('(prefers-color-scheme: light)').matches
  let bg = ['aurora', 'plain', 'paper', 'photo'].includes(saved.bg) ? saved.bg : (light ? 'paper' : 'aurora')
  if (bg === 'photo') {
    const preview = localStorage.getItem('helm-ntp:photo-preview')
    if (preview) document.body.style.setProperty('--photo', `url("${preview}")`)
    else bg = 'aurora'
  }
  document.body.dataset.bg = bg
})()
