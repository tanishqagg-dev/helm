// End-to-end checks for Helm Core in a throwaway Helium profile.
// Run: node verify.mjs [bar] [screenshot] [fixed] [hitch] [hide] [clean]
//                      [barstyle] [ntp] [ntplooks] [motion] [panel] [demo] [agent] [size]
// screenshot, fixed and hitch write the real clipboard (saved and restored).
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PNG } from 'pngjs'
import { delay, session, until } from './session.mjs'
import { pasteboardImage, restorePasteboard, snapshotPasteboard } from './pasteboard.mjs'
import { uiChecks } from './ui.mjs'
import { ntpChecks } from './ntp.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const EXPECTED_ID = 'ienkocggofondbjhechjajhknlmkibgg'
const only = process.argv.slice(2)
const wanted = name => !only.length || only.includes(name)
const results = {}
const run = await session({ windowSize: '1280,860' })
const { browser, origin, otherOrigin } = run
const page = (await browser.pages())[0]
// The test window is not the frontmost app, so tell the page it has focus.
// Without this, Chrome refuses clipboard writes from an unfocused document.
const pageCdp = await page.createCDPSession()
await pageCdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
if (process.env.HELM_DEBUG) page.on('console', message => console.log('  [page]', message.text()))
const popupUrl = `chrome-extension://${run.extensionId}/popup.html`
const isPopup = target => target.url() === popupUrl

// Puppeteer's page.evaluate runs with a user gesture, which would hand the page
// the transient activation a real Cmd+E user never gives it. Screenshot checks
// use this instead, so the copy is tested without activation.
async function quietEval(expression) {
  const { result, exceptionDetails } = await pageCdp.send('Runtime.evaluate', {
    expression, userGesture: false, awaitPromise: true, returnByValue: true
  })
  if (exceptionDetails) throw new Error(exceptionDetails.text)
  return result.value
}

async function visit(url) {
  await page.goto(url.startsWith('/') ? origin + url : url, { waitUntil: 'load' })
  await page.bringToFront()
}

// A real accelerator: rawKeyDown with modifiers goes through the browser's
// keyboard shortcut table, the same path as a physical Cmd+E.
async function pressCommandK(target = page) {
  const session = await target.createCDPSession()
  try {
    for (const type of ['rawKeyDown', 'keyUp']) {
      await session.send('Input.dispatchKeyEvent', {
        type, modifiers: 4, key: 'e', code: 'KeyE', windowsVirtualKeyCode: 69, nativeVirtualKeyCode: 14
      })
    }
  } finally {
    await session.detach().catch(() => {})
  }
}

async function openBar() {
  const before = new Set(browser.targets().filter(isPopup))
  await pressCommandK()
  const target = await browser.waitForTarget(item => isPopup(item) && !before.has(item), { timeout: 6000 })
  const popup = await target.asPage()
  await popup.waitForSelector('body[data-ready]', { timeout: 8000 })
  return popup
}

// Enter and Esc close the bar on keydown, so the matching keyup has no target.
async function pressClosing(popup, key) {
  await popup.keyboard.down(key)
  await popup.keyboard.up(key).catch(() => {})
}

const barState = popup => popup.evaluate(() => ({
  focused: document.activeElement?.id,
  width: document.body.getBoundingClientRect().width,
  footer: document.getElementById('site').textContent,
  groups: [...document.querySelectorAll('.cmd-group')].map(group => group.textContent),
  items: [...document.querySelectorAll('[role=option]')].map(item => ({
    id: item.id.replace('action-', ''),
    title: item.querySelector('.title').textContent,
    hint: item.querySelector('.hint').textContent,
    selected: item.getAttribute('aria-selected') === 'true',
    disabled: item.getAttribute('aria-disabled') === 'true'
  })),
  empty: document.querySelector('.empty')?.textContent || null
}))

async function runFromBar(query, expectedId) {
  const popup = await openBar()
  await popup.keyboard.type(query)
  const state = await barState(popup)
  assert.equal(state.items[0]?.id, expectedId, `"${query}" should rank ${expectedId} first: ${JSON.stringify(state.items)}`)
  const closed = new Promise(resolve => popup.once('close', resolve))
  await pressClosing(popup, 'Enter')
  await Promise.race([closed, delay(6000).then(() => { throw new Error('Command bar did not close') })])
  return state
}

