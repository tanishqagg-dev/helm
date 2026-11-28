// Records the new tab page's interactions to test/artifacts/ntp-v3-interactions.mp4:
// the mark settling in, the sail flutter, magnetic tiles, the ring on focus
// and typing, the suggestion highlight, an image chip, the Customize panel
// and background crossfades. Frames come from a CDP screencast and are
// stitched with ffmpeg at their real timestamps.
//
// It runs headless (--headless=new). On 2026-11-28 a screencast of a visible
// window crashed Helium 158's browser process (SIGSEGV on the main thread,
// see ~/Library/Logs/DiagnosticReports/Helium-*.ips) every time interaction
// started, and a Page.captureScreenshot loop managed only 1-4 fps.
// Interactions are driven from page script (pointer, key and input events,
// clicks), so CSS :hover states don't show; everything driven by script
// (lean, flutter, ring, pill, panel, crossfades) does. Typing fetches real
// suggestions from Google. Synthetic paste only; the clipboard is untouched.
//   node record.mjs
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { delay, session } from './session.mjs'

const run = await session({ windowSize: '1280,800', extraArgs: ['--headless=new', '--use-angle=metal', '--enable-gpu'] })
const frames = await mkdtemp(path.join(path.dirname(run.profile), 'frames-'))
const shortcuts = [['GitHub', 'https://github.com/'], ['Wikipedia', 'https://en.wikipedia.org/'], ['Hacker News', 'https://news.ycombinator.com/'],
  ['YouTube', 'https://www.youtube.com/'], ['Figma', 'https://www.figma.com/']].map(([title, url]) => ({ title, url }))
