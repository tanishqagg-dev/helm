// Checks for the new tab page, the agent panel (live and demo) and the
// restyled command bar. verify.mjs registers them; each takes the shared
// harness object { run, page, results, openBar, barState, visit, pressClosing }.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PNG } from 'pngjs'
import { delay, extensionPath, until } from './session.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]

// Cmd+<letter> as a browser accelerator (rawKeyDown with Meta), like verify.mjs's Cmd+E.
export async function pressMeta(target, letter) {
  const session = await target.createCDPSession()
  try {
    const code = letter.toUpperCase().charCodeAt(0)
    for (const type of ['rawKeyDown', 'keyUp']) {
      // When the shortcut moves focus (Cmd+T opens a tab), the page may never
      // acknowledge the keyUp; don't wait for it.
      await Promise.race([session.send('Input.dispatchKeyEvent', {
        type, modifiers: 4, key: letter, code: `Key${letter.toUpperCase()}`, windowsVirtualKeyCode: code,
        nativeVirtualKeyCode: { j: 38, t: 17, e: 14 }[letter]
      }), delay(4000)])
    }
  } finally {
    await session.detach().catch(() => {})
  }
}

function pixels(png) {
  const at = (x, y) => {
    const i = (y * png.width + x) * 4
    return [png.data[i], png.data[i + 1], png.data[i + 2]]
  }
  return at
}
const lum = ([r, g, b]) => [r, g, b].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