// Reads the toast inside its closed shadow root through the DOM domain, which
// can see closed roots. Only the host's subtree is fetched.
async function readToast() {
  const session = await page.createCDPSession()
  try {
    const { root } = await session.send('DOM.getDocument', { depth: 0 })
    const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'helm-core-ui' })
    for (const nodeId of nodeIds) {
      // The toast may be dismissed between these two calls; skip it if so.
      const described = await session.send('DOM.describeNode', { nodeId, depth: -1, pierce: true }).catch(() => null)
      if (!described) continue
      const { node: host } = described
      if (!host.shadowRoots?.length) continue
      const found = { text: null, buttons: {}, mode: host.shadowRoots[0].shadowRootType }
      const visit = node => {
        const list = node.attributes || []
        const attrs = {}
        for (let i = 0; i < list.length; i += 2) attrs[list[i]] = list[i + 1]
        if (node.nodeName === 'SPAN' && attrs.class === 'text') found.text = (node.children || []).map(child => child.nodeValue).join('')
        if (node.nodeName === 'BUTTON') {
          found.buttons[attrs.class.split(' ')[0]] = { hidden: 'hidden' in attrs, disabled: 'disabled' in attrs, backendNodeId: node.backendNodeId }
        }
        for (const child of node.children || []) visit(child)
      }
      visit(host.shadowRoots[0])
      if (found.text !== null) return found
    }
    return null
  } finally {
    await session.detach().catch(() => {})
  }
}

async function clickToast(name) {
  const toast = await readToast()
  const button = toast?.buttons[name]
  assert.ok(button && !button.hidden, `toast button ${name} is visible`)
  const session = await page.createCDPSession()
  try {
    const { model } = await session.send('DOM.getBoxModel', { backendNodeId: button.backendNodeId })
    const [x1, y1, , , x2, y2] = model.content
    await page.mouse.click((x1 + x2) / 2, (y1 + y2) / 2)
  } finally {
    await session.detach().catch(() => {})
  }
}

const waitToast = (pattern, timeout = 60_000) => until(async () => {
  const toast = await readToast()
  if (process.env.HELM_DEBUG) console.log('  toast:', JSON.stringify(toast?.text))
  return toast && pattern.test(toast.text) && toast
}, `toast matching ${pattern}`, timeout, 250)

const newDownload = async before => until(async () => {
  const name = (await readdir(run.downloads)).find(file => !before.has(file) && file.endsWith('.png'))
  return name && (await stat(path.join(run.downloads, name))).size > 0 && name
}, 'downloaded PNG', 30_000)

const rgb = (png, x, y) => {
  const index = (y * png.width + x) * 4
  return (png.data[index] << 16) | (png.data[index + 1] << 8) | png.data[index + 2]
}
const near = (a, b, tolerance = 6) => [16, 8, 0].every(shift => Math.abs(((a >> shift) & 255) - ((b >> shift) & 255)) <= tolerance)
const hex = value => `#${value.toString(16).padStart(6, '0')}`

// getTargets().attached also counts this harness's own CDP sessions, so ask
// Helm Core to detach instead: Chrome rejects that unless Helm Core is attached.
async function helmDebuggerAttached() {
  const worker = await run.worker()
  return worker.evaluate(async url => {
    const [tab] = await chrome.tabs.query({ url })
    try {
      await chrome.debugger.detach({ tabId: tab.id })
      return 'was still attached'
    } catch (error) {
      return error.message
    }
  }, page.url())
}

