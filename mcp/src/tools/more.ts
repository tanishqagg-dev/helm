// Tools for what browser agents usually get stuck on: steps only a person can
// do (CAPTCHA, 2FA, payment approval), media, the clipboard, and reopening
// closed tabs.
import { z } from 'zod'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { tool, tabArg, onTab, lines, compactJson, observeArg } from './registry.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { globToRegExp, truncate } from '../util/text.js'
import { observe } from '../page/observe.js'
import type { Tab } from '../browser/tab.js'
import type { Helm } from '../browser/helm.js'

function run(cmd: string, args: string[], input?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = execFile(cmd, args, { timeout: 15_000, maxBuffer: 16 * 1024 * 1024 }, (err, stdout) => err ? reject(err) : resolve(stdout))
    if (input !== undefined) p.stdin?.end(input)
  })
}

// --- handoff -------------------------------------------------------------------

const BANNER = (id: string, message: string) => `(() => {
  const old = document.getElementById(${JSON.stringify(id)}); if (old) old.remove();
  const host = document.createElement('div'); host.id = ${JSON.stringify(id)};
  host.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:2147483647;pointer-events:none';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>.b{pointer-events:auto;margin:10px auto;max-width:720px;display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:14px;background:#111;color:#fff;font:14px/1.35 -apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}.d{width:10px;height:10px;border-radius:50%;background:#ff7a1a;flex:none;box-shadow:0 0 0 4px rgba(255,122,26,.25)}.m{flex:1}button{all:unset;cursor:pointer;background:#ff7a1a;color:#111;font-weight:600;padding:7px 14px;border-radius:999px}</style><div class="b"><span class="d"></span><span class="m"></span><button>Done</button></div>';
  root.querySelector('.m').textContent = 'Helm agent needs you: ' + ${JSON.stringify(message)};
  root.querySelector('button').addEventListener('click', () => { globalThis.__helmHandoffDone = true; host.remove(); });
  (document.body || document.documentElement).appendChild(host);
  globalThis.__helmHandoffDone = false;
  return true;
})()`

async function inWorld(t: Tab, worldName: string, expr: string): Promise<any> {
  const s = t.session!
  const { executionContextId } = await s.send('Page.createIsolatedWorld', { frameId: t.mainFrameId, worldName, grantUniveralAccess: false })
  const r = await s.send('Runtime.evaluate', { expression: expr, contextId: executionContextId, returnByValue: true })
  return r.result?.value
}

export interface WaitOpts { untilUrl?: string; untilText?: string; until?: () => Promise<boolean>; timeoutMs: number }

/**
 * Brings the tab forward, shows a banner with a Done button, notifies the
 * person, and waits until they click Done or a condition holds. Returns why
 * it ended, or null on timeout.
 */
export async function waitForPerson(h: Helm, t: Tab, message: string, o: WaitOpts): Promise<{ why: string; secs: number } | null> {
  if (h.cfg.headless) throw new ToolError('Helm is running headless, so nobody can see the page.', 'Run the server without --headless to hand steps over.')
  await t.attach()
  const t0 = Date.now()
  const end = t0 + o.timeoutMs
  const id = 'helm-handoff-' + randomUUID().slice(0, 8)
  const world = 'helm-handoff-' + randomUUID()
  await h.conn!.send('Target.activateTarget', { targetId: t.targetId }).catch(() => {})
  // HELM_MCP_QUIET (tests): switch tabs, but don't pull the window forward or notify.
  const quiet = !!process.env.HELM_MCP_QUIET
  await h.privileged.ext(`const id = await helm.tabIdFor(args.targetId); const tab = await chrome.tabs.update(id, { active: true }); if (!args.quiet) await chrome.windows.update(tab.windowId, { focused: true, drawAttention: true })`, { targetId: t.targetId, quiet }).catch(() => {})
  h.markTab(t, 'needs-you', Math.min(900, Math.ceil(o.timeoutMs / 1000))).catch(() => {})
  if (!quiet) run('osascript', ['-e', `display notification ${JSON.stringify(truncate(message, 200))} with title "Helm needs you" sound name "Glass"`]).catch(() => {})
  const urlRe = o.untilUrl?.includes('*') ? globToRegExp(o.untilUrl) : undefined
  let loader = ''
  let why = ''
  try {
    while (!why) {
      if (t.closed) { why = 'closed the tab'; break }
      if (t.dialog) { why = `left a ${t.dialog.type} dialog open`; break }
      // (Re)show the banner on each new document.
      if (t.currentLoaderId !== loader) { loader = t.currentLoaderId; await inWorld(t, world, BANNER(id, message)).catch(() => {}) }
      if (await inWorld(t, world, 'globalThis.__helmHandoffDone === true').catch(() => false)) { why = 'clicked Done'; break }
      if (o.untilUrl && (urlRe ? urlRe.test(t.url) : t.url.includes(o.untilUrl))) { why = 'reached the page you were waiting for'; break }
      if (o.untilText) {
        const seen = await t.evaluate<boolean>(`(document.body?.innerText || '').toLowerCase().includes(${JSON.stringify(o.untilText.toLowerCase())})`, { world: 'isolated', timeoutMs: 3000 }).catch(() => false)
        if (seen) { why = `made "${o.untilText}" appear`; break }
      }
      if (o.until && await o.until().catch(() => false)) { why = 'finished the step'; break }
      if (Date.now() > end) break
      await sleep(500)
    }
  } finally {
    await inWorld(t, world, `document.getElementById(${JSON.stringify(id)})?.remove()`).catch(() => {})
    h.markTab(t, 'working').catch(() => {})
  }
  return why ? { why, secs: Math.round((Date.now() - t0) / 1000) } : null
}

