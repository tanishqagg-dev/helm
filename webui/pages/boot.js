// Runs as the body starts parsing, before the first paint: picks the
// background the page will draw (the saved one, or Paper in light mode and
// Aurora in dark), so the new tab never flashes the wrong look.
(() => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem('helm-ntp:settings') || '{}') || {} } catch {}
  const light = matchMedia('(prefers-color-scheme: light)').matches
  const bg = ['aurora', 'plain', 'paper'].includes(saved.bg) ? saved.bg : (light ? 'paper' : 'aurora')
  document.body.dataset.bg = bg
})()