// (a) 30,000 px page with a sticky header.
async function screenshotSticky() {
  await visit('/tall.html')
  const metrics = await quietEval(`scrollTo(0, 12003), ({
    scrollHeight: document.scrollingElement.scrollHeight, scrollWidth: document.scrollingElement.scrollWidth,
    dpr: devicePixelRatio, innerHeight, scrollY, pageHadActivation: navigator.userActivation.isActive
  })`)
  const before = new Set(await readdir(run.downloads))
  const clipboard = snapshotPasteboard()
  let toast
  let copiedImage
  const started = Date.now()
  try {
    const bar = await runFromBar('shot', 'screenshot')
    await waitToast(/Saved|failed/, 60_000)
    // The copy finishes on its own schedule; the worker records when it does.
    const report = await until(async () => {
      const last = await (await run.worker()).evaluate(() => globalThis.helmLastCapture)
      return last?.copied !== null && last?.copied !== undefined && last
    }, 'copy result', 75_000, 500)
    toast = { text: report.copied ? 'Copied · Saved' : 'Saved (copy failed)' }
    copiedImage = pasteboardImage()
    results.screenshotBar = { query: 'shot', firstItem: bar.items[0].title }
  } finally {
    restorePasteboard(clipboard)
  }
  const elapsed = Date.now() - started
  const file = await newDownload(before)
  const bytes = await readFile(path.join(run.downloads, file))
  await writeFile(path.join(run.artifacts, 'tall-sticky.png'), bytes)
  const png = PNG.sync.read(bytes)
  const { dpr } = metrics
  const columns = { left: Math.floor(png.width * 0.25), right: Math.floor(png.width * 0.75) }
  const ends = { left: [9, 21, 33, 47], right: [11, 28, 41, 61] }
  const colors = [0x17416b, 0x305484, 0xe8bd32, 0x228c63]
  const HEADER = 0xf00040
  let wrong = 0
  let headerRows = 0
  let headerFirst = -1
  let headerLast = -1
  const firstWrong = []
  for (let y = 0; y < png.height; y++) {
    const cssY = Math.floor(y / dpr)
    for (const side of ['left', 'right']) {
      const actual = rgb(png, columns[side], y)
      let expected = HEADER
      if (cssY >= 48) {
        const offset = (cssY - 48) % ends[side].at(-1)
        expected = colors[ends[side].findIndex(end => offset < end)]
      }
      if (side === 'left' && near(actual, HEADER)) {
        headerRows++
        if (headerFirst < 0) headerFirst = y
        headerLast = y
      }
      if (!near(actual, expected)) {
        wrong++
        if (firstWrong.length < 8) firstWrong.push({ y, side, expected: hex(expected), actual: hex(actual) })
      }
    }
  }
  const after = await page.evaluate(() => ({ scrollY, resizes: window.resizes }))
  const attached = await helmDebuggerAttached()
  const timings = await (await run.worker()).evaluate(() => globalThis.helmLastCapture)
  const result = {
    file, elapsedMs: elapsed, worker: timings, toast: toast.text, pngWidth: png.width, pngHeight: png.height,
    scrollHeight: metrics.scrollHeight, scrollWidth: metrics.scrollWidth, dpr, pageHadActivation: metrics.pageHadActivation,
    expectedHeight: metrics.scrollHeight * dpr, wrongPixelsChecked: wrong, rowsChecked: png.height * 2,
    firstWrong, headerRows, headerFirstRow: headerFirst, headerLastRow: headerLast,
    scrollBefore: metrics.scrollY, scrollAfter: after.scrollY, pageResizesDuringCapture: after.resizes,
    debuggerAttachedAfter: attached, clipboard: copiedImage, fileBytes: bytes.length
  }
  results.screenshotSticky = result
  assert.equal(metrics.pageHadActivation, false, 'the copy ran without user activation, like a real Cmd+E')
  assert.equal(png.height, metrics.scrollHeight * dpr, 'PNG height = scrollHeight x DPR')
  assert.equal(png.width, metrics.scrollWidth * dpr, 'PNG width = scrollWidth x DPR')
  assert.equal(wrong, 0, `stitched rows match the stripe pattern ${JSON.stringify(firstWrong)}`)
  assert.equal(headerRows, 48 * dpr, 'sticky header appears exactly once')
  assert.equal(headerFirst, 0, 'header sits at the top')
  assert.equal(after.scrollY, metrics.scrollY, 'scroll position restored')
  assert.match(attached, /not attached/, 'debugger detached')
  assert.equal(toast.text, 'Copied · Saved')
  assert.match(file, /^127\.0\.0\.1-\d{8}-\d{6}\.png$/)
  assert.equal(copiedImage.width, png.width, 'clipboard image width')
  assert.equal(copiedImage.height, png.height, 'clipboard image height')
  return result
}

