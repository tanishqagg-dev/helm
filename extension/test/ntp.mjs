// Checks for the new tab page (v3): a Google-style search page with search by
// image, a Customize panel and Helm's motion system. verify.mjs registers
//   ntp       behaviour: first paint, no network until typing, address vs
//             search, engines, suggestions, image paste/drop/URL to Lens,
//             shortcuts, Customize, the setup hand-off
//   ntplooks  every background in dark and light, with measured contrast,
//             plus close-ups (ring, chip, suggestions, panel)
//   motion    frame timing while hovering, typing, opening the panel and
//             crossfading backgrounds; reduced motion
// Nothing here touches the real clipboard: pastes are synthetic events with
// their own DataTransfer, drops go through CDP. Requests that would leave the
// Mac (search, Lens upload, suggestions) are intercepted and cancelled or
// answered locally. test/lens-live.mjs is the one opt-in check that talks to
// Google for real.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PNG } from 'pngjs'
import { delay, until } from './session.mjs'
import { pressMeta } from './ui.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const SHORTCUTS = [['GitHub', 'https://github.com/'], ['Wikipedia', 'https://en.wikipedia.org/'], ['Hacker News', 'https://news.ycombinator.com/'],
  ['YouTube', 'https://www.youtube.com/'], ['Figma', 'https://www.figma.com/'], ['MDN', 'https://developer.mozilla.org/'],
  ['Arc Notes', 'https://arc.net/'], ['Linear', 'https://linear.app/']].map(([title, url]) => ({ title, url }))

const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

// A 320 x 200 test image, made in the page: a red to blue gradient and a white circle.
const MAKE_IMAGE = `(async () => {
  const c = new OffscreenCanvas(320, 200), g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 320, 0)
  grad.addColorStop(0, '#ff2d3a'); grad.addColorStop(0.5, '#ffb020'); grad.addColorStop(1, '#1f4bff')
  g.fillStyle = grad; g.fillRect(0, 0, 320, 200); g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 100, 60, 0, 7); g.fill()
  return new File([await c.convertToBlob({ type: 'image/png' })], 'image.png', { type: 'image/png' })
})()`