const out = path.join(run.artifacts, 'ntp-v3-interactions.mp4')
try {
  const page = (await run.browser.pages())[0]
  await page.goto('chrome://newtab/', { waitUntil: 'load' })
  await page.evaluate(async list => { await chrome.storage.sync.set({ ntp: { source: 'custom' }, 'ntp:shortcuts': list }); localStorage.clear() }, shortcuts)
  await page.goto('about:blank')
  await page.goto('chrome://newtab/', { waitUntil: 'load' })
  // Page-side helpers: a pointer that glides, keys and typing.
  const helpers = () => page.evaluate(() => {
    window.rec = {
      at: { x: 640, y: 760 },
      async glide(x, y, ms = 500) {
        const from = { ...this.at }
        const t0 = performance.now()
        let last = null
        while (true) {
          const k = Math.min(1, (performance.now() - t0) / ms)
          const e = 1 - (1 - k) ** 3
          const px = from.x + (x - from.x) * e, py = from.y + (y - from.y) * e
          const target = document.elementFromPoint(px, py) || document.body
          if (target !== last) {
            last?.dispatchEvent(new PointerEvent('pointerleave', { bubbles: false, clientX: px, clientY: py }))
            for (let n = last; n && !n.contains(target); n = n.parentElement) n.dispatchEvent(new PointerEvent('pointerleave', { bubbles: false, clientX: px, clientY: py }))
            for (let n = target; n && !(last && n.contains(last)); n = n.parentElement) n.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false, clientX: px, clientY: py }))
            last = target
          }
          target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: px, clientY: py }))
          if (k === 1) break
          await new Promise(r => setTimeout(r, 16))
        }
        this.at = { x, y }
      },
      center(selector, i = 0) { const r = document.querySelectorAll(selector)[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] },
      key(key) { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) },
      async type(text, each = 110) {
        const input = document.getElementById('q')
        for (const ch of text) {
          input.setRangeText(ch, input.selectionStart, input.selectionEnd, 'end')
          input.dispatchEvent(new InputEvent('input', { bubbles: true, data: ch, inputType: 'insertText' }))
          await new Promise(r => setTimeout(r, each))
        }
      }
    }
  })
  await helpers()
  await page.bringToFront()

  const cdp = await page.createCDPSession()
  const shots = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const file = path.join(frames, `f${String(shots.length).padStart(5, '0')}.jpg`)
    shots.push({ file, t: metadata.timestamp })
    writeFile(file, Buffer.from(data, 'base64')).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: 1 })

  // The entrance: reload under the camera.
  await page.evaluate(() => setTimeout(() => location.reload(), 50))
  await delay(500)
  await page.waitForSelector('body[data-ready]', { timeout: 15000 })
  await helpers()
  await page.bringToFront()
  await page.evaluate(() => document.activeElement.blur())
  await delay(1600)
  const step = (name, fn) => page.evaluate(fn).then(() => console.log('step:', name, shots.length))
  await step('mark', async () => { const [x, y] = rec.center('.mark'); await rec.glide(x, y, 700); await new Promise(r => setTimeout(r, 1100)) })
  await step('tiles', async () => {
    for (let i = 0; i < document.querySelectorAll('.tile').length; i++) {
      const [x, y] = rec.center('.tile .icon', i)
      await rec.glide(x - 22, y + 12, 260)
      await rec.glide(x + 22, y - 12, 420)
    }
    await rec.glide(640, 760, 500)
  })
  await step('focus', async () => { document.getElementById('q').focus(); await new Promise(r => setTimeout(r, 1200)) })
  await step('type', async () => { await rec.type('paper boats'); await new Promise(r => setTimeout(r, 1100)) })
  await step('arrows', async () => {
    for (let i = 0; i < 4; i++) { rec.key('ArrowDown'); await new Promise(r => setTimeout(r, 300)) }
    rec.key('ArrowUp')
    await new Promise(r => setTimeout(r, 700))
    rec.key('Escape'); rec.key('Escape')
    await new Promise(r => setTimeout(r, 500))
  })
  await step('chip', async () => {
    const c = new OffscreenCanvas(320, 200), g = c.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 320, 0)
    grad.addColorStop(0, '#ff2d3a'); grad.addColorStop(0.5, '#ffb020'); grad.addColorStop(1, '#1f4bff')
    g.fillStyle = grad; g.fillRect(0, 0, 320, 200); g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 100, 60, 0, 7); g.fill()
    const data = new DataTransfer()
    data.items.add(new File([await c.convertToBlob({ type: 'image/png' })], 'image.png', { type: 'image/png' }))
    document.getElementById('q').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    await new Promise(r => setTimeout(r, 2600))
    document.querySelector('#attach .remove').click()
    await new Promise(r => setTimeout(r, 700))
  })
  await step('panel', async () => {
    const [x, y] = rec.center('#customize')
    await rec.glide(x, y, 700)
    document.getElementById('customize').click()
    await new Promise(r => setTimeout(r, 1500))
  })
  await step('looks', async () => {
    for (const id of ['cz-bg-glow-ocean', 'cz-bg-glow-sunset', 'cz-bg-solid-midnight', 'cz-theme-light', 'cz-bg-glow-helm', 'cz-theme-system']) {
      const label = document.querySelector(`label[for="${id}"]`)
      const r = label.getBoundingClientRect()
      await rec.glide(r.left + r.width / 2, r.top + r.height / 2, 450)
      label.click()
      await new Promise(r => setTimeout(r, 1100))
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await new Promise(r => setTimeout(r, 1400))
  })
  await cdp.send('Page.stopScreencast')
  await delay(300)

  // ffmpeg concat with each frame shown until the next one arrived.
  const list = shots.map((shot, i) => `file '${shot.file}'\nduration ${Math.max(0.004, ((shots[i + 1]?.t ?? shot.t + 0.033) - shot.t)).toFixed(4)}`).join('\n') + `\nfile '${shots.at(-1).file}'\n`
  const listFile = path.join(frames, 'list.txt')
  await writeFile(listFile, `ffconcat version 1.0\n${list}`)
  execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
    '-vf', 'fps=60,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out])
  const seconds = shots.at(-1).t - shots[0].t
  console.log(JSON.stringify({ out, frames: shots.length, seconds: +seconds.toFixed(1), deliveredFps: +(shots.length / seconds).toFixed(1) }))
} finally {
  await rm(frames, { recursive: true, force: true })
  await run.close()
}