// Fixed header and fixed corner badge must each appear once.
async function screenshotFixed() {
  await visit('/tall-fixed.html')
  const metrics = await quietEval('scrollTo(0, 9000), ({ scrollHeight: document.scrollingElement.scrollHeight, dpr: devicePixelRatio, innerHeight })')
  const before = new Set(await readdir(run.downloads))
  const clipboard = snapshotPasteboard()
  try {
    await runFromBar('ss', 'screenshot')
    await waitToast(/^(Copied · Saved|Saved|Not saved|Screenshot failed.*)$/)
  } finally {
    restorePasteboard(clipboard)
  }
  const file = await newDownload(before)
  const bytes = await readFile(path.join(run.downloads, file))
  await writeFile(path.join(run.artifacts, 'tall-fixed.png'), bytes)
  const png = PNG.sync.read(bytes)
  const { dpr } = metrics
  const count = (x, color) => {
    const rows = []
    for (let y = 0; y < png.height; y++) if (near(rgb(png, x, y), color)) rows.push(y)
    return { rows: rows.length, first: rows[0] ?? -1, last: rows.at(-1) ?? -1 }
  }
  const bar = count(10, 0x00c060)
  const badge = count(png.width - Math.round(36 * dpr), 0xff8800)
  const result = { file, pngHeight: png.height, expectedHeight: metrics.scrollHeight * dpr, viewportHeight: metrics.innerHeight, bar, badge }
  results.screenshotFixed = result
  assert.equal(png.height, metrics.scrollHeight * dpr)
  assert.deepEqual([bar.rows, bar.first], [48 * dpr, 0], 'fixed header once, at the top')
  assert.equal(badge.rows, 40 * dpr, 'fixed badge once')
  assert.ok(badge.last < metrics.innerHeight * dpr, 'fixed badge inside the first screen')
  return result
}

async function hitchCheck() {
  await visit('/distractions.html')
  const clipboard = snapshotPasteboard()
  let hostDir = null
  try {
    await runFromBar('screenshot', 'screenshot')
    await waitToast(/Saved/)
    await clickToast('send')
    const missing = await waitToast(/^(?!Sending).*Hitch/, 15_000)
    results.hitchMissing = missing.text
    assert.equal(missing.text, "Hitch isn't installed yet")

    // Install a stand-in host inside the throwaway profile only.
    const hosts = path.join(run.profile, 'NativeMessagingHosts')
    await mkdir(hosts, { recursive: true })
    const received = path.join(run.profile, 'hitch-received.json')
    // The launcher script must live outside ~/Documents: Chromium disclaims macOS
    // privacy responsibility for native hosts, and a host's shell cannot read a
    // script in that protected folder. It is deleted when the check ends.
    hostDir = await mkdtemp(path.join(tmpdir(), 'helm-hitch-'))
    const wrapper = path.join(hostDir, 'hitch-host.sh')
    await writeFile(wrapper, `#!/bin/sh\nexec "${process.execPath}" "${path.join(here, 'hitch-host.mjs')}" "${received}" "$@"\n`, { mode: 0o755 })
    await writeFile(path.join(hosts, 'company.overboard.hitch.json'), JSON.stringify({
      name: 'company.overboard.hitch', description: 'Test stand-in for Hitch', path: wrapper, type: 'stdio',
      allowed_origins: [`chrome-extension://${run.extensionId}/`]
    }))
    await runFromBar('ss', 'screenshot')
    await waitToast(/Saved/)
    await clickToast('send')
    const sent = await waitToast(/^(?!Sending).*Hitch/, 20_000)
    const message = JSON.parse(await readFile(received, 'utf8'))
    const png = PNG.sync.read(await readFile(received.replace(/\.json$/, '.png')))
    results.hitchInstalled = { toast: sent.text, message, decodedWidth: png.width, decodedHeight: png.height }
    assert.equal(sent.text, 'Sent to Hitch')
    assert.deepEqual(message.keys, ['type', 'url', 'title', 'pngBase64', 'width', 'height'])
    assert.equal(message.type, 'screenshot')
    assert.equal(message.url, `${origin}/distractions.html`)
    assert.equal(message.title, 'Distraction fixture')
    assert.deepEqual([message.width, message.height], [png.width, png.height])
  } finally {
    restorePasteboard(clipboard)
    if (hostDir) await rm(hostDir, { recursive: true, force: true })
  }
  return results.hitchInstalled
}