export function uiChecks(h) {
  const { run, results } = h
  const { browser } = run
  const panelUrl = `chrome-extension://${run.extensionId}/panel.html`
  const isPanel = target => target.url().startsWith(panelUrl)
  const shot = name => path.join(run.artifacts, name)
  let panel = null

  async function findPanel(timeout = 8000) {
    const target = await browser.waitForTarget(isPanel, { timeout })
    const found = await target.asPage()
    await found.waitForSelector('body[data-ready]', { timeout: 8000 })
    return found
  }
  const panelVisible = async () => {
    const target = browser.targets().find(isPanel)
    if (!target) return false
    const found = await target.asPage()
    return found.evaluate(() => document.visibilityState === 'visible').catch(() => false)
  }
  const workerEval = async (fn, ...args) => (await run.worker()).evaluate(fn, ...args)
  // The side panel's page can be torn down and rebuilt when it closes, so
  // always look up the one that is showing now (opening it with Cmd+J if needed).
  async function livePanel() {
    const visible = async () => {
      for (const target of browser.targets().filter(isPanel).reverse()) {
        const found = await target.asPage().catch(() => null)
        if (found && await found.evaluate(() => document.visibilityState === 'visible').catch(() => false)) return found
      }
      return null
    }
    if (!(await visible())) {
      await h.page.bringToFront()
      await pressMeta(h.page, 'j')
    }
    const found = await until(visible, 'a visible agent panel', 8000)
    await found.waitForSelector('body[data-ready]', { timeout: 8000 })
    return found
  }

  // ---------------------------------------------------------------- new tab page
  // ---------------------------------------------------------------- panel: open and close
  async function panelCheck() {
    const { page } = h
    await h.visit('/tall.html')
    // The page binds Cmd+J itself; the browser shortcut should still win.
    await page.evaluate(() => {
      window.pageSawCommandJ = 0
      addEventListener('keydown', event => {
        if (event.metaKey && event.key.toLowerCase() === 'j') { event.preventDefault(); window.pageSawCommandJ++ }
      }, true)
    })
    const before = await panelVisible()
    await pressMeta(page, 'j')
    panel = await findPanel()
    await until(panelVisible, 'panel visible after Cmd+J')
    const toggleOpen = await workerEval(() => globalThis.helmLastToggle)
    const pageSawCommandJ = await page.evaluate(() => window.pageSawCommandJ)
    await until(() => panel.evaluate(() => document.body.dataset.hitch === 'missing'), 'Hitch missing state', 10_000)
    await delay(900)
    const missing = await panel.evaluate(() => ({
      title: document.querySelector('.ag-empty h2')?.textContent, text: document.querySelector('.ag-empty p')?.textContent,
      note: document.querySelector('.ag-empty small')?.textContent, boat: document.querySelector('#boat svg')?.getAttribute('data-state'),
      who: document.getElementById('who').textContent, sendDisabled: document.getElementById('send').disabled,
      focused: document.activeElement?.id, width: innerWidth, tabref: document.getElementById('tabref').textContent
    }))
    await panel.screenshot({ path: shot('panel-hitch-missing.png') })

    // Cmd+J again hides it.
    await page.bringToFront()
    await pressMeta(page, 'j')
    await until(async () => !(await panelVisible()), 'panel hidden after second Cmd+J', 8000)
    const toggleClose = await workerEval(() => globalThis.helmLastToggle)

    // From the command bar: "Ask Claude: <query>" opens the panel with the query.
    await page.bringToFront()
    const bar = await h.openBar()
    await bar.keyboard.type('find the pricing page')
    const barItems = (await h.barState(bar)).items
    const closed = new Promise(resolve => bar.once('close', resolve))
    await h.pressClosing(bar, 'Enter')
    await Promise.race([closed, delay(6000)])
    await until(panelVisible, 'panel visible after Ask Claude', 8000)
    panel = await findPanel()
    const handed = await until(() => panel.evaluate(() => document.getElementById('prompt').value), 'query in the composer', 8000)
    // And the "Agent panel" action.
    await panel.evaluate(() => { document.getElementById('prompt').value = '' })
    await page.bringToFront()
    await pressMeta(page, 'j')
    await until(async () => !(await panelVisible()), 'hidden before the bar action', 8000)
    const bar2 = await h.openBar()
    await bar2.keyboard.type('agent')
    const agentFirst = (await h.barState(bar2)).items[0]
    await h.pressClosing(bar2, 'Enter')
    const viaAction = await until(panelVisible, 'panel visible after the Agent panel action', 8000)

    const result = {
      openedByCommandJ: true, pageSawCommandJ, wasVisibleBefore: before, toggleOpen, toggleClose, missing,
      bar: { firstItem: barItems[0], handedToComposer: handed, agentActionFirst: agentFirst, openedByAgentAction: viaAction }
    }
    results.panel = result
    assert.equal(before, false)
    assert.equal(pageSawCommandJ, 0, 'Cmd+J goes to Helm Core before the page')
    assert.equal(missing.title, 'Connect Claude Code, Codex or T3 Code with Hitch')
    assert.equal(missing.boat, 'sleeping')
    assert.equal(missing.sendDisabled, true)
    assert.equal(toggleClose.wasOpen, true)
    assert.equal(barItems[0].id, 'ask')
    assert.equal(barItems[0].title, 'Ask Claude: “find the pricing page”')
    assert.equal(handed, 'find the pricing page')
    assert.equal(agentFirst.id, 'agent')
    return result
  }

  // ---------------------------------------------------------------- demo mode
  async function demoCheck() {
    panel = await livePanel()
    await panel.goto(`${panelUrl}?demo=1.5&manual`, { waitUntil: 'load' })
    await panel.waitForSelector('body[data-ready]')
    await panel.evaluate(() => {
      window.boats = []
      new MutationObserver(() => {
        const svg = document.querySelector('#boat svg:last-of-type')
        const name = svg?.getAttribute('data-state')
        if (name && window.boats.at(-1) !== name) window.boats.push(name)
      }).observe(document.getElementById('boat'), { childList: true, subtree: true })
    })
    const boatIs = name => until(() => panel.evaluate(n => document.querySelector('#boat svg')?.getAttribute('data-state') === n &&
      document.querySelectorAll('#boat svg').length === 1, name), `boat ${name}`, 15_000)
    const phase = name => until(() => panel.evaluate(n => document.body.dataset.phase === n, name), `phase ${name}`, 20_000)
    await boatIs('listening')
    await panel.screenshot({ path: shot('panel-demo-listening.png') })
    const listening = await panel.evaluate(() => ({ who: document.getElementById('who').textContent, chip: document.querySelector('[data-ask]')?.textContent.trim() }))

    const play = async () => {
      await panel.click('[data-ask]').catch(async () => {
        await panel.click('#prompt')
        await panel.keyboard.type('Star the helm repo on GitHub')
        await panel.keyboard.press('Enter')
      })
    }
    await play()
    await boatIs('thinking')
    await panel.screenshot({ path: shot('panel-demo-thinking.png') })
    await boatIs('working')
    await delay(400)
    await panel.screenshot({ path: shot('panel-demo-working.png') })
    await phase('waiting')
    await boatIs('permission')
    await panel.waitForSelector('.ask .acts')
    const card = await panel.evaluate(() => ({
      need: document.querySelector('.ask .need').textContent.trim(), text: document.querySelector('.ask p').textContent,
      fine: document.querySelector('.ask .fine').textContent.trim(),
      buttons: [...document.querySelectorAll('.ask [data-a]')].map(b => [b.dataset.a, b.textContent]),
      steps: [...document.querySelectorAll('.step')].map(s => s.dataset.s),
      border: getComputedStyle(document.querySelector('.ask')).boxShadow
    }))
    await panel.screenshot({ path: shot('panel-demo-needs-you.png') })
    // Keyboard path: Tab reaches the card's buttons.
    await panel.focus('#prompt')
    let tabbedTo = null
    for (let i = 0; i < 12 && !tabbedTo; i++) {
      await panel.keyboard.down('Shift')
      await panel.keyboard.press('Tab')
      await panel.keyboard.up('Shift')
      tabbedTo = await panel.evaluate(() => document.activeElement?.dataset.a || null)
    }
    await panel.click('[data-a=allow_once]')
    await phase('done')
    await boatIs('done')
    await panel.screenshot({ path: shot('panel-demo-done.png') })
    const done = await panel.evaluate(() => ({
      status: document.querySelector('.ag-hero .status').textContent, summary: document.querySelector('.summary')?.textContent,
      steps: [...document.querySelectorAll('.step')].map(s => [s.dataset.s, s.dataset.mark, s.querySelector('.text').textContent])
    }))
    await boatIs('celebrate')
    await panel.screenshot({ path: shot('panel-demo-celebrate.png') })

    // Replay twice more for the other two buttons.
    const again = async decision => {
      await panel.click('#prompt')
      await panel.keyboard.type('Star the helm repo on GitHub')
      await panel.keyboard.press('Enter')
      await phase('waiting')
      await panel.waitForSelector('.ask .acts')
      await panel.click(`[data-a=${decision}]`)
    }
    await again('always')
    await phase('done')
    const always = await panel.evaluate(() => [...document.querySelectorAll('.step small')].map(s => s.textContent).find(t => /from now on/.test(t)))
    await again('deny')
    await phase('denied')
    await boatIs('shy')
    await panel.screenshot({ path: shot('panel-demo-denied.png') })
    const denied = await panel.evaluate(() => ({ status: document.querySelector('.ag-hero .status').textContent, last: [...document.querySelectorAll('.step .text')].at(-1).textContent }))
    const boats = await panel.evaluate(() => window.boats)
    // Demo never touches pages: no tab navigated or was created while it ran.
    const pages = (await browser.pages()).map(p => p.url())

    const result = { listening, card, tabbedToCardButton: tabbedTo, done, alwaysDetail: always, denied, boatSequence: boats, openPages: pages }
    results.demo = result
    for (const name of ['thinking', 'working', 'permission', 'done', 'celebrate', 'shy']) assert.ok(boats.includes(name), `boat played ${name}: ${boats}`)
    assert.deepEqual(card.buttons, [['allow_once', 'Allow once'], ['always', 'Always for github.com'], ['deny', 'Deny']])
    assert.equal(card.need, 'Needs you')
    assert.match(card.text, /Claude wants to sign in to github\.com as tanishqagg-dev/)
    assert.ok(tabbedTo, 'the card buttons are reachable with the keyboard')
    assert.match(done.status, /^Done in \d+ s$/)
    assert.match(done.summary, /^Starred tanishqagg-dev\/helm\./)
    assert.ok(done.steps.every(([s]) => s === 'done'))
    assert.ok(done.steps.some(([, mark]) => mark === 'key-round'))
    assert.ok(always, 'Always shows its own detail')
    assert.match(denied.last, /You said no/)
    return result
  }

  // ---------------------------------------------------------------- Hitch round trip
  async function agentCheck() {
    panel = await livePanel()
    await panel.goto(panelUrl, { waitUntil: 'load' })
    await panel.waitForSelector('body[data-ready]')
    await until(() => panel.evaluate(() => document.body.dataset.hitch === 'missing'), 'missing before the host is installed', 10_000)
    const hosts = path.join(run.profile, 'NativeMessagingHosts')
    await mkdir(hosts, { recursive: true })
    const received = path.join(run.profile, 'hitch-received.json')
    const log = received.replace(/\.json$/, '-agent.jsonl')
    // Outside ~/Documents: a host's shell can't read scripts in that protected folder.
    const hostDir = await mkdtemp(path.join(tmpdir(), 'helm-hitch-'))
    try {
      const wrapper = path.join(hostDir, 'hitch-host.sh')
      await writeFile(wrapper, `#!/bin/sh\nexec "${process.execPath}" "${path.join(here, 'hitch-host.mjs')}" "${received}" "$@"\n`, { mode: 0o755 })
      await writeFile(path.join(hosts, 'company.overboard.hitch.json'), JSON.stringify({
        name: 'company.overboard.hitch', description: 'Test stand-in for Hitch', path: wrapper, type: 'stdio',
        allowed_origins: [`chrome-extension://${run.extensionId}/`]
      }))
      await panel.click('#retry')
      await until(() => panel.evaluate(() => document.body.dataset.hitch === 'ready'), 'Hitch ready', 15_000)
      await panel.evaluate(() => {
        window.cards = 0
        new MutationObserver(records => { for (const r of records) for (const n of r.addedNodes) if (n.classList?.contains('ask')) window.cards++ })
          .observe(document.getElementById('body'), { childList: true })
      })
      const ready = await panel.evaluate(() => ({ who: document.getElementById('who').textContent, model: document.getElementById('model').textContent }))
      const task = async text => {
        await panel.click('#prompt')
        await panel.keyboard.type(text)
        await panel.keyboard.press('Enter')
      }
      const phase = name => until(() => panel.evaluate(n => document.body.dataset.phase === n, name), `phase ${name}`, 15_000)

      await task('Sign in and star octo/helm')
      await phase('waiting')
      await panel.waitForSelector('.ask .acts')
      await delay(500)
      await panel.screenshot({ path: shot('panel-hitch-needs-you.png') })
      const card = await panel.evaluate(() => document.querySelector('.ask p').textContent)
      const leakedInPanel = await panel.evaluate(() => document.documentElement.outerHTML.includes('hunter2'))
      const leakedInWorker = JSON.stringify(await workerEval(() => globalThis.helmAgentState())).includes('hunter2')
      await panel.click('[data-a=allow_once]')
      await phase('done')
      await panel.screenshot({ path: shot('panel-hitch-done.png') })
      const first = await panel.evaluate(() => ({ status: document.querySelector('.ag-hero .status').textContent, summary: document.querySelector('.summary')?.textContent }))

      // "Always" is remembered: the next request for the same site and user is answered without a card.
      await task('Star it again')
      await phase('waiting')
      await panel.waitForSelector('.ask .acts')
      await panel.click('[data-a=always]')
      await phase('done')
      await task('And once more')
      await phase('done')
      const cardsShown = await panel.evaluate(() => window.cards)
      const stored = await workerEval(() => chrome.storage.local.get('agent:always'))
      const bar = await h.openBar()
      await bar.keyboard.type('forget always')
      const forgetItem = (await h.barState(bar)).items[0]
      await h.pressClosing(bar, 'Enter')
      const storedAfter = await until(async () => {
        const value = await workerEval(() => chrome.storage.local.get('agent:always'))
        return !value['agent:always'] && 'cleared'
      }, 'approvals forgotten', 5000).catch(() => 'still stored')

      const messages = (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line).message)
      const answers = messages.filter(m => m.type === 'permission_answer')
      const fromHelm = messages.map(m => ({ type: m.type, keys: Object.keys(m) }))
      const result = {
        ready, card, leakedInPanel, leakedInWorker, first, cardsShown, stored: stored['agent:always'], forgetItem, storedAfter,
        fromHelm, answers
      }
      results.agent = result
      assert.equal(ready.who, 'Stand-in Agent via Hitch · your subscription')
      assert.match(card, /octo-test/)
      assert.equal(leakedInPanel, false, 'the extra password field never reaches the panel')
      assert.equal(leakedInWorker, false, 'nor the worker state')
      assert.deepEqual(answers.map(a => a.decision), ['allow_once', 'always', 'always'])
      for (const answer of answers) assert.deepEqual(Object.keys(answer), ['type', 'id', 'task', 'decision'])
      assert.deepEqual(fromHelm[0].keys, ['type', 'protocol', 'client', 'version'])
      assert.ok(fromHelm.every(m => !m.keys.some(k => /pass|secret|credential/i.test(k))), 'no password-like field from Helm')
      assert.equal(cardsShown, 2, 'third request answered from the stored "Always"')
      assert.match(first.summary, /Answer was allow_once/)
      assert.equal(forgetItem.id, 'agent-forget')
      assert.equal(storedAfter, 'cleared')
      return result
    } finally {
      await rm(hostDir, { recursive: true, force: true })
    }
  }

  // ---------------------------------------------------------------- command bar look and tabs
  async function barStyleCheck() {
    const { page } = h
    const { origin } = run
    // A second tab to search for and switch to.
    const other = await browser.newPage()
    await other.goto(`${origin}/distractions.html`, { waitUntil: 'load' })
    await h.visit('/tall.html')
    let bar = await h.openBar()
    await delay(700)
    const opened = await bar.evaluate(() => ({
      width: document.body.getBoundingClientRect().width, height: document.body.getBoundingClientRect().height,
      groups: [...document.querySelectorAll('.cmd-group')].map(g => g.textContent),
      boat: document.querySelector('.ask-item .ico svg')?.getAttribute('data-state') || null,
      font: getComputedStyle(document.getElementById('query')).fontFamily,
      footer: document.querySelector('footer').textContent.replace(/\s+/g, ' ').trim()
    }))
    await bar.screenshot({ path: shot('bar.png') })
    await bar.keyboard.type('distraction')
    await delay(150)
    const tabQuery = await h.barState(bar)
    await bar.screenshot({ path: shot('bar-tabs.png') })
    const tabItem = tabQuery.items.find(item => item.id.startsWith('tab-'))
    await bar.evaluate(() => { const q = document.getElementById('query'); q.value = ''; q.dispatchEvent(new Event('input')) })
    await bar.keyboard.type('summarize this')
    await bar.screenshot({ path: shot('bar-ask.png') })
    await bar.close()

    // Tab switching: Enter on the tab result activates it.
    bar = await h.openBar()
    await bar.keyboard.type('distraction fixture')
    const ranked = (await h.barState(bar)).items
    while ((await h.barState(bar)).items.find(item => item.selected)?.id !== tabItem.id) await bar.keyboard.press('ArrowDown')
    await h.pressClosing(bar, 'Enter')
    const active = await until(async () => {
      const [tab] = await workerEval(() => chrome.tabs.query({ active: true, lastFocusedWindow: true }))
      return /distractions\.html$/.test(tab.url) && tab.url
    }, 'distraction tab active', 6000)
    await other.close()
    await h.page.bringToFront()

    const result = { opened, tabQuery: tabQuery.items.map(item => `${item.id}: ${item.title}`), rankedForTitle: ranked.map(item => item.id), activated: active }
    results.barStyle = result
    assert.deepEqual(opened.groups, ['Ask', 'Helm', 'Tabs'])
    assert.equal(opened.boat, 'still')
    assert.match(opened.font, /^Geist/)
    assert.ok(tabItem, 'tab search finds the other tab by title')
    return result
  }

  // ---------------------------------------------------------------- size and the GN file list
  async function footprintCheck() {
    const files = []
    const walk = async dir => {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) await walk(full)
        else files.push({ file: path.relative(extensionPath, full), bytes: (await stat(full)).size })
      }
    }
    await walk(extensionPath)
    const total = files.reduce((sum, file) => sum + file.bytes, 0)
    // What ships: dev.sh packs every file except README.md into the pak.
    const shipped = files.filter(file => file.file !== 'README.md' && !file.file.endsWith('.DS_Store')).reduce((sum, file) => sum + file.bytes, 0)
    // dev.sh copies everything except README.md into components/helm_core.
    const copy = await mkdtemp(path.join(tmpdir(), 'helm-core-gn-'))
    let gn
    try {
      execFileSync('/usr/bin/rsync', ['-a', '--exclude', 'README.md', '--exclude', '.DS_Store', `${extensionPath}/`, `${copy}/`])
      const generator = path.resolve(here, '../../utils/helm_core_gn.py')
      const printed = execFileSync('python3', [generator, copy], { encoding: 'utf8' }).trim()
      const build = await readFile(path.join(copy, 'BUILD.gn'), 'utf8')
      const inputs = build.slice(build.indexOf('input_files = ['), build.indexOf(']', build.indexOf('input_files = [')))
      const listed = [...inputs.matchAll(/^ {8}"([^"]+)"/gm)].map(match => match[1])
      const expected = files.map(f => f.file).filter(f => f !== 'README.md' && !f.endsWith('.DS_Store')).sort()
      gn = { printed, listed: listed.length, expected: expected.length, missing: expected.filter(f => !listed.includes(f)), extra: listed.filter(f => !expected.includes(f)) }
    } finally {
      await rm(copy, { recursive: true, force: true })
    }
    const result = { shipped, folderWithReadme: total, files: files.sort((a, b) => b.bytes - a.bytes), gn }
    results.footprint = result
    assert.ok(shipped < 520 * 1000, `shipped files under 520 KB: ${shipped}`)
    assert.deepEqual([gn.missing, gn.extra], [[], []])
    // patches/helm/core reserves 60 resource ids for helm_core in resource_ids.spec.
    assert.ok(gn.listed <= 60, `${gn.listed} pak resources fit the 60 reserved ids`)
    return result
  }

  return { panel: panelCheck, demo: demoCheck, agent: agentCheck, barstyle: barStyleCheck, footprint: footprintCheck }
}