tool({
  name: 'handoff',
  title: 'Hand over to the person',
  toolset: 'core',
  description: 'Asks the person to do a step only they can do (solve a CAPTCHA, type a 2FA code, approve a payment, sign in) and waits for them. Brings the tab to the front, shows a banner with your message and a Done button, sends a macOS notification, and returns when they click Done, when the page reaches untilUrl or shows untilText, or at the timeout. Then reports the page.',
  schema: {
    tab: tabArg,
    message: z.string().min(1).describe('What you need, e.g. "Please solve the CAPTCHA, then click Done."'),
    untilUrl: z.string().optional().describe('Finish when the URL contains this (or matches it as a glob with *).'),
    untilText: z.string().optional().describe('Finish when this text appears on the page.'),
    timeout: z.number().int().positive().max(3_600_000).optional().describe('ms to wait (default 600000 = 10 minutes).'),
    observe: observeArg,
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const timeoutMs = a.timeout ?? 600_000
    const r = await waitForPerson(ctx.helm, t, a.message, { untilUrl: a.untilUrl, untilText: a.untilText, timeoutMs })
    if (!r) throw new ToolError(`Nobody finished the handoff within ${Math.round(timeoutMs / 1000)} s.`, 'Ask the person in chat, or try another way.')
    return lines(`The person ${r.why} after ${r.secs} s. ${t.handle} is at ${t.url}.`, t.closed ? '' : await observe(t, a.observe ?? 'snapshot', true))
  },
})

// --- media -----------------------------------------------------------------------

const MEDIA = `async (o) => {
  const docs = [document];
  for (const f of document.querySelectorAll('iframe')) { try { if (f.contentDocument) docs.push(f.contentDocument) } catch {} }
  const all = docs.flatMap(d => [...d.querySelectorAll('video, audio')]);
  const info = (m, i) => { const r = m.getBoundingClientRect(); return { index: i, kind: m.tagName.toLowerCase(), src: (m.currentSrc || m.src || '').slice(0, 120), duration: isFinite(m.duration) ? Math.round(m.duration) : null, time: Math.round(m.currentTime), paused: m.paused, muted: m.muted, volume: Math.round(m.volume * 100) / 100, speed: m.playbackRate, size: Math.round(r.width) + 'x' + Math.round(r.height), pip: document.pictureInPictureElement === m } };
  if (o.action === 'list') return all.map(info);
  if (!all.length) throw new Error('This page has no video or audio.');
  const pickDefault = () => all.find(m => !m.paused) || all.filter(m => m.tagName === 'VIDEO').sort((a, b) => (b.clientWidth * b.clientHeight) - (a.clientWidth * a.clientHeight))[0] || all[0];
  const m = o.index !== undefined ? all[o.index] : pickDefault();
  if (!m) throw new Error('No media element ' + o.index + ' (there are ' + all.length + ').');
  switch (o.action) {
    case 'play': await m.play(); break;
    case 'pause': m.pause(); break;
    case 'seek': m.currentTime = Math.max(0, o.time || 0); break;
    case 'mute': m.muted = true; break;
    case 'unmute': m.muted = false; break;
    case 'volume': m.volume = Math.min(1, Math.max(0, o.value ?? 1)); break;
    case 'speed': m.playbackRate = o.value || 1; break;
    case 'pip': if (m.tagName !== 'VIDEO') throw new Error('Picture-in-picture needs a video.'); await m.requestPictureInPicture(); break;
    case 'exit_pip': if (document.pictureInPictureElement) await document.exitPictureInPicture(); break;
    case 'fullscreen': await m.requestFullscreen(); break;
  }
  await new Promise(r => setTimeout(r, 150));
  return [info(m, all.indexOf(m))];
}`