// (b) hidden items survive reload and a re-render that changes class names.
async function hideCheck() {
  await visit('/distractions.html')
  await runFromBar('hide', 'pick')
  const center = async selector => page.$eval(selector, element => {
    const box = element.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  })
  const promoSelector = 'article[class^="Promo_banner"]'
  const display = selector => page.$eval(selector, element => getComputedStyle(element).display)
  await until(() => page.evaluate(() => !!document.querySelector('helm-core-ui')), 'picker overlay')
  for (const selector of [promoSelector, 'aside']) {
    const point = await center(selector)
    await page.mouse.move(point.x, point.y)
    await page.mouse.click(point.x, point.y)
    await until(async () => (await display(selector)) === 'none', `${selector} hidden`)
  }
  await page.keyboard.press('Escape')
  await until(() => page.evaluate(() => !document.querySelector('helm-core-ui')), 'picker closed')
  const worker = await run.worker()
  const stored = await worker.evaluate(async key => (await chrome.storage.local.get(key))[key], `hide:${origin}`)
  const selectors = stored.map(rule => `${rule.kind}: ${rule.selector}`)
  const prehide = await until(async () => {
    const scripts = await worker.evaluate(() => chrome.scripting.getRegisteredContentScripts())
    return scripts.length && scripts
  }, 'prehide registered')

  await page.reload({ waitUntil: 'load' })
  await until(async () => (await display(promoSelector)) === 'none' && (await display('aside')) === 'none', 'hidden after reload')
  const firstFrame = await until(() => page.evaluate(() => window.firstFrame && { ...window.firstFrame, ...window.firstVisible }), 'first visible frame')
  const classBefore = await page.$eval(promoSelector, element => element.className)
  await page.click('#render')
  await until(async () => (await display(promoSelector)) === 'none', 'hidden after re-render')
  const afterRender = await page.evaluate(() => [...document.querySelectorAll('#host article')]
    .map(element => ({ text: element.textContent, className: element.className, display: getComputedStyle(element).display })))
  const classAfter = await page.$eval(promoSelector, element => element.className)

  let popup = await openBar()
  const footer = (await barState(popup)).footer
  await popup.close()
  await runFromBar('show', 'reveal')
  await until(async () => (await display(promoSelector)) !== 'none' && (await display('aside')) !== 'none', 'show hidden items')
  popup = await openBar()
  await popup.keyboard.type('show')
  const againTitle = (await barState(popup)).items[0].title
  await pressClosing(popup, 'Enter')
  await until(async () => (await display(promoSelector)) === 'none', 'hide again')
  await runFromBar('forget', 'forget')
  await until(async () => (await display(promoSelector)) !== 'none' && (await display('aside')) !== 'none', 'forget')
  const remaining = await worker.evaluate(async key => (await chrome.storage.local.get(key))[key] ?? null, `hide:${origin}`)

  const prehideAfterForget = await worker.evaluate(() => chrome.scripting.getRegisteredContentScripts())
  const result = { selectors, prehide, firstFrame, classBefore, classAfter, afterRender, footer, againTitle, rulesAfterForget: remaining, prehideAfterForget }
  results.hide = result
  assert.ok(stored.every(rule => !/Promo_banner|Rail_root|Story_card/.test(rule.selector)), 'no class names in selectors')
  assert.notEqual(classBefore, classAfter)
  assert.deepEqual(afterRender.map(item => item.display), ['block', 'none'])
  assert.equal(afterRender[0].text, 'Keep this other article')
  assert.match(footer, /2 hidden/)
  assert.equal(againTitle, 'Hide items again on this site')
  assert.equal(remaining, null)
  assert.deepEqual(prehide[0].matches, [`${origin}/*`])
  assert.equal(firstFrame['Sponsored content to hide'], 'hidden', 'no flash of the promo in the first visible frame')
  assert.equal(firstFrame['Trending now rail'], 'hidden', 'no flash of the rail in the first visible frame')
  assert.equal(firstFrame['Keep this other article'], 'shown')
  assert.deepEqual(prehideAfterForget, [])
  return result
}

const cleanState = () => page.evaluate(() => {
  const shown = selector => {
    const element = document.querySelector(selector)
    return !!element && getComputedStyle(element).display !== 'none'
  }
  return {
    header: shown('header'), consent: shown('#onetrust-banner-sdk'), newsletter: shown('#newsletter'),
    backdrop: shown('.nl-backdrop'), appBanner: shown('#appbanner'), miniPlayer: shown('#floating'),
    signin: shown('#signin'), focusedPanel: shown('#help'), mainVideo: shown('#player'),
    scrollY: Math.round(scrollY), htmlOverflowY: getComputedStyle(document.documentElement).overflowY,
    bodyPosition: getComputedStyle(document.body).position
  }
})

async function footerCounts() {
  const popup = await openBar()
  const state = await barState(popup)
  await popup.close()
  return state
}

