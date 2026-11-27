// Launches a throwaway Helium with Helm Core loaded and serves the fixture pages.
// Each run gets its own --user-data-dir under test/tmp.nosync/ (the .nosync
// suffix keeps iCloud from uploading browser profiles). Only the process this
// file starts is ever signalled, and its profile is deleted on close.
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const here = fileURLToPath(new URL('.', import.meta.url))
export const extensionPath = path.resolve(here, '../helm-core')
const executable = '/Applications/Helium.app/Contents/MacOS/Helium'
export const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

export async function until(check, description, timeout = 12_000, interval = 100) {
  const deadline = Date.now() + timeout
  let lastError
  do {
    try {
      const found = await check()
      if (found) return found
    } catch (error) { lastError = error }
    await delay(interval)
  } while (Date.now() < deadline)
  throw new Error(`Timed out: ${description}${lastError ? ` (${lastError.message})` : ''}`)
}

function listen(server, host = '127.0.0.1') {
  return new Promise(resolve => server.listen(0, host, () => resolve(server.address().port)))
}

function fixtureServer() {
  return createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://fixture')
      if (!/^\/[a-z0-9-]+\.html$/.test(pathname)) throw new Error('No fixture')
      const html = await readFile(path.join(here, 'pages', pathname.slice(1)))
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(html)
    } catch {
      response.writeHead(404).end()
    }
  })
}

export async function session({ extraArgs = [], windowSize = '720,900' } = {}) {
  const tmp = path.join(here, 'tmp.nosync')
  const artifacts = path.join(here, 'artifacts')
  await mkdir(tmp, { recursive: true })
  await mkdir(artifacts, { recursive: true })
  const profile = await mkdtemp(path.join(tmp, 'profile-'))
  const downloads = path.join(profile, 'downloads')
  await mkdir(downloads)
  // Keep downloads inside the throwaway profile, never in ~/Downloads.
  await mkdir(path.join(profile, 'Default'))
  await writeFile(path.join(profile, 'Default', 'Preferences'), JSON.stringify({
    download: { default_directory: downloads, prompt_for_download: false, directory_upgrade: true },
    savefile: { default_directory: downloads }
  }))

  const fixture = fixtureServer()
  const port = await listen(fixture)
  const origin = `http://127.0.0.1:${port}`
  // Same server, different origin: used for cross-origin iframe checks.
  const otherOrigin = `http://localhost:${port}`

  const debugPort = 9300 + Math.floor(Math.random() * 500)
  let browser
  let pid
  const alive = () => {
    try { process.kill(pid, 0); return true } catch { return false }
  }
  const cleanup = async () => {
    try { await browser?.close() } catch {}
    for (let i = 0; pid && alive() && i < 30; i++) await delay(100)
    if (pid && alive()) process.kill(pid, 'SIGKILL')
    // Helpers carry the profile path in their command line, so this only
    // matches processes started for this run.
    try { execFileSync('/usr/bin/pkill', ['-f', profile]) } catch {}
    fixture.close()
    for (let i = 0; i < 5; i++) {
      await delay(300)
      try {
        await rm(profile, { recursive: true, force: true })
        break
      } catch {}
    }
  }

  try {
    browser = await puppeteer.launch({
      executablePath: executable,
      headless: false,
      pipe: true,
      ignoreDefaultArgs: true,
      defaultViewport: null,
      protocolTimeout: 120_000,
      args: [
        `--user-data-dir=${profile}`,
        `--load-extension=${extensionPath}`,
        '--remote-debugging-pipe',
        `--remote-debugging-port=${debugPort}`,
        '--enable-unsafe-extension-debugging',
        '--no-first-run',
        '--no-default-browser-check',
        '--force-color-profile=srgb',
        '--autoplay-policy=no-user-gesture-required',
        `--window-size=${windowSize}`,
        ...extraArgs,
        'about:blank'
      ]
    })
    pid = browser.process()?.pid

    const isWorker = target => target.type() === 'service_worker' && target.url().endsWith('/worker.js')
      && target.url().startsWith('chrome-extension://')
    let loadMethod = '--load-extension'
    let workerTarget = await browser.waitForTarget(isWorker, { timeout: 5000 }).catch(() => null)
    let extensionId
    if (workerTarget) {
      extensionId = new URL(workerTarget.url()).hostname
    } else {
      loadMethod = 'Extensions.loadUnpacked'
      extensionId = await browser.installExtension(extensionPath)
      workerTarget = await browser.waitForTarget(isWorker, { timeout: 8000 })
    }
    const workerUrl = workerTarget.url()

    // Attach once and keep the session: an attached DevTools session keeps the
    // worker alive between checks so evaluate() always has a target.
    let workerHandle = await workerTarget.worker()
    const worker = async () => {
      try {
        await workerHandle.evaluate(() => 1)
        return workerHandle
      } catch {
        const target = await browser.waitForTarget(item => item.url() === workerUrl, { timeout: 8000 })
        workerHandle = await target.worker()
        return workerHandle
      }
    }

    const root = await browser.target().createCDPSession()
    // Downloads land in the profile via its Preferences file. Browser.setDownloadBehavior
    // is not used: it swaps in DevTools' download delegate, which ignores the filename
    // chrome.downloads asks for and names files by GUID.
    const version = await browser.version()
    const extensions = await browser.extensions()
    const extension = extensions.get(extensionId)

    return {
      browser, worker, workerUrl, extensionId, extension, root, origin, otherOrigin, downloads,
      artifacts, profile, pid, debugPort, version, loadMethod, close: cleanup
    }
  } catch (error) {
    await cleanup()
    throw error
  }
}

// Posts a real Cmd+Shift+<key> to the Helium process this run started. Quartz
// delivers it to that PID only, so the user's own Helium never sees it.
export function nativeShortcut(pid, key) {
  const codes = { S: 1, H: 4, P: 35 }
  return execFileSync('/usr/bin/osascript', ['-l', 'JavaScript', '-e', `
    ObjC.import('CoreGraphics')
    ObjC.import('AppKit')
    const app = $.NSRunningApplication.runningApplicationWithProcessIdentifier(${pid})
    app.activateWithOptions(3)
    delay(0.4)
    const source = $.CGEventSourceCreate(1)
    for (const down of [true, false]) {
      const event = $.CGEventCreateKeyboardEvent(source, ${codes[key]}, down)
      $.CGEventSetFlags(event, 0x120000)
      $.CGEventPostToPid(${pid}, event)
      delay(0.05)
    }
    'frontmost:' + app.active
  `], { encoding: 'utf8' }).trim()
}