export function ntpChecks(h) {
  const { run, results } = h
  const { browser } = run
  const shot = name => path.join(run.artifacts, name)

  async function fresh(settings = {}, { shortcuts = SHORTCUTS, hash = '', clear = true, tab = null } = {}) {
    const page = tab || await browser.newPage()
    await page.goto('chrome://newtab/', { waitUntil: 'load' })
    await page.evaluate(async (settings, shortcuts, clear) => {
      await chrome.storage.sync.set({ ntp: settings, 'ntp:shortcuts': shortcuts })
      if (clear) for (const key of Object.keys(localStorage)) if (!key.startsWith('helm.ntp.poster') && !key.startsWith('helm.ntp.tile')) localStorage.removeItem(key)
    }, settings, shortcuts, clear)
    await page.goto('about:blank')
    await page.goto(`chrome://newtab/${hash}`, { waitUntil: 'load' })
    await page.waitForSelector('body[data-ready]')
    await page.bringToFront()
    return page
  }
  // A synthetic paste with its own DataTransfer: the real clipboard is never read or written.
  // (A string expression, because the extension's CSP blocks eval inside the page.)
  const paste = (page, what) => page.evaluate(`(async () => {
    const data = new DataTransfer()
    ${what === 'image' ? `data.items.add(await ${MAKE_IMAGE})` : `data.setData('text/plain', ${JSON.stringify(what)})`}
    const target = document.activeElement || document.body
    target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })()`)

  // Pause the next request matching `pattern`, record it, then fail it (or answer it).
  async function intercept(page, pattern, act, respond = null) {
    const cdp = await page.createCDPSession()
    const seen = []
    cdp.on('Fetch.requestPaused', async event => {
      seen.push({ url: event.request.url, method: event.request.method, headers: event.request.headers, postData: event.request.postData,
        hasPostData: event.request.hasPostData, entries: event.request.postDataEntries?.length || 0 })
      if (respond) {
        await cdp.send('Fetch.fulfillRequest', { requestId: event.requestId, responseCode: 200,
          responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
          body: Buffer.from(respond(event.request.url)).toString('base64') }).catch(() => {})
      } else await cdp.send('Fetch.failRequest', { requestId: event.requestId, errorReason: 'Aborted' }).catch(() => {})
    })
    await cdp.send('Fetch.enable', { patterns: [{ urlPattern: pattern, requestStage: 'Request' }] })
    try {
      await act()
    } finally {
      await cdp.send('Fetch.disable').catch(() => {})
      await cdp.detach().catch(() => {})
    }
    return seen
  }

  // ---------------------------------------------------------------- behaviour
  async function ntpCheck() {
    const { origin } = run
    // Some history so chrome.topSites has something.
    for (const file of ['tall.html', 'distractions.html', 'clean.html', 'tall.html']) await h.visit(`/${file}`)

    // First paint, fresh tab each time, default look.
    const seed = await fresh({}, { shortcuts: [] })
    await seed.close()
    const timings = []
    for (let i = 0; i < 5; i++) {
      const tab = await browser.newPage()
      await tab.goto('chrome://newtab/', { waitUntil: 'load' })
      timings.push(await until(() => tab.evaluate(() => {
        const paint = Object.fromEntries(performance.getEntriesByType('paint').map(entry => [entry.name, entry.startTime]))
        const glow = performance.getEntriesByName('helm-glow-first-frame')[0]?.startTime
        const nav = performance.getEntriesByType('navigation')[0]
        return glow && paint['first-paint'] && {
          firstPaint: Math.round(paint['first-paint']), firstContentfulPaint: Math.round(paint['first-contentful-paint']),
          glowFirstFrame: Math.round(glow), domContentLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd)
        }
      }), 'NTP paint entries', 10_000))
      await tab.close()
    }
    const viaShortcut = []
    for (let i = 0; i < 3; i++) {
      const before = new Set(browser.targets())
      await h.page.bringToFront()
      await pressMeta(h.page, 't')
      const target = await browser.waitForTarget(item => !before.has(item) && item.type() === 'page', { timeout: 8000 })
      const tab = await target.asPage()
      viaShortcut.push(await until(() => tab.evaluate(() => {
        const fp = performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint')?.startTime
        const glow = performance.getEntriesByName('helm-glow-first-frame')[0]?.startTime
        return fp && glow && { firstPaint: Math.round(fp), glowFirstFrame: Math.round(glow), activeElement: document.activeElement?.id || document.activeElement?.tagName }
      }), 'Cmd+T NTP paint', 10_000))
      await tab.close()
    }
    const baseline = []
    for (let i = 0; i < 3; i++) {
      const tab = await browser.newPage()
      await tab.goto(`${origin}/cmdk.html`, { waitUntil: 'load' })
      baseline.push(await until(() => tab.evaluate(() => Math.round(performance.getEntriesByType('paint')[0]?.startTime || 0)), 'baseline paint'))
      await tab.close()
    }

    // Nothing leaves the Mac until the user types: record every request a new tab makes.
    const quiet = await browser.newPage()
    const requests = []
    quiet.on('request', request => requests.push(request.url()))
    await quiet.goto('chrome://newtab/', { waitUntil: 'load' })
    await delay(2500)
    const external = requests.filter(url => !/^(chrome-extension|chrome|data|blob):/.test(url))
    await quiet.close()

    // Layout: the pill is where the old "Where to?" pill was, so setup's last frame still lines up.
    const page = await fresh({ source: 'custom' })
    const layout = await page.evaluate(() => {
      const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height, bottom: innerHeight - b.bottom } }
      return {
        viewport: [innerWidth, innerHeight], box: r('#box'), mark: r('.mark'), wordmark: r('.wordmark'), tiles: r('#tiles'), boat: r('#boat'),
        boxRadius: getComputedStyle(document.getElementById('box')).borderRadius,
        expectedPillTop: 0.42 * innerHeight - 20.1, expectedPillLeft: (innerWidth - Math.min(620, innerWidth * 0.8)) / 2,
        focused: document.activeElement?.id, tileCount: document.querySelectorAll('.tile a').length,
        fonts: [...document.fonts].map(face => `${face.family} ${face.status}`)
      }
    })

    // Address or search, with the default engine (Google).
    const addresses = await page.evaluate(async () => {
      const { addressFor } = await import('/site.js')
      const { imageUrlFrom, lensUploadUrl } = await import('/ntp-search.js')
      return {
        address: Object.fromEntries(['github.com', 'localhost:3000', 'helm browser', 'javascript:alert(1)', 'http://127.0.0.1:8080'].map(t => [t, addressFor(t)])),
        image: Object.fromEntries(['https://upload.wikimedia.org/a/b/Cat03.jpg', 'https://example.com/photo.webp?x=1', 'https://images.unsplash.com/photo-1', 'https://example.com/page', 'data:image/png;base64,AAAA'].map(t => [t, imageUrlFrom(t)])),
        lens: lensUploadUrl('red shoes').replace(/st=\d+/, 'st=<now>')
      }
    })
    await page.click('#q')
    await page.keyboard.type(`${origin.replace('http://', '')}/cmdk.html`)
    await Promise.all([page.waitForNavigation({ timeout: 10_000 }), page.keyboard.press('Enter')])
    const opened = page.url()

    const searches = {}
    for (const [engine, pattern] of [['google', 'https://www.google.com/search*'], ['duckduckgo', 'https://duckduckgo.com/*'], ['bing', 'https://www.bing.com/search*'], ['brave', 'https://search.brave.com/search*'], ['default', 'http*']]) {
      await fresh({ engine, suggest: false }, { tab: page })
      const placeholder = await page.$eval('#q', input => input.placeholder)
      const seen = await intercept(page, pattern, async () => {
        await page.click('#q')
        await page.keyboard.type('helm paper boat')
        await page.keyboard.press('Enter')
        await delay(1500)
      })
      searches[engine] = { placeholder, url: seen[0]?.url || null }
    }

    // Suggestions: only after typing, debounced, no cookies. The answer is faked locally.
    await fresh({ engine: 'google', suggest: true }, { tab: page })
    const cdpCookies = await page.createCDPSession()
    await cdpCookies.send('Network.setCookie', { name: 'HELM_TEST', value: 'should-not-travel', domain: '.google.com', path: '/', secure: true })
    await cdpCookies.detach()
    const suggestSeen = await intercept(page, 'https://www.google.com/complete/search*', async () => {
      await page.click('#q')
      await page.keyboard.type('paper bo', { delay: 25 })
      await page.waitForSelector('#suggest-card:not([hidden]) li', { timeout: 5000 })
      await delay(400)
    }, url => JSON.stringify([new URL(url).searchParams.get('q'), ['paper boat', 'paper boats origami', 'paper boat juice'], ['', '', ''], [], { 'google:suggesttype': ['QUERY', 'QUERY', 'QUERY'] }]))
    // Control: the same interception does see the cookie when a request includes credentials.
    const control = await intercept(page, 'https://www.google.com/complete/search*', async () => {
      await page.evaluate(() => fetch('https://www.google.com/complete/search?client=chrome&q=control', { credentials: 'include' }).catch(() => {}))
      await delay(500)
    }, () => '[]')
    const dropdown = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#suggest li')].map(li => li.textContent), expanded: document.getElementById('q').getAttribute('aria-expanded') }))
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await delay(500)
    const keyboard = await page.evaluate(() => ({
      value: document.getElementById('q').value, active: document.getElementById('q').getAttribute('aria-activedescendant'),
      pillOn: document.querySelector('#suggest-card .hover-pill')?.classList.contains('on')
    }))
    await page.screenshot({ path: shot('ntp-v3-suggest-dark.png') })
    const suggestOff = await fresh({ engine: 'google', suggest: false }, { tab: page }).then(() => intercept(page, 'https://www.google.com/complete/search*', async () => {
      await page.click('#q')
      await page.keyboard.type('paper bo', { delay: 25 })
      await delay(700)
    }, () => '[]'))

    // Search by image: paste, then Enter. The upload is a top-level multipart POST, caught here.
    await fresh({}, { tab: page })
    await page.click('#q')
    await paste(page, 'image')
    await page.waitForSelector('#attach:not([hidden]) img')
    await delay(900)
    const chip = await page.evaluate(() => ({ kind: document.body.dataset.attachment, label: document.getElementById('attach').getAttribute('aria-label'),
      placeholder: document.getElementById('q').placeholder }))
    await page.screenshot({ path: shot('ntp-v3-chip.png') })
    await page.keyboard.type('poster')
    const lensSeen = await intercept(page, 'https://lens.google.com/*', async () => {
      await page.keyboard.press('Enter')
      await delay(2500)
    })
    // Pasting an image link makes a link chip; Backspace at the start removes it.
    await fresh({}, { tab: page })
    await page.click('#q')
    await paste(page, 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Cat03.jpg/320px-Cat03.jpg')
    await delay(400)
    const urlChip = await page.evaluate(() => ({ kind: document.body.dataset.attachment, name: document.querySelector('#attach .name')?.textContent }))
    await page.keyboard.press('Backspace')
    await delay(400)
    const afterBackspace = await page.evaluate(() => document.body.dataset.attachment)
    // Paste anywhere on the page (focus on the body) still lands in the box.
    await page.evaluate(() => document.activeElement.blur())
    await paste(page, 'image')
    await delay(600)
    const pagePaste = await page.evaluate(() => ({ kind: document.body.dataset.attachment, focused: document.activeElement?.id }))
    // Drop a file from disk (CDP drag, no clipboard).
    await fresh({}, { tab: page })
    const dropFile = path.join(here, 'tmp.nosync', 'drop-test.png')
    await mkdir(path.dirname(dropFile), { recursive: true })
    const png = new PNG({ width: 48, height: 32 })
    for (let i = 0; i < png.data.length; i += 4) png.data.set([31, 75, 255, 255], i)
    await writeFile(dropFile, PNG.sync.write(png))
    const box = await page.$eval('#box', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
    const drag = await page.createCDPSession()
    const data = { items: [], files: [dropFile], dragOperationsMask: 1 }
    for (const type of ['dragEnter', 'dragOver']) await drag.send('Input.dispatchDragEvent', { type, x: box.x, y: box.y, data })
    await delay(250)
    const dragging = await page.evaluate(() => document.body.classList.contains('dragging'))
    await drag.send('Input.dispatchDragEvent', { type: 'drop', x: box.x, y: box.y, data })
    await drag.detach()
    await until(() => page.evaluate(() => document.body.dataset.attachment === 'file'), 'dropped image', 4000).catch(() => {})
    const dropped = await page.evaluate(() => ({ kind: document.body.dataset.attachment, meta: document.querySelector('#attach .meta')?.textContent }))

    // Shortcuts: add through the dialog, edit, remove with Undo.
    await fresh({ source: 'custom' }, { tab: page, shortcuts: SHORTCUTS.slice(0, 3) })
    await page.click('.tile .add')
    await page.waitForSelector('dialog.edit[open]')
    await page.type('#edit-name', 'Helm repo')
    await page.type('#edit-url', 'github.com/tanishqagg-dev/helm')
    await page.click('#edit-done')
    await until(() => page.evaluate(() => document.querySelectorAll('.tile a').length === 4), 'added tile', 4000)
    const added = await page.evaluate(() => [...document.querySelectorAll('.tile a')].map(a => a.href))
    await page.evaluate(() => document.querySelectorAll('.tile .more')[3].click())
    await page.waitForSelector('.menu')
    await page.evaluate(() => [...document.querySelectorAll('.menu button')].find(b => /Remove/.test(b.textContent)).click())
    await until(() => page.evaluate(() => document.querySelectorAll('.tile a').length === 3), 'removed tile', 4000)
    const toast = await page.evaluate(() => document.getElementById('toast').textContent)
    await page.evaluate(() => [...document.querySelectorAll('#toast button')].find(b => b.textContent === 'Undo').click())
    await until(() => page.evaluate(() => document.querySelectorAll('.tile a').length === 4), 'undo', 4000)

    // Customize: every option applies at once and lands in chrome.storage.sync.
    await fresh({}, { tab: page })
    await page.click('#customize')
    await page.waitForSelector('.panel:not([hidden])')
    await delay(900)
    const options = {}
    const pick = async (selector, settle = 500) => { await page.click(selector); await delay(settle) }
    const state = () => page.evaluate(async () => ({ html: { ...document.documentElement.dataset }, stored: (await chrome.storage.sync.get('ntp')).ntp,
      placeholder: document.getElementById('q').placeholder, tiles: document.querySelectorAll('.tile').length }))
    await pick('label[for="cz-theme-light"]'); options.light = await state()
    await pick('label[for="cz-bg-glow-ocean"]'); options.ocean = await state()
    await pick('label[for="cz-motion-still"]'); options.still = await state()
    await pick('label[for="cz-bg-solid-harbor"]'); options.harbor = await state()
    await pick('label[for="cz-engine-duckduckgo"]'); options.duckduckgo = await state()
    await pick('label[for="cz-logo-glyph"]'); options.glyph = await state()
    await pick('label[for="cz-sw-clock-and-greeting"]'); options.clock = await state()
    await pick('label[for="cz-sw-paper-boat"]'); options.boat = await state()
    await pick('label[for="cz-rows-2"]'); options.rows = await state()
    await pick('.panel .reset', 800); options.reset = await state()
    const lensNote = await page.$eval('.panel', panel => /always uses Google Lens/.test(panel.textContent))
    await page.keyboard.press('Escape')
    await delay(400)
    const closed = await page.evaluate(() => ({ hidden: document.querySelector('.panel').hidden, focus: document.activeElement?.id }))

    // The setup hand-off: final layout at once, search focused, only the tiles animate.
    const setup = await fresh({ source: 'custom' }, { hash: '#from=setup' })
    const arrival = await setup.evaluate(() => ({
      arrival: document.documentElement.dataset.arrival, focused: document.activeElement?.id,
      markAnimations: document.querySelector('.mark .sail').getAnimations().length + document.querySelector('.mark .badge').getAnimations().length,
      tileAnimations: [...document.querySelectorAll('.tile')].reduce((n, tile) => n + tile.getAnimations().length, 0),
      canvasAnimation: getComputedStyle(document.getElementById('glow')).animationName,
      box: (r => ({ top: r.top, left: r.left, width: r.width, height: r.height }))(document.getElementById('box').getBoundingClientRect()),
      expected: { top: 0.42 * innerHeight - 20.1, left: (innerWidth - Math.min(620, innerWidth * 0.8)) / 2 }
    }))
    await delay(900)
    await setup.screenshot({ path: shot('ntp-v3-setup.png') })
    await delay(600)
    const hashAfter = await setup.evaluate(() => location.hash)
    const glowOff = await fresh({}, { tab: setup, hash: '#from=setup&glow=off' }).then(() => delay(800)).then(() => setup.evaluate(() => ({ ...document.documentElement.dataset })))
    await setup.close()
    await page.close()

    const result = {
      firstPaint: { runs: timings.map(t => t.firstPaint), median: median(timings.map(t => t.firstPaint)) },
      firstContentfulPaint: { runs: timings.map(t => t.firstContentfulPaint), median: median(timings.map(t => t.firstContentfulPaint)) },
      glowFirstFrame: { runs: timings.map(t => t.glowFirstFrame), median: median(timings.map(t => t.glowFirstFrame)) },
      load: { median: median(timings.map(t => t.load)) }, viaCommandT: viaShortcut, baselineStaticPageFirstPaint: baseline,
      requestsBeforeTyping: external, layout, addresses, enterOpened: opened, searches,
      suggestions: { requests: suggestSeen.map(r => ({ url: r.url.replace(/&hl=.*/, ''), cookie: r.headers.Cookie || r.headers.cookie || null, referer: r.headers.Referer || null })),
        controlWithCredentialsCookie: control[0] ? control[0].headers.Cookie || control[0].headers.cookie || null : 'no request', dropdown, keyboard, whenOff: suggestOff.length },
      image: { chip, lensRequest: lensSeen[0] ? { url: lensSeen[0].url.replace(/st=\d+/, 'st=<now>'), method: lensSeen[0].method, contentType: lensSeen[0].headers['Content-Type'], hasPostData: lensSeen[0].hasPostData, bodyHasField: /name="encoded_image"; filename=/.test(lensSeen[0].postData || ''), postDataEntries: lensSeen[0].entries } : null, urlChip, afterBackspace, pagePaste, dragging, dropped },
      shortcuts: { added, toast },
      customize: Object.fromEntries(Object.entries(options).map(([k, v]) => [k, { html: v.html, stored: v.stored, placeholder: v.placeholder, tiles: v.tiles }])), lensNote, closed,
      setup: { ...arrival, hashAfter, glowOff: { bg: glowOff.bg, solid: glowOff.solid } }
    }
    results.ntp = result

    assert.deepEqual(external, [], 'a new tab makes no network requests before typing')
    assert.ok(Math.abs(layout.box.top - layout.expectedPillTop) < 1 && Math.abs(layout.box.left - layout.expectedPillLeft) < 1 && layout.box.height === 52, 'pill where setup draws it')
    assert.equal(layout.boxRadius, '26px', 'the pill is fully round')
    assert.ok(Math.abs(layout.boat.left - 32) < 1 && Math.abs(layout.boat.bottom - 18) < 1, 'boat where setup draws it')
    assert.equal(layout.focused, 'q')
    assert.equal(opened, `${origin}/cmdk.html`)
    assert.equal(addresses.address['helm browser'], null)
    assert.equal(addresses.address['javascript:alert(1)'], null)
    assert.equal(addresses.image['https://example.com/page'], null)
    assert.ok(addresses.image['https://upload.wikimedia.org/a/b/Cat03.jpg'] && addresses.image['https://images.unsplash.com/photo-1'])
    assert.match(searches.google.url, /^https:\/\/www\.google\.com\/search\?q=helm%20paper%20boat$/)
    assert.match(searches.duckduckgo.url, /^https:\/\/duckduckgo\.com\/\?q=helm%20paper%20boat$/)
    assert.match(searches.bing.url, /^https:\/\/www\.bing\.com\/search\?q=helm%20paper%20boat$/)
    assert.match(searches.brave.url, /^https:\/\/search\.brave\.com\/search\?q=helm%20paper%20boat$/)
    assert.ok(searches.default.url && /helm(\+|%20)paper(\+|%20)boat/.test(searches.default.url), `browser default engine searched: ${searches.default.url}`)
    assert.equal(searches.google.placeholder, 'Search Google or type a URL')
    assert.ok(suggestSeen.length >= 1 && suggestSeen.length <= 3, `debounced: ${suggestSeen.length} requests for 8 keystrokes`)
    assert.ok(suggestSeen.every(r => !r.headers.Cookie && !r.headers.cookie), 'suggestions carry no cookies')
    assert.ok(dropdown.rows.some(row => /paper boats origami/.test(row)), `dropdown shows suggestions: ${dropdown.rows}`)
    assert.equal(keyboard.value, 'paper boats origami')
    assert.equal(keyboard.pillOn, true)
    assert.equal(suggestOff.length, 0, 'no suggestion requests when turned off')
    assert.equal(chip.kind, 'file')
    assert.equal(chip.placeholder, 'Add words to your search')
    assert.ok(lensSeen[0], 'Enter sent the image to Lens')
    assert.match(lensSeen[0].url, /^https:\/\/lens\.google\.com\/v3\/upload\?ep=ccm&re=df&s=4&st=\d+&q=poster$/)
    assert.equal(lensSeen[0].method, 'POST')
    assert.match(lensSeen[0].headers['Content-Type'], /^multipart\/form-data; boundary=/)
    assert.equal(urlChip.kind, 'url')
    assert.equal(afterBackspace, '')
    assert.equal(pagePaste.kind, 'file')
    assert.equal(dropped.kind, 'file', 'dropping an image file attaches it')
    assert.equal(dropped.meta, '48 × 32')
    assert.ok(added.includes('https://github.com/tanishqagg-dev/helm'))
    assert.match(toast, /Shortcut removed/)
    assert.equal(options.light.stored.theme, 'light')
    assert.equal(options.light.html.theme, 'light')
    assert.equal(options.ocean.html.glow, 'ocean')
    assert.equal(options.still.html.motion, 'still')
    assert.equal(options.harbor.html.bg, 'solid')
    assert.equal(options.harbor.html.solid, 'harbor')
    assert.equal(options.duckduckgo.placeholder, 'Search DuckDuckGo or type a URL')
    assert.equal(options.glyph.html.logo, 'glyph')
    assert.equal(options.clock.html.clock, 'true')
    assert.equal(options.boat.html.boat, 'false')
    assert.equal(options.rows.html.rows, '2')
    assert.equal(options.reset.stored.bg, 'glow')
    assert.equal(options.reset.stored.engine, 'google')
    assert.equal(lensNote, true)
    assert.deepEqual(closed, { hidden: true, focus: 'customize' })
    assert.equal(arrival.arrival, 'setup')
    assert.equal(arrival.focused, 'q')
    assert.equal(arrival.markAnimations, 0, 'after setup the mark is drawn in place')
    assert.ok(arrival.tileAnimations > 0, 'after setup only the tiles animate in')
    assert.equal(arrival.canvasAnimation, 'none')
    assert.equal(hashAfter, '')
    assert.equal(glowOff.bg, 'solid')
    return result
  }

  // ---------------------------------------------------------------- looks
  // Contrast is measured, not assumed: each look is shot twice, once as is and
  // once with the text made transparent, and every text box is compared with
  // the background behind it (its brightest 5% for light text, darkest 5% for
  // dark text).
  async function measureContrast(page) {
    const boxes = await page.evaluate(() => {
      const out = []
      // Computed colours come back as oklch(); a 1 px canvas turns them into sRGB.
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const srgb = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)] }
      const add = (el, kind, min) => {
        if (!el || !el.getClientRects().length) return
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return
        const color = srgb(getComputedStyle(el).color)
        out.push({ kind, min, color, x: r.left, y: r.top, w: r.width, h: r.height, dpr: devicePixelRatio })
      }
      add(document.querySelector('.wordmark'), 'wordmark', 3)
      document.querySelectorAll('.tile .title').forEach(el => add(el, 'tile label', 4.5))
      if (document.documentElement.dataset.clock === 'true') add(document.querySelector('.clock time'), 'clock', 4.5)
      return out
    })
    const hide = await page.addStyleTag({ content: '.wordmark, .tile .title, .clock * { color: transparent !important; text-shadow: none !important; transition: none !important; }' })
    await delay(250)
    const bare = PNG.sync.read(await page.screenshot())
    await hide.evaluate(el => el.remove())
    return boxes.map(b => {
      const px = []
      for (let y = Math.round(b.y * b.dpr); y < (b.y + b.h) * b.dpr; y += 2) {
        for (let x = Math.round(b.x * b.dpr); x < (b.x + b.w) * b.dpr; x += 2) {
          const i = (y * bare.width + x) * 4
          px.push([bare.data[i], bare.data[i + 1], bare.data[i + 2]])
        }
      }
      const light = lum(b.color) > 0.4
      px.sort((p, q) => lum(p) - lum(q))
      const worst = light ? px[Math.floor(px.length * 0.95)] : px[Math.floor(px.length * 0.05)]
      return { kind: b.kind, min: b.min, ratio: Number(ratio(b.color, worst).toFixed(2)) }
    })
  }

  // Two test photos, drawn here: a washed-out bright beach (needs dark text) and
  // a dusk landscape (light text needs no extra scrim).
  async function makePhotos(dir) {
    await mkdir(dir, { recursive: true })
    const draw = (name, pixel) => {
      const png = new PNG({ width: 1600, height: 1000 })
      for (let y = 0; y < 1000; y++) for (let x = 0; x < 1600; x++) png.data.set([...pixel(x / 1600, y / 1000), 255], (y * 1600 + x) * 4)
      return writeFile(path.join(dir, name), PNG.sync.write(png, { colorType: 2 }))
    }
    await draw('bright.png', (x, y) => {
      if (Math.hypot(x - 0.76, (y - 0.2) * 0.62) < 0.06) return [255, 255, 250]
      if (y < 0.55) return [232 + 20 * y, 240 + 10 * y, 255].map(Math.round)
      const k = (y - 0.55) / 0.45
      return [250 - 10 * k, 238 - 20 * k, 205 - 30 * k].map(Math.round)
    })
    await draw('dusk.png', (x, y) => {
      const ridge = (base, f, a) => y > base + a * Math.sin(x * f)
      if (ridge(0.66, 21, 0.05)) return [20, 24, 40]
      if (ridge(0.56, 13, 0.07)) return [34, 38, 64]
      if (ridge(0.47, 9, 0.08)) return [52, 58, 90]
      return [40 + 180 * y ** 1.5, 60 + 90 * y, 120 + 40 * (1 - y)].map(Math.round)
    })
  }

  async function looksCheck() {
    const photos = path.join(here, 'tmp.nosync', 'photos')
    await makePhotos(photos)
    const looks = [
      ['glow-live-dark', { theme: 'dark' }], ['glow-live-light', { theme: 'light' }], ['glow-still-dark', { theme: 'dark', motion: 'still' }],
      ['ocean-dark', { glow: 'ocean', theme: 'dark' }], ['ocean-light', { glow: 'ocean', theme: 'light' }],
      ['sunset-dark', { glow: 'sunset', theme: 'dark' }], ['sunset-light', { glow: 'sunset', theme: 'light' }],
      ['mono-dark', { glow: 'mono', theme: 'dark' }], ['mono-light', { glow: 'mono', theme: 'light' }],
      ...['ink', 'midnight', 'graphite', 'harbor'].flatMap(solid => [[`solid-${solid}-dark`, { bg: 'solid', solid, theme: 'dark' }], [`solid-${solid}-light`, { bg: 'solid', solid, theme: 'light' }]])
    ]
    const out = {}
    const page = await fresh({ source: 'custom', clock: true })
    for (const [name, settings] of looks) {
      await fresh({ source: 'custom', clock: true, ...settings }, { tab: page })
      await page.evaluate(() => document.activeElement.blur())
      await page.mouse.move(640, 790)
      await delay(1300)
      await page.screenshot({ path: shot(`ntp-v3-bg-${name}.png`) })
      out[name] = await measureContrast(page)
    }
    // Photos go in through the Customize panel's file picker, like a user's.
    for (const [name, file, dim] of [['photo-bright', 'bright.png', 0.2], ['photo-dusk', 'dusk.png', 0.2], ['photo-bright-dim60', 'bright.png', 0.6]]) {
      await fresh({ source: 'custom', clock: true, dim }, { tab: page })
      await page.click('#customize')
      await page.waitForSelector('.panel:not([hidden])')
      await delay(500)
      const input = await page.$('.panel input[type=file]')
      await input.uploadFile(path.join(photos, file))
      await until(() => page.evaluate(() => document.documentElement.dataset.bg === 'photo' && document.getElementById('photo').classList.contains('ready')), 'photo applied', 8000)
      await delay(500)
      if (name === 'photo-dusk') await page.screenshot({ path: shot('ntp-v3-customize-photo.png') })
      await page.keyboard.press('Escape')
      await page.evaluate(() => document.activeElement.blur())
      await delay(900)
      await page.screenshot({ path: shot(`ntp-v3-bg-${name}.png`) })
      out[name] = { tone: await page.evaluate(() => document.documentElement.dataset.tone), checks: await measureContrast(page) }
    }

    // Close-ups and the panel, dark and light.
    for (const theme of ['dark', 'light']) {
      await fresh({ source: 'custom', theme }, { tab: page })
      await page.evaluate(() => document.activeElement.blur())
      await page.mouse.move(640, 790)
      await delay(1200)
      await page.screenshot({ path: shot(`ntp-v3-${theme}.png`) })
      const pill = await page.$eval('.search', el => { const r = el.getBoundingClientRect(); return { x: r.left - 30, y: r.top - 30, width: r.width + 60, height: r.height + 60 } })
      const crop = async (name, clip) => {
        const full = PNG.sync.read(await page.screenshot())
        const dpr = await page.evaluate(() => devicePixelRatio)
        const w = Math.round(clip.width * dpr), hgt = Math.round(clip.height * dpr)
        const outPng = new PNG({ width: w, height: hgt })
        PNG.bitblt(full, outPng, Math.round(clip.x * dpr), Math.round(clip.y * dpr), w, hgt, 0, 0)
        await writeFile(shot(name), PNG.sync.write(outPng))
      }
      await crop(`ntp-v3-ring-idle-${theme}.png`, pill)
      await page.click('#q')
      await delay(1000)
      await crop(`ntp-v3-ring-focus-${theme}.png`, pill)
      const tile = await page.$$eval('.tile', ts => ts.map(t => { const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 } })[1])
      await page.mouse.move(tile.x - 30, tile.y + 20, { steps: 6 })
      await page.mouse.move(tile.x + 16, tile.y - 8, { steps: 10 })
      await delay(700)
      const tilesBox = await page.$eval('#tiles', el => { const r = el.getBoundingClientRect(); return { x: r.left - 20, y: r.top - 20, width: r.width + 40, height: r.height + 40 } })
      await crop(`ntp-v3-tile-hover-${theme}.png`, tilesBox)
      await page.mouse.move(640, 790)
      await page.click('#q')
      await page.keyboard.type('paper bo', { delay: 40 })
      await delay(1200)
      await page.keyboard.press('ArrowDown')
      await delay(500)
      await page.screenshot({ path: shot(`ntp-v3-suggest-${theme}.png`) })
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await paste(page, 'image')
      await delay(1000)
      await crop(`ntp-v3-chip-${theme}.png`, pill)
      await page.evaluate(() => document.querySelector('#attach .remove')?.click())
      await delay(300)
      await page.click('#customize')
      await delay(1200)
      await page.screenshot({ path: shot(`ntp-v3-customize-${theme}.png`) })
      await page.keyboard.press('Escape')
    }
    await page.close()
    results.ntpLooks = out
    const failures = Object.entries(out).flatMap(([name, value]) => (Array.isArray(value) ? value : value.checks)
      .filter(check => check.ratio < check.min).map(check => `${name}: ${check.kind} ${check.ratio} < ${check.min}`))
    assert.deepEqual(failures, [], 'text keeps its contrast on every background')
    return out
  }

  // ---------------------------------------------------------------- motion
  async function motionCheck() {
    const page = await fresh({ source: 'custom' })
    await page.mouse.move(640, 790)
    await delay(1400)
    const cdp = await page.createCDPSession()
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
    // rAF frame-time sampler; a generation counter keeps old loops from counting twice.
    const start = () => page.evaluate(() => {
      const gen = (window.__gen = (window.__gen || 0) + 1)
      window.__f = []
      let last = 0
      const tick = t => { if (gen !== window.__gen) return; if (last) window.__f.push(t - last); last = t; requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    })
    const stop = () => page.evaluate(() => { window.__gen++; return window.__f })
    const segments = {}
    async function segment(name, act) {
      const m0 = await metrics()
      await start()
      const t0 = Date.now()
      await act()
      const deltas = await stop()
      const m1 = await metrics()
      const sorted = [...deltas].sort((a, b) => a - b)
      const q = p => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]
      segments[name] = {
        seconds: +((Date.now() - t0) / 1000).toFixed(2), frames: deltas.length, fps: +(deltas.length / ((Date.now() - t0) / 1000)).toFixed(1),
        medianMs: +q(0.5).toFixed(1), p95Ms: +q(0.95).toFixed(1), maxMs: +sorted.at(-1).toFixed(1),
        over20ms: deltas.filter(d => d > 20).length, over33ms: deltas.filter(d => d > 33.4).length,
        mainThreadMs: { script: +((m1.ScriptDuration - m0.ScriptDuration) * 1000).toFixed(1), style: +((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000).toFixed(1), layout: +((m1.LayoutDuration - m0.LayoutDuration) * 1000).toFixed(1) }
      }
    }
    await page.evaluate(() => document.activeElement.blur())
    await segment('idle: glow, ring, breathing mark', () => delay(2000))
    const tiles = await page.$$eval('.tile', ts => ts.map(t => { const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 34 } }))
    await segment('magnetic hover across tiles', async () => {
      for (const t of tiles.slice(0, 5)) { await page.mouse.move(t.x - 20, t.y + 8, { steps: 6 }); await page.mouse.move(t.x + 20, t.y - 8, { steps: 8 }) }
      await page.mouse.move(640, 790, { steps: 10 })
    })
    await segment('hover the mark (sail flutter)', async () => {
      const m = await page.$eval('.mark', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
      await page.mouse.move(m.x, m.y, { steps: 8 })
      await delay(1000)
      await page.mouse.move(640, 790, { steps: 6 })
    })
    await segment('focus and type (ring surges, caret glint)', async () => { await page.click('#q'); await page.keyboard.type('paper boats and harbors', { delay: 55 }); await delay(400) })
    await segment('suggestions: highlight pill on arrow keys', async () => {
      for (let i = 0; i < 6; i++) { await page.keyboard.press('ArrowDown'); await delay(110) }
      for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowUp'); await delay(110) }
      await delay(300)
    })
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await segment('paste an image (chip pop, ring sweep)', async () => { await paste(page, 'image'); await delay(1400) })
    await page.evaluate(() => document.querySelector('#attach .remove')?.click())
    await delay(300)
    await segment('open Customize (spring from the pencil)', async () => { await page.click('#customize'); await delay(1100) })
    await segment('crossfade backgrounds: glow, ocean, solid, glow', async () => {
      await page.click('label[for="cz-bg-glow-ocean"]'); await delay(700)
      await page.click('label[for="cz-bg-solid-midnight"]'); await delay(700)
      await page.click('label[for="cz-bg-glow-helm"]'); await delay(700)
    })
    await segment('close Customize', async () => { await page.keyboard.press('Escape'); await delay(700) })
    await cdp.detach()

    // Reduced motion: the ring stands still, the mark doesn't move in, still a crossfade.
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.goto('about:blank')
    await page.goto('chrome://newtab/', { waitUntil: 'load' })
    await delay(900)
    const reduced = await page.evaluate(() => ({
      ringAnimations: [...document.querySelectorAll('.ring-wrap *')].reduce((n, el) => n + el.getAnimations().filter(a => a.playState === 'running').length, 0),
      markAnimations: document.querySelector('.mark .sail').getAnimations().length,
      glowFrames: window.helmGlow?.frames
    }))
    await delay(1000)
    reduced.glowFramesAfter1s = await page.evaluate(() => window.helmGlow?.frames)
    await page.screenshot({ path: shot('ntp-v3-reduced-motion.png') })
    await page.emulateMediaFeatures([])
    await page.close()
    const longFrames = Object.entries(segments).filter(([, s]) => s.over20ms).map(([name, s]) => `${name}: ${s.over20ms}`)
    results.motion = { segments, longFrames, reduced }
    assert.deepEqual(longFrames, [], 'no frames over 20 ms while interacting')
    assert.equal(reduced.ringAnimations, 0, 'reduced motion: the ring is still')
    assert.equal(reduced.markAnimations, 0)
    assert.equal(reduced.glowFramesAfter1s, reduced.glowFrames, 'reduced motion: one still glow frame')
    return results.motion
  }

  return { ntp: ntpCheck, ntplooks: looksCheck, motion: motionCheck }
}
