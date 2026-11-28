import { z } from 'zod'
import { tool, tabArg, timeoutArg, observeArg, onTab, lines } from './registry.js'
import { observe } from '../page/observe.js'
import { navigateTab } from '../browser/helm.js'
import { normalizeUrl } from './tabs.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { globToRegExp, truncate } from '../util/text.js'
import type { Tab } from '../browser/tab.js'

const waitArg = z.enum(['load', 'domcontentloaded', 'networkidle', 'commit', 'none']).optional()
  .describe('When to return: load (default), domcontentloaded, networkidle (no requests for 500 ms), commit (response started) or none.')

function summary(t: Tab, ms: number, status?: number) {
  return `${t.handle} loaded ${t.url}${status ? ` (HTTP ${status})` : ''} in ${(ms / 1000).toFixed(1)} s. Title: ${t.title || '(none)'}`
}

tool({
  name: 'navigate',
  title: 'Go to a URL',
  toolset: 'core',
  description: 'Loads a URL in a tab, waits for it, and returns the new page\'s outline with refs (pass observe: "none" to skip it). Bare hosts like "example.com" get https://. Refs from the previous page stop working.',
  schema: { url: z.string().min(1), tab: tabArg, waitUntil: waitArg, timeout: timeoutArg(30_000), observe: observeArg },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const t0 = Date.now()
      const r = await navigateTab(t, normalizeUrl(a.url), a.waitUntil ?? 'load', a.timeout ?? 30_000)
      await refreshTitle(t)
      return lines(summary(t, Date.now() - t0, r.status), t.notices.splice(0), t.dialog ? `A ${t.dialog.type} dialog is open: "${truncate(t.dialog.message, 150)}". Call dialog.` : '', await observe(t, a.observe ?? 'snapshot', true))
    })
  },
})

async function history(t: Tab, delta: number, wait: string, timeoutMs: number) {
  const s = await t.attach()
  const { currentIndex, entries } = await s.send('Page.getNavigationHistory')
  const target = entries[currentIndex + delta]
  if (!target) throw new ToolError(`There is no page to go ${delta < 0 ? 'back' : 'forward'} to.`)
  const t0 = Date.now()
  const prevLoader = t.currentLoaderId
  const prevSame = t.sameDocNavCount
  const prevStop = t.stopCount
  await s.send('Page.navigateToHistoryEntry', { entryId: target.id })
  await settle(t, prevLoader, prevSame, wait, timeoutMs, prevStop)
  await refreshTitle(t)
  return `${t.handle} went ${delta < 0 ? 'back' : 'forward'} to ${t.url} in ${((Date.now() - t0) / 1000).toFixed(1)} s. Title: ${t.title}`
}

tool({
  name: 'go_back',
  title: 'Back',
  toolset: 'core',
  description: 'Goes back one page in the tab history.',
  schema: { tab: tabArg, waitUntil: waitArg, timeout: timeoutArg(30_000), observe: observeArg },
  handler: (a, ctx) => onTab(ctx, a.tab, async t => lines(await history(t, -1, a.waitUntil ?? 'load', a.timeout ?? 30_000), await observe(t, a.observe ?? 'snapshot', true))),
})

tool({
  name: 'go_forward',
  title: 'Forward',
  toolset: 'core',
  description: 'Goes forward one page in the tab history.',
  schema: { tab: tabArg, waitUntil: waitArg, timeout: timeoutArg(30_000), observe: observeArg },
  handler: (a, ctx) => onTab(ctx, a.tab, async t => lines(await history(t, 1, a.waitUntil ?? 'load', a.timeout ?? 30_000), await observe(t, a.observe ?? 'snapshot', true))),
})

tool({
  name: 'reload',
  title: 'Reload',
  toolset: 'core',
  description: 'Reloads the page, optionally bypassing the cache.',
  schema: { tab: tabArg, ignoreCache: z.boolean().optional(), waitUntil: waitArg, timeout: timeoutArg(30_000), observe: observeArg },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const s = await t.attach()
      const t0 = Date.now()
      const prevLoader = t.currentLoaderId, prevStop = t.stopCount
      await s.send('Page.reload', { ignoreCache: a.ignoreCache ?? false })
      await settle(t, prevLoader, -1, a.waitUntil ?? 'load', a.timeout ?? 30_000, prevStop)
      await refreshTitle(t)
      return lines(summary(t, Date.now() - t0), await observe(t, a.observe ?? 'snapshot', true))
    })
  },
})