async function cleanCheck() {
  await visit('/clean.html')
  await delay(2500)
  const loaded = await cleanState()
  const footerLoaded = (await footerCounts()).footer
  const scrolled = await page.evaluate(async () => {
    const start = scrollY
    scrollBy(0, 400)
    await new Promise(resolve => setTimeout(resolve, 100))
    return { start: Math.round(start), after: Math.round(scrollY) }
  })
  await page.evaluate(() => scrollTo(0, 2000))
  await until(async () => !(await cleanState()).miniPlayer, 'mini player cleaned', 5000).catch(() => {})
  const floating = await cleanState()
  const counted = await footerCounts()
  await page.evaluate(() => scrollTo(0, 0))
  await until(async () => (await cleanState()).miniPlayer, 'docked player restored', 5000).catch(() => {})
  const docked = await cleanState()
  await page.evaluate(() => scrollTo(0, 2000))
  await until(async () => !(await cleanState()).miniPlayer, 'mini player cleaned again', 5000).catch(() => {})
  await runFromBar('undo', 'clean-undo')
  await delay(300)
  const undone = await cleanState()
  await page.reload({ waitUntil: 'load' })
  await delay(2500)
  const afterUndoReload = await cleanState()
  const afterUndoBar = await footerCounts()

  // Per-site switch, on a second origin so the undo allow-list does not apply.
  await visit(`${otherOrigin}/clean.html`)
  await delay(2500)
  const other = await cleanState()
  const toggleBar = await runFromBar('clean', 'clean-toggle')
  await delay(300)
  const switchedOff = await cleanState()
  const worker = await run.worker()
  const stored = await worker.evaluate(async key => (await chrome.storage.local.get(key))[key], `clean:${otherOrigin}`)
  await page.reload({ waitUntil: 'load' })
  await delay(2500)
  const offReload = await cleanState()
  const offBar = await footerCounts()
  await runFromBar('auto', 'clean-toggle')
  await delay(1500)
  const backOn = await cleanState()

  const result = {
    loaded, footerLoaded, scrolled, floating, footerWhileFloating: counted.footer, docked, undone, afterUndoReload,
    footerAfterUndoReload: afterUndoBar.footer, otherOrigin: other, toggleTitle: toggleBar.items[0].title,
    switchedOff, storedSetting: stored, offReload, offTitle: offBar.items.find(item => item.id === 'clean-toggle').title, backOn
  }
  results.clean = result
  for (const name of ['consent', 'newsletter', 'backdrop', 'appBanner']) assert.equal(loaded[name], false, `${name} removed`)
  assert.match(footerLoaded, /3 auto-cleaned/)
  for (const name of ['header', 'signin', 'focusedPanel', 'mainVideo']) assert.equal(loaded[name], true, `${name} kept`)
  assert.equal(loaded.htmlOverflowY, 'auto')
  assert.equal(loaded.bodyPosition, 'static')
  assert.equal(loaded.scrollY, 250, 'scroll offset from the position:fixed lock restored')
  assert.ok(scrolled.after > scrolled.start, 'page scrolls after cleanup')
  assert.equal(floating.miniPlayer, false, 'floating mini player removed')
  assert.match(counted.footer, /4 auto-cleaned/)
  assert.equal(docked.miniPlayer, true, 'player shown again once it docks')
  for (const name of ['consent', 'newsletter', 'appBanner', 'miniPlayer']) assert.equal(undone[name], true, `${name} restored by undo`)
  assert.equal(undone.htmlOverflowY, 'hidden', 'undo restores the page scroll lock too')
  assert.equal(afterUndoReload.consent, true, 'undone items stay after reload')
  assert.equal(switchedOff.consent, true)
  assert.deepEqual(stored, { off: true, allow: [] })
  assert.equal(offReload.consent, true)
  assert.equal(backOn.consent, false)
  return result
}

