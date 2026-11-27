// Full-page capture through chrome.debugger.
//
// With captureBeyondViewport, Chromium draws the whole document at the current
// scroll offset without resizing the viewport. Fixed and sticky elements are
// drawn once, inside the viewport rectangle at that offset. Scrolling to the top
// first puts them where a reader first sees them, so headers appear exactly once
// and at the top. The reader's scroll position is restored before detaching.
const MAX_ROWS = 8192 // Device px per capture, well under the 16384 GPU texture limit.
const MAX_COLUMNS = 8192
const BAND_PIXELS = 12_000_000 // Keeps one band's PNG under the 64 MiB message limit.
const MAX_PIXELS = 600_000_000

const PREPARE = `(async () => {
  const x = scrollX, y = scrollY
  for (const host of document.querySelectorAll('helm-core-ui')) host.style.setProperty('display', 'none', 'important')
  scrollTo({ left: 0, top: 0, behavior: 'instant' })
  await new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); setTimeout(done, 300) })
  return { x, y, dpr: devicePixelRatio, viewportHeight: innerHeight }
})()`

const restore = ({ x, y }) => `(() => {
  scrollTo({ left: ${Number(x) || 0}, top: ${Number(y) || 0}, behavior: 'instant' })
  for (const host of document.querySelectorAll('helm-core-ui')) host.style.setProperty('display', 'block', 'important')
})()`

function friendly(error) {
  const text = String(error?.message || error)
  if (/already attached/i.test(text)) return new Error('Close DevTools or the other debugger on this tab, then try again.')
  if (/cannot (access|attach)/i.test(text)) return new Error("Helm Core can't capture this page.")
  return error instanceof Error ? error : new Error(text)
}

export async function capturePage(tabId) {
  const target = { tabId }
  const send = (method, params = {}) => chrome.debugger.sendCommand(target, method, params)
  try {
    await chrome.debugger.attach(target, '1.3')
  } catch (error) {
    throw friendly(error)
  }
  let saved = null
  try {
    const prepared = await send('Runtime.evaluate', { expression: PREPARE, awaitPromise: true, returnByValue: true })
    if (prepared.exceptionDetails) throw new Error('Helm Core could not prepare this page.')
    saved = prepared.result.value
    const { cssContentSize: size } = await send('Page.getLayoutMetrics')
    const { dpr } = saved
    const width = Math.round(size.width * dpr)
    const height = Math.round(size.height * dpr)
    if (width < 1 || height < 1) throw new Error('This page has nothing to capture.')
    if (width * height > MAX_PIXELS) throw new Error('This page is too large to capture in full.')

    const columnCss = Math.floor(MAX_COLUMNS / dpr)
    const bandCss = Math.max(1, Math.floor(Math.min(MAX_ROWS, BAND_PIXELS / Math.min(width, MAX_COLUMNS)) / dpr))
    const bands = []
    for (let cssY = 0; cssY < size.height; cssY += bandCss) {
      const h = Math.min(bandCss, size.height - cssY)
      const y = Math.round(cssY * dpr)
      const band = { y, rows: Math.round((cssY + h) * dpr) - y, tiles: [] }
      // One extra CSS pixel of overlap covers rounding at fractional pixel ratios.
      const extraY = cssY + h < size.height ? 1 : 0
      for (let cssX = 0; cssX < size.width; cssX += columnCss) {
        const w = Math.min(columnCss, size.width - cssX)
        const extraX = cssX + w < size.width ? 1 : 0
        const { data } = await send('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: true,
          clip: { x: size.x + cssX, y: size.y + cssY, width: w + extraX, height: h + extraY, scale: 1 }
        })
        band.tiles.push({ x: Math.round(cssX * dpr), data })
      }
      bands.push(band)
    }
    return { width, height, dpr, bands, viewportHeight: saved.viewportHeight }
  } catch (error) {
    throw friendly(error)
  } finally {
    if (saved) await send('Runtime.evaluate', { expression: restore(saved) }).catch(() => {})
    await chrome.debugger.detach(target).catch(() => {})
  }
}