const WAIT_CHECK = `(o) => {
  const textOf = () => (document.body ? document.body.innerText : '').toLowerCase();
  const q = s => { try { return document.querySelector(s) } catch { throw new Error('Invalid selector: ' + s) } };
  const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' };
  if (o.text && !textOf().includes(o.text.toLowerCase())) return false;
  if (o.textGone && textOf().includes(o.textGone.toLowerCase())) return false;
  if (o.selector && !vis(q(o.selector))) return false;
  if (o.selectorGone && vis(q(o.selectorGone))) return false;
  return true;
}`

tool({
  name: 'wait_for',
  title: 'Wait for something',
  toolset: 'core',
  description: 'Waits until text appears or disappears, an element becomes visible or hidden, the URL matches, the page loads, or the network goes idle. Combine conditions; all must hold. With only `time`, just sleeps.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    text: z.string().optional().describe('Visible text that must appear (case-insensitive).'),
    textGone: z.string().optional().describe('Visible text that must disappear.'),
    selector: z.string().optional().describe('CSS selector that must become visible.'),
    selectorGone: z.string().optional().describe('CSS selector that must disappear.'),
    url: z.string().optional().describe('URL must contain this, or match it as a glob with *.'),
    load: z.enum(['load', 'domcontentloaded', 'networkidle']).optional(),
    time: z.number().int().min(0).max(120_000).optional().describe('Just wait this many ms.'),
    timeout: timeoutArg(15_000),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const timeout = a.timeout ?? 15_000
      const t0 = Date.now()
      if (a.time !== undefined) await sleep(a.time)
      const hasDom = a.text || a.textGone || a.selector || a.selectorGone
      if (!hasDom && !a.url && !a.load) return `Waited ${a.time ?? 0} ms.`
      const end = t0 + timeout
      if (a.load === 'networkidle') await t.waitForNetworkIdle(500, Math.max(0, end - Date.now()))
      else if (a.load) await t.waitForLoad(a.load, Math.max(0, end - Date.now()))
      const urlRe = a.url?.includes('*') ? globToRegExp(a.url) : undefined
      for (;;) {
        t.assertNoDialog()
        const urlOk = !a.url || (urlRe ? urlRe.test(t.url) : t.url.includes(a.url))
        let domOk = true
        if (hasDom) {
          try { domOk = await t.evaluate<boolean>(`(${WAIT_CHECK})(${JSON.stringify(a)})`, { world: 'isolated', timeoutMs: 5000 }) }
          catch (e: any) { if (/Invalid selector/.test(e.message)) throw new ToolError(e.message.replace('JavaScript error: ', '')); domOk = false }
        }
        if (urlOk && domOk) return `Condition met after ${((Date.now() - t0) / 1000).toFixed(1)} s on ${t.handle} (${t.url}).`
        if (Date.now() >= end) {
          const what = [a.text && `text "${a.text}"`, a.textGone && `text "${a.textGone}" to disappear`, a.selector && `selector ${a.selector}`, a.selectorGone && `${a.selectorGone} to disappear`, a.url && `URL ${a.url} (now ${t.url})`].filter(Boolean).join(', ')
          throw new ToolError(`Timed out after ${timeout} ms waiting for ${what}.`, 'Take a snapshot to see what the page shows.')
        }
        await sleep(150)
      }
    })
  },
})

/**
 * Waits for a navigation to land: a new document (then its load event), a
 * same-document change, or the load stopping without either.
 */
async function settle(t: Tab, prevLoader: string, prevSame: number, wait: string, timeoutMs: number, prevStop = t.stopCount) {
  const end = Date.now() + timeoutMs
  while (t.currentLoaderId === prevLoader && t.sameDocNavCount === prevSame && t.stopCount === prevStop) {
    t.assertNoDialog()
    if (Date.now() > end) throw new ToolError(`The page did not navigate within ${timeoutMs} ms.`)
    await sleep(25)
  }
  if (t.currentLoaderId !== prevLoader && wait !== 'none') await t.waitForLoad(wait as any, Math.max(1000, end - Date.now()), true)
}

export async function refreshTitle(t: Tab) {
  const r = await t.conn.send('Target.getTargetInfo', { targetId: t.targetId }).catch(() => null)
  if (r?.targetInfo) { t.info.title = r.targetInfo.title; t.info.url = r.targetInfo.url }
}
