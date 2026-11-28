// Opt-in, needs the network: proves a pasted image really opens Google Lens
// results. It talks to Google for real, so it is not part of verify.mjs.
//
//   node lens-live.mjs            image only
//   node lens-live.mjs "a poster" image plus words (multisearch)
//
// How: a throwaway Helium profile under tmp.nosync/ with Helm Core loaded and
// a DevTools port (no pipe). The profile first visits google.com once, like
// any new browser would, so Google sets its usual cookies; a fresh cookie-less
// profile gets Google's "unusual traffic" page for every search, Lens or not.
// The script pastes a generated 320 x 200 image into the new tab's box with a
// synthetic paste event (the real clipboard is never touched), schedules the
// Enter, then disconnects DevTools completely while the page talks to Google,
// and reconnects afterwards to read the final URL and title and take a
// screenshot (artifacts/ntp-v3-lens-result.png). Only the PID it started is
// signalled; the profile is deleted at the end.
import { execFileSync, spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { delay, extensionPath } from './session.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const words = process.argv[2] || ''
const tmp = path.join(here, 'tmp.nosync')
await mkdir(tmp, { recursive: true })
const profile = await mkdtemp(path.join(tmp, 'profile-'))
const port = 9700 + Math.floor(Math.random() * 200)
const child = spawn('/Applications/Helium.app/Contents/MacOS/Helium', [
  `--user-data-dir=${profile}`, `--load-extension=${extensionPath}`, `--remote-debugging-port=${port}`,
  '--disable-blink-features=AutomationControlled', '--no-first-run', '--no-default-browser-check', '--window-size=1280,860', 'about:blank'
], { stdio: 'ignore' })
const browserURL = `http://127.0.0.1:${port}`
const connect = async () => {
  for (let i = 0; i < 60; i++) {
    const browser = await puppeteer.connect({ browserURL, defaultViewport: null }).catch(() => null)
    if (browser) return browser
    await delay(200)
  }
  throw new Error('Helium did not start')
}
const result = { words }
try {
  // 1. Visit google.com once, detached, so the profile has Google's normal cookies.
  let browser = await connect()
  let page = (await browser.pages())[0]
  await page.evaluate(() => setTimeout(() => location.assign('https://www.google.com/'), 200)).catch(() => {})
  browser.disconnect()
  await delay(7000)

  // 2. The new tab page, a pasted image, Enter scheduled for after we leave.
  browser = await connect()
  page = await browser.newPage()
  const targetId = page.target()._targetId
  await page.goto('chrome://newtab/', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('body[data-ready]', { timeout: 15000 })
  await page.evaluate(async words => {
    const c = new OffscreenCanvas(320, 200), g = c.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 320, 0)
    grad.addColorStop(0, '#ff2d3a'); grad.addColorStop(0.5, '#ffb020'); grad.addColorStop(1, '#1f4bff')
    g.fillStyle = grad; g.fillRect(0, 0, 320, 200); g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 100, 60, 0, 7); g.fill()
    const data = new DataTransfer()
    data.items.add(new File([await c.convertToBlob({ type: 'image/png' })], 'image.png', { type: 'image/png' }))
    const input = document.getElementById('q')
    input.focus()
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    await new Promise(resolve => setTimeout(resolve, 600))
    if (words) input.value = words
    setTimeout(() => document.getElementById('search').requestSubmit(), 2000)
  }, words)
  result.chip = await page.evaluate(() => document.body.dataset.attachment)
  browser.disconnect()
  await delay(16000)

  // 3. Back in: where did it land?
  browser = await connect()
  const target = browser.targets().find(t => t._targetId === targetId) || browser.targets().find(t => t.type() === 'page' && /google\.com\/search/.test(t.url()))
  page = await target.asPage()
  result.url = page.url()
  result.title = await page.title()
  result.lensResults = /^https:\/\/www\.google\.com\/search\?.*(udm=2[46]|lns_mode=)/.test(result.url)
  result.blockedByBotCheck = /\/sorry\//.test(result.url)
  result.imageSize = new URL(result.url).searchParams.get('vsdim')
  result.text = (await page.evaluate(() => document.body.innerText.slice(0, 600))).replace(/\s+/g, ' ')
  await page.screenshot({ path: path.join(here, 'artifacts', words ? 'ntp-v3-lens-result-words.png' : 'ntp-v3-lens-result.png') })
  browser.disconnect()
  await writeFile(path.join(here, 'artifacts', words ? 'lens-live-words.json' : 'lens-live.json'), `${JSON.stringify(result, null, 2)}\n`)
  console.log(JSON.stringify(result, null, 2))
  if (!result.lensResults) process.exitCode = 1
} finally {
  child.kill('SIGTERM')
  await delay(1500)
  try { process.kill(child.pid, 0); child.kill('SIGKILL') } catch {}
  try { execFileSync('/usr/bin/pkill', ['-f', profile]) } catch {}
  await delay(500)
  await rm(profile, { recursive: true, force: true })
}
