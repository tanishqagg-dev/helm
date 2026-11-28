// "What changed": after an action, wait for the page to settle, then return
// the lines of the outline that changed (or the new page after a navigation).
// This saves the agent a snapshot call after every step, which is where most
// of the time in a browsing task goes.
import type { Tab } from '../browser/tab.js'
import { snapshot, diffLines } from './snapshot.js'
import { sleep } from '../util/async.js'
import { log } from '../util/log.js'

export type Observe = 'diff' | 'snapshot' | 'none'

// Resolves once the DOM has had no mutations for `quiet` ms, or after `max` ms.
const SETTLE = `(quiet, max) => new Promise(resolve => {
  let timer, done = false;
  const finish = () => { if (done) return; done = true; mo.disconnect(); clearTimeout(timer); resolve(true) };
  const mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(finish, quiet) });
  mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  timer = setTimeout(finish, quiet);
  setTimeout(finish, max);
})`

/** Waits for requests the action started, then for the DOM to stop changing. */
export async function settle(tab: Tab, maxMs = 1500) {
  const t0 = Date.now()
  while (tab.network.inflight() > 0 && Date.now() - t0 < maxMs) await sleep(25)
  const left = Math.max(150, maxMs - (Date.now() - t0))
  await tab.evaluate(`(${SETTLE})(100, ${left})`, { world: 'isolated', timeoutMs: left + 1000 }).catch(() => {})
}

/** Remembers the full outline as the baseline for the next diff. */
export function remember(tab: Tab, fullLines: string[] | undefined) {
  if (fullLines) tab.lastSnapshot = { lines: fullLines, epoch: tab.epoch }
}

/** Text to append to an action result. */
export async function observe(tab: Tab, mode: Observe | undefined, navigated: boolean, budget = 3000): Promise<string> {
  const m = mode ?? 'diff'
  if (m === 'none' || tab.dialog || tab.closed || tab.crashed) return ''
  try {
    await settle(tab, navigated ? 2500 : 1500)
    const base = tab.lastSnapshot
    if (m === 'snapshot' || navigated || !base || base.epoch !== tab.epoch) {
      const s = await snapshot(tab, { maxChars: 8000 })
      remember(tab, s.fullLines)
      const note = s.autoInteractive ? ' (big page: controls, headings and landmarks; page_text has the text)' : ''
      return `Page now${note}:\n${s.text || '(no accessible content)'}`
    }
    const s = await snapshot(tab, { mode: 'full', maxChars: 1 })
    remember(tab, s.fullLines)
    // Focus moving between controls isn't news; compare without it.
    const unfocus = (ls: string[]) => ls.map(l => l.replace(' [focused]', ''))
    const d = diffLines(unfocus(base.lines), unfocus(s.fullLines ?? []))
    if (!d.length) return 'No change on the page.'
    let used = 0, cut = d.length
    for (let i = 0; i < d.length; i++) { used += d[i].length + 1; if (used > budget) { cut = i; break } }
    return `Changes on the page (+ added, - removed):\n${d.slice(0, cut).join('\n')}${cut < d.length ? `\n… ${d.length - cut} more changed lines (snapshot shows everything)` : ''}`
  } catch (e: any) {
    log.debug('observe failed', e)
    return ''
  }
}