tool({
  name: 'media',
  title: 'Video and audio',
  toolset: 'page',
  description: 'Lists and controls video and audio on the page (and same-origin frames): play, pause, seek, mute, volume, speed, picture-in-picture and fullscreen. Without index it acts on the playing or largest video.',
  schema: {
    tab: tabArg,
    action: z.enum(['list', 'play', 'pause', 'seek', 'mute', 'unmute', 'volume', 'speed', 'pip', 'exit_pip', 'fullscreen']),
    index: z.number().int().min(0).optional().describe('Which element, from list.'),
    time: z.number().min(0).optional().describe('seek: position in seconds.'),
    value: z.number().min(0).max(16).optional().describe('volume: 0 to 1. speed: e.g. 1.5.'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const r = await t.evaluate<any[]>(`(${MEDIA})(${JSON.stringify(a)})`, { world: 'main', userGesture: true, timeoutMs: 15_000 })
      if (a.action === 'list') return r.length ? lines(`${r.length} media elements on ${t.handle}:`, compactJson(r)) : `No video or audio on ${t.handle}.`
      return lines(`${a.action} done on ${t.handle}:`, compactJson(r))
    })
  },
})

// --- clipboard -----------------------------------------------------------------------

tool({
  name: 'clipboard',
  title: 'Clipboard',
  toolset: 'page',
  description: 'Reads or replaces the text on this Mac\'s clipboard, e.g. to pick up what the person copied, or to hand them text to paste anywhere. Paste into a page with press_key "Meta+v".',
  schema: {
    action: z.enum(['read', 'write']),
    text: z.string().optional().describe('write: the text to put on the clipboard.'),
  },
  async handler(a, ctx) {
    if (process.platform !== 'darwin') throw new ToolError('The clipboard tool works on macOS only for now.')
    if (a.action === 'read') {
      const s = await run('pbpaste', [])
      return s ? `Clipboard (${s.length} characters):\n${ctx.helm.redact(truncate(s, 20_000))}` : 'The clipboard has no text.'
    }
    if (a.text === undefined) throw new ToolError('write needs text.')
    await run('pbcopy', [], a.text)
    return `Copied ${a.text.length} characters to the clipboard.`
  },
})

// --- recently closed -------------------------------------------------------------------

tool({
  name: 'recently_closed',
  title: 'Reopen closed tabs',
  toolset: 'tabs',
  description: 'Lists recently closed tabs and windows, and reopens one with its back/forward history (like Cmd+Shift+T).',
  schema: {
    action: z.enum(['list', 'restore']),
    id: z.string().optional().describe('restore: the id from list. Omit to reopen the most recent.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      const items = await h.privileged.ext<any[]>(`return (await chrome.sessions.getRecentlyClosed({ maxResults: 25 })).map(s => s.tab ? { id: s.tab.sessionId, kind: 'tab', title: s.tab.title, url: s.tab.url, closed: s.lastModified } : { id: s.window?.sessionId, kind: 'window', title: (s.window?.tabs?.length || 0) + ' tabs', url: s.window?.tabs?.[0]?.url, closed: s.lastModified })`, {}, { fallback: false, need: 'Reopening closed tabs' })
      if (!items.length) return 'Nothing was closed recently.'
      return lines(`${items.length} recently closed (newest first):`, items.map(x => `- ${x.id}: ${x.kind} ${truncate(x.title || '', 70)} — ${truncate(x.url || '', 90)}`))
    }
    const before = new Set((await h.pageTargets()).map(t => t.targetId))
    await h.privileged.ext('await chrome.sessions.restore(args.id)', { id: a.id }, { fallback: false, need: 'Reopening closed tabs' })
    await sleep(500)
    const now = await h.pageTargets()
    const fresh = now.filter(t => !before.has(t.targetId))
    return fresh.length ? `Reopened ${fresh.map(t => `${t.handle} (${t.url})`).join(', ')}.` : 'Reopened it.'
  },
})