async function barCheck() {
  await visit('/tall.html')
  const popup = await openBar()
  const opened = await barState(popup)
  const queries = {}
  const clear = () => popup.evaluate(() => {
    const input = document.getElementById('query')
    input.value = ''
    input.dispatchEvent(new Event('input'))
  })
  for (const query of ['ss', 'shot', 'pip', 'focus', 'clean', 'auto cl', 'hdn']) {
    await clear()
    await popup.keyboard.type(query)
    const state = await barState(popup)
    // Helm actions only: the Ask row and open tabs are checked in ui.mjs.
    const helm = state.items.filter(item => item.id !== 'ask' && !item.id.startsWith('tab-')).map(item => item.id)
    queries[query] = helm.length ? helm : `no action; first row ${state.items[0]?.title}`
  }
  await clear()
  await popup.keyboard.press('ArrowDown')
  await popup.keyboard.press('ArrowDown')
  const moved = (await barState(popup)).items.find(item => item.selected)?.id
  const closed = new Promise(resolve => popup.once('close', resolve))
  await pressClosing(popup, 'Escape')
  await Promise.race([closed, delay(4000).then(() => { throw new Error('Esc did not close the bar') })])

  // A page that claims Cmd+E for itself: does the browser shortcut still win?
  await visit('/cmdk.html')
  const contested = await openBar().then(async popup => { await popup.close(); return true }, () => false)
  const pageSawCommandK = await page.evaluate(() => window.pageSawCommandK)

  await visit('chrome://version')
  const restrictedPopup = await openBar()
  const restricted = await barState(restrictedPopup)
  const siteActions = restricted.items.filter(item => item.id !== 'ask' && item.id !== 'agent' && !item.id.startsWith('tab-'))
  // Row 1 is Ask, which works everywhere; row 2 is the (disabled) screenshot action.
  await restrictedPopup.keyboard.press('ArrowDown')
  await restrictedPopup.keyboard.press('Enter')
  const afterEnter = (await barState(restrictedPopup)).footer
  await restrictedPopup.close()
  const commands = await (await run.worker()).evaluate(() => chrome.commands.getAll())
  const result = {
    commands, openedWith: 'Cmd+E accelerator', focusedOnOpen: opened.focused, width: opened.width,
    items: opened.items.map(item => `${item.title} [${item.hint}]`), footer: opened.footer, queries,
    selectedAfterTwoDowns: moved, escClosed: true, contested: { barOpened: contested, pageSawCommandK },
    groups: opened.groups,
    restricted: { url: page.url(), footer: restricted.footer, allDisabled: siteActions.every(item => item.disabled), afterEnter }
  }
  results.bar = result
  assert.equal(opened.focused, 'query')
  assert.deepEqual(queries.ss, ['screenshot'])
  assert.equal(queries['auto cl'][0], 'clean-toggle')
  assert.match(restricted.footer, /browser pages/)
  assert.equal(queries.shot[0], 'screenshot')
  assert.equal(queries.pip, 'no action; first row Ask Claude: “pip”')
  assert.deepEqual(opened.groups.slice(0, 2), ['Ask', 'Helm'])
  assert.ok(['pick', 'reveal', 'clean-toggle'].every(id => queries.focus.includes(id)))
  assert.deepEqual(queries.clean.slice(0, 2), ['clean-toggle', 'clean-undo'])
  assert.equal(moved, 'pick', 'two ArrowDowns from the Ask row')
  assert.equal(result.restricted.allDisabled, true)
  return result
}

try {
  results.environment = {
    browser: run.version, loadMethod: run.loadMethod, extensionId: run.extensionId, expectedId: EXPECTED_ID,
    pid: run.pid, profile: path.relative(here, run.profile)
  }
  assert.equal(run.extensionId, EXPECTED_ID)
  const ui = uiChecks({ run, page, results, openBar, barState, visit, pressClosing })
  const ntp = ntpChecks({ run, page, results, visit })
  const checks = {
    bar: barCheck, screenshot: screenshotSticky, fixed: screenshotFixed, hitch: hitchCheck, hide: hideCheck, clean: cleanCheck,
    barstyle: ui.barstyle, ntp: ntp.ntp, ntplooks: ntp.ntplooks, motion: ntp.motion, panel: ui.panel, demo: ui.demo, agent: ui.agent, size: ui.footprint
  }
  for (const [name, check] of Object.entries(checks)) {
    if (!wanted(name)) continue
    const started = Date.now()
    try {
      await check()
      console.log(`PASS ${name} (${Date.now() - started} ms)`)
    } catch (error) {
      process.exitCode = 1
      results[`${name}Failure`] = error.message
      console.log(`FAIL ${name}: ${error.stack}`)
      for (const popup of browser.targets().filter(isPopup)) await (await popup.asPage()).close().catch(() => {})
    }
  }
} finally {
  await writeFile(path.join(run.artifacts, 'results.json'), `${JSON.stringify(results, null, 2)}\n`)
  console.log(JSON.stringify(results, null, 2))
  await run.close()
}
