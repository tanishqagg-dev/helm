// One browser tab: its CDP session, frames, execution contexts, page
// lifecycle, network log, console, dialogs and element refs.
import type { Connection, Session } from '../cdp/connection.js'
import { CDPError } from '../cdp/connection.js'
import { Queue, sleep, withTimeout, TimeoutError } from '../util/async.js'
import { ToolError } from '../util/errors.js'
import { log } from '../util/log.js'
import { truncate } from '../util/text.js'
import { RefRegistry } from '../page/refs.js'
import { NetworkLog } from './network-log.js'
import type { Helm } from './helm.js'

export interface TargetInfo {
  targetId: string
  type: string
  title: string
  url: string
  attached: boolean
  openerId?: string
  browserContextId?: string
  subtype?: string
}

export interface Dialog {
  type: 'alert' | 'confirm' | 'prompt' | 'beforeunload'
  message: string
  defaultPrompt?: string
  url: string
  openedAt: number
}

/** A browser-drawn sign-in prompt (FedCM: "Sign in with Google", One Tap). */
export interface FedCmDialog {
  id: string
  type: string // AccountChooser | AutoReauthn | ConfirmIdpLogin | Error
  title: string
  subtitle?: string
  accounts: { id: string; email?: string; name?: string; idp?: string }[]
}

export interface ConsoleEntry {
  level: string
  text: string
  url?: string
  line?: number
  time: number
}

export type WaitUntil = 'load' | 'domcontentloaded' | 'networkidle' | 'commit' | 'none'

export interface FrameSession {
  session: Session
  /** For OOPIFs: the frame id in the parent; '' for the main frame. */
  frameId: string
}

const MAX_CONSOLE = 400

export class Tab {
  session?: Session
  private attaching?: Promise<Session>
  readonly queue = new Queue()
  readonly refs = new RefRegistry()
  /** Bumped on every cross-document navigation of the main frame. */
  epoch = 0
  mainFrameId = ''
  /** frameId -> parent frameId ('' for main). Same-process and OOPIF frames. */
  readonly frameParents = new Map<string, string>()
  readonly frameUrls = new Map<string, string>()
  /** OOPIF frameId -> its own session. */
  readonly oopifs = new Map<string, Session>()
  /** sessionId -> frameId -> { main, isolated } execution context ids */
  private contexts = new Map<string, Map<string, { main?: number; isolated?: number }>>()
  dialog?: Dialog
  fedcm?: FedCmDialog
  dialogPolicy: 'manual' | 'accept' | 'dismiss' = 'manual'
  private inflightAction?: Promise<unknown>
  readonly console: ConsoleEntry[] = []
  readonly network = new NetworkLog()
  /** loaderId -> lifecycle event names seen. */
  private lifecycle = new Map<string, Set<string>>()
  currentLoaderId = ''
  navCount = 0
  sameDocNavCount = 0
  /** Main-frame "stopped loading" events, so short loads are never missed. */
  stopCount = 0
  lastSnapshot?: { lines: string[]; epoch: number }
  /** Notes to surface in the next action result (new tabs, dialogs, …). */
  notices: string[] = []
  /** Loader id of the document the agent last ran its own code in (evaluate). */
  agentCodeLoaderId = ''
  crashed = false
  /** Screencast in progress (record tool). */
  recording?: import('../tools/record.js').Recording
  /** An action that a dialog interrupted; the queue waits for it to finish. */
  pendingAction?: Promise<unknown>
  readonly webmcpTools = new Map<string, any>()
  webmcpEnabled = false
  fileChooserIntercept = false
  closed = false

  constructor(readonly helm: Helm, public handle: string, public info: TargetInfo) {}

  get targetId() { return this.info.targetId }
  get url() { return this.info.url }
  get title() { return this.info.title }
  get conn(): Connection { return this.helm.conn! }

  /** Attaches (once) and enables the domains every tool relies on. */
  async attach(): Promise<Session> {
    if (this.session && !this.session.detached) return this.session
    if (this.attaching) return this.attaching
    this.attaching = this.doAttach().finally(() => { this.attaching = undefined })
    return this.attaching
  }

  private async doAttach(): Promise<Session> {
    if (this.closed) throw new ToolError(`Tab ${this.handle} is closed.`, 'Call tabs_list to see the open tabs.')
    const s = await this.conn.attach(this.targetId, 'page')
    this.contexts.clear()
    this.oopifs.clear()
    this.crashed = false
    this.wire(s, '')
    s.onDetached(() => {
      if (this.session === s) this.session = undefined
    })
    try {
      await this.setup(s)
    } catch (e) {
      // Don't leave a half-wired session behind: the next call starts over.
      await s.detach().catch(() => {})
      throw e
    }
    this.session = s
    await this.helm.applyTabSetup(this)
    return s
  }

  private async setup(s: Session) {
    await Promise.all([
      s.send('Page.enable'),
      s.send('Page.setLifecycleEventsEnabled', { enabled: true }),
      s.send('Runtime.enable'),
      s.send('Network.enable', { maxTotalBufferSize: 64 * 1024 * 1024, maxResourceBufferSize: 16 * 1024 * 1024 }),
      s.send('Log.enable').catch(() => {}),
      // Browser-drawn sign-in prompts (FedCM) become visible to the agent.
      s.send('FedCm.enable', { disableRejectionDelay: true }).catch(() => {}),
      // New OOPIFs wait until routes and init scripts are applied to them.
      s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true, filter: [{ type: 'iframe', exclude: false }, { exclude: true }] }).catch(() =>
        s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true })),
    ])
    const { frameTree } = await s.send('Page.getFrameTree')
    this.mainFrameId = frameTree.frame.id
    this.currentLoaderId = frameTree.frame.loaderId
    this.frameUrls.set(frameTree.frame.id, frameTree.frame.url)
    const walk = (node: any, parent: string) => {
      for (const c of node.childFrames ?? []) {
        this.frameParents.set(c.frame.id, parent)
        this.frameUrls.set(c.frame.id, c.frame.url)
        walk(c, c.frame.id)
      }
    }
    walk(frameTree, frameTree.frame.id)
  }

  /** Event wiring shared by the main session and OOPIF sessions. */
  private wire(s: Session, frameIdOfOopif: string) {
    const isMain = frameIdOfOopif === ''
    s.on('Runtime.executionContextCreated', ({ context }) => {
      const fid = context.auxData?.frameId
      if (!fid) return
      let m = this.contexts.get(s.id)
      if (!m) this.contexts.set(s.id, (m = new Map()))
      const e = m.get(fid) ?? {}
      if (context.auxData?.isDefault) e.main = context.id
      else if (context.name === 'helm-mcp') e.isolated = context.id
      m.set(fid, e)
    })
    s.on('Runtime.executionContextDestroyed', ({ executionContextId }) => {
      const m = this.contexts.get(s.id)
      if (!m) return
      for (const [fid, e] of m) {
        if (e.main === executionContextId) e.main = undefined
        if (e.isolated === executionContextId) e.isolated = undefined
        if (!e.main && !e.isolated) m.delete(fid)
      }
    })
    s.on('Runtime.executionContextsCleared', () => { this.contexts.get(s.id)?.clear() })
    s.on('Runtime.consoleAPICalled', (p) => {
      const text = (p.args ?? []).map((a: any) => a.value !== undefined ? (typeof a.value === 'string' ? a.value : JSON.stringify(a.value)) : a.description ?? a.type).join(' ')
      const top = p.stackTrace?.callFrames?.[0]
      this.pushConsole({ level: p.type === 'warning' ? 'warn' : p.type, text, url: top?.url, line: top?.lineNumber, time: Date.now() })
    })
    s.on('Runtime.exceptionThrown', ({ exceptionDetails: d }) => {
      this.pushConsole({ level: 'error', text: 'Uncaught ' + (d.exception?.description ?? d.text), url: d.url, line: d.lineNumber, time: Date.now() })
    })
    s.on('Log.entryAdded', ({ entry }) => {
      this.pushConsole({ level: entry.level === 'warning' ? 'warn' : entry.level, text: `[${entry.source}] ${entry.text}`, url: entry.url, line: entry.lineNumber, time: Date.now() })
    })
    this.network.wire(s)

    s.on('Page.frameAttached', ({ frameId, parentFrameId }) => { this.frameParents.set(frameId, parentFrameId) })
    s.on('Page.frameDetached', ({ frameId, reason }) => {
      if (reason === 'swap') return // became an OOPIF; keep it
      this.frameParents.delete(frameId)
      this.frameUrls.delete(frameId)
    })
    s.on('Page.frameNavigated', ({ frame, type }) => {
      this.frameUrls.set(frame.id, frame.url)
      if (isMain && !frame.parentId) {
        this.mainFrameId = frame.id
        this.currentLoaderId = frame.loaderId
        this.info.url = frame.url
        this.epoch++
        this.refs.reset(this.epoch)
        this.webmcpTools.clear()
        if (type === 'BackForwardCacheRestore') this.lifecycle.set(frame.loaderId, new Set(['init', 'DOMContentLoaded', 'load', 'networkIdle']))
      }
    })
    if (isMain) {
      s.on('Page.frameStartedLoading', ({ frameId }) => { if (frameId === this.mainFrameId) this.navCount++ })
      s.on('Page.frameStoppedLoading', ({ frameId }) => { if (frameId === this.mainFrameId) this.stopCount++ })
      s.on('Page.frameRequestedNavigation', ({ frameId }) => { if (frameId === this.mainFrameId) this.navCount++ })
      s.on('Page.navigatedWithinDocument', ({ frameId, url }) => {
        if (frameId === this.mainFrameId) { this.info.url = url; this.sameDocNavCount++ }
      })
      s.on('Page.lifecycleEvent', ({ frameId, loaderId, name }) => {
        if (frameId !== this.mainFrameId) return
        if (name === 'init') this.currentLoaderId = loaderId
        let set = this.lifecycle.get(loaderId)
        if (!set) { this.lifecycle.set(loaderId, (set = new Set())); if (this.lifecycle.size > 20) this.lifecycle.delete(this.lifecycle.keys().next().value!) }
        set.add(name)
      })
      s.on('Page.javascriptDialogOpening', (p) => {
        const d: Dialog = { type: p.type, message: p.message, defaultPrompt: p.defaultPrompt, url: p.url, openedAt: Date.now() }
        if (this.dialogPolicy !== 'manual' || p.type === 'beforeunload' && this.closing) {
          const accept = this.dialogPolicy !== 'dismiss' || p.type === 'beforeunload'
          this.notices.push(`A ${p.type} dialog ("${truncate(p.message, 120)}") opened and was ${accept ? 'accepted' : 'dismissed'} automatically.`)
          s.send('Page.handleJavaScriptDialog', { accept, promptText: p.defaultPrompt }).catch(() => {})
          return
        }
        this.dialog = d
      })
      s.on('Page.javascriptDialogClosed', () => { this.dialog = undefined })
      s.on('FedCm.dialogShown', (p) => {
        this.fedcm = {
          id: p.dialogId, type: p.dialogType, title: p.title, subtitle: p.subtitle,
          accounts: (p.accounts ?? []).map((a: any) => ({ id: a.accountId, email: a.email, name: a.name, idp: a.idpConfigUrl ? new URL(a.idpConfigUrl).host : undefined })),
        }
        this.notices.push(fedcmText(this.fedcm))
      })
      s.on('FedCm.dialogClosed', ({ dialogId }) => { if (this.fedcm?.id === dialogId) this.fedcm = undefined })
      s.on('Inspector.targetCrashed', () => { this.crashed = true; this.notices.push('The page crashed. Reload it to continue.') })
      s.on('Page.fileChooserOpened', (p) => { this.lastFileChooser = { ...p, at: Date.now() } })
      s.on('WebMCP.toolsAdded', ({ tools }) => { for (const t of tools) this.webmcpTools.set(`${t.frameId}:${t.name}`, t) })
      s.on('WebMCP.toolsRemoved', ({ tools }) => { for (const t of tools) this.webmcpTools.delete(`${t.frameId}:${t.name}`) })
    }
    s.on('Target.attachedToTarget', async ({ sessionId, targetInfo, waitingForDebugger }) => {
      const child = this.conn.adopt(sessionId, targetInfo.targetId, targetInfo.type)
      if (targetInfo.type !== 'iframe') {
        if (waitingForDebugger) child.send('Runtime.runIfWaitingForDebugger').catch(() => {})
        return
      }
      // An OOPIF's target id is its frame id.
      const fid = targetInfo.targetId
      this.network.finishFrameDocument(fid)
      this.oopifs.set(fid, child)
      this.wire(child, fid)
      child.onDetached(() => { if (this.oopifs.get(fid) === child) this.oopifs.delete(fid) })
      // Send the setup (domains, routes, init scripts), then resume at once: a
      // paused frame answers only after it resumes, and commands it already
      // received apply before its first request.
      const setup = Promise.all([
        child.send('Page.enable'),
        child.send('Runtime.enable'),
        child.send('Network.enable', { maxTotalBufferSize: 16 * 1024 * 1024 }),
        child.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }),
        this.helm.applyFrameSetup(this, child),
      ])
      if (waitingForDebugger) child.send('Runtime.runIfWaitingForDebugger').catch(() => {})
      await setup.catch(e => log.debug('oopif setup failed', e))
    })
  }

  closing = false
  lastFileChooser?: { frameId: string; mode: string; backendNodeId?: number; at: number }

  private pushConsole(e: ConsoleEntry) {
    this.console.push(e)
    if (this.console.length > MAX_CONSOLE) this.console.splice(0, this.console.length - MAX_CONSOLE)
  }

  /** The session that owns a frame: the OOPIF's own session or the main one. */
  sessionForFrame(frameId?: string): Session {
    if (!this.session) throw new ToolError(`Tab ${this.handle} is not attached.`)
    if (!frameId || frameId === this.mainFrameId) return this.session
    // Walk up until we reach an OOPIF root or the main frame.
    let f: string | undefined = frameId
    for (let i = 0; f && i < 20; i++) {
      const s = this.oopifs.get(f)
      if (s) return s
      f = this.frameParents.get(f)
    }
    return this.session
  }

  /** Throws a clear error when a JS dialog is blocking the page. */
  assertNoDialog() {
    if (this.dialog) {
      const d = this.dialog
      throw new ToolError(
        `A ${d.type} dialog is open on ${this.handle}: "${truncate(d.message, 200)}". The page is paused until it is handled.`,
        `Call dialog with accept: true or false${d.type === 'prompt' ? ' (and promptText)' : ''}.`,
      )
    }
  }

  /** Execution context id for a frame and world, creating the isolated world on demand. */
  async contextId(frameId: string | undefined, world: 'main' | 'isolated'): Promise<number | undefined> {
    const fid = frameId || this.mainFrameId
    const s = this.sessionForFrame(fid)
    const e = this.contexts.get(s.id)?.get(fid)
    if (world === 'main') {
      // The main frame's page world is the default context: never go stale.
      if (fid === this.mainFrameId && s === this.session) return undefined
      if (e?.main) return e.main
      await sleep(50)
      const again = this.contexts.get(s.id)?.get(fid)?.main
      if (again) return again
      throw new ToolError(`Frame ${fid} has no JavaScript context yet (still loading?).`)
    }
    if (e?.isolated) return e.isolated
    const { executionContextId } = await s.send('Page.createIsolatedWorld', { frameId: fid, worldName: 'helm-mcp', grantUniveralAccess: true })
    let m = this.contexts.get(s.id)
    if (!m) this.contexts.set(s.id, (m = new Map()))
    m.set(fid, { ...(m.get(fid) ?? {}), isolated: executionContextId })
    return executionContextId
  }

  /**
   * Evaluates an expression. Retries once if the context vanished mid-call
   * (navigation), and gives a clear error for exceptions.
   */
  async evaluate<T = any>(expression: string, opts: { frameId?: string; world?: 'main' | 'isolated'; awaitPromise?: boolean; returnByValue?: boolean; timeoutMs?: number; userGesture?: boolean } = {}): Promise<T> {
    await this.attach()
    this.assertNoDialog()
    const world = opts.world ?? 'isolated'
    for (let attempt = 0; ; attempt++) {
      const contextId = await this.contextId(opts.frameId, world)
      const s = this.sessionForFrame(opts.frameId)
      try {
        const r = await this.raceDialog(s.send('Runtime.evaluate', {
          expression,
          contextId,
          awaitPromise: opts.awaitPromise ?? true,
          returnByValue: opts.returnByValue ?? true,
          userGesture: opts.userGesture ?? true,
          timeout: opts.timeoutMs,
        }, (opts.timeoutMs ?? 30_000) + 2000))
        if (r.exceptionDetails) throw new ToolError(`JavaScript error: ${exceptionText(r.exceptionDetails)}`)
        return (opts.returnByValue ?? true) ? r.result.value : r.result
      } catch (e) {
        if (attempt === 0 && e instanceof CDPError && /context|Execution context was destroyed|Cannot find/i.test(e.message)) {
          this.forgetContexts(s.id, opts.frameId || this.mainFrameId)
          await sleep(100)
          continue
        }
        throw e
      }
    }
  }

  /** Calls `fn` with `this` bound to a remote object. */
  async callOn<T = any>(s: Session, objectId: string, fn: string, args: any[] = [], returnByValue = true): Promise<T> {
    const r = await this.raceDialog(s.send('Runtime.callFunctionOn', {
      objectId,
      functionDeclaration: fn,
      arguments: args.map(a => (a && typeof a === 'object' && 'objectId' in a) ? { objectId: a.objectId } : { value: a }),
      returnByValue,
      awaitPromise: true,
      userGesture: true,
    }))
    if (r.exceptionDetails) throw new ToolError(`JavaScript error: ${exceptionText(r.exceptionDetails)}`)
    return returnByValue ? r.result.value : r.result
  }

  private forgetContexts(sessionId: string, frameId: string) {
    this.contexts.get(sessionId)?.delete(frameId)
  }

  /**
   * If a JS dialog opens while `p` is pending, resolve early: the page is
   * blocked and `p` would hang until the dialog is handled.
   */
  async raceDialog<T>(p: Promise<T>): Promise<T> {
    if (!this.session) return p
    const s = this.session
    let off: (() => void) | undefined
    const dialogOpened = new Promise<never>((_, reject) => {
      off = s.on('Page.javascriptDialogOpening', (d) => {
        if (this.dialogPolicy !== 'manual') return
        reject(new DialogInterrupt(d))
      })
    })
    try {
      return await Promise.race([p, dialogOpened])
    } finally { off?.() }
  }

  /** Runs `fn`, then waits for any navigation it started. Reports what happened. */
  async action<T>(fn: () => Promise<T>, opts: { waitMs?: number; timeoutMs?: number } = {}): Promise<{ value?: T; report: string[]; navigated: boolean }> {
    await this.attach()
    this.assertNoDialog()
    const report: string[] = []
    const startNav = this.navCount
    const startSame = this.sameDocNavCount
    const startUrl = this.info.url
    const startEpoch = this.epoch
    const startLoader = this.currentLoaderId
    const startStop = this.stopCount
    const knownDownloads = new Set(this.helm.downloads.keys())
    const knownTabs = new Set(this.helm.tabs.keys())
    this.notices = []
    let value: T | undefined
    const run = fn()
    try {
      value = await this.raceDialog(run)
    } catch (e) {
      if (e instanceof DialogInterrupt) {
        // The action is still running (blocked on the dialog). Hold this tab's
        // queue until it finishes, so nothing else interleaves with it.
        this.pendingAction = run.catch(() => {})
        await sleep(30)
        report.push(`A ${e.dialog.type} dialog opened: "${truncate(e.dialog.message, 200)}". The page is paused. Call dialog with accept: true or false.`)
        return { report, navigated: false }
      }
      throw e
    }
    // Give navigation events a moment to arrive.
    await sleep(opts.waitMs ?? 50)
    if (this.navCount !== startNav || this.epoch !== startEpoch) {
      try {
        await this.waitForNewDocument(startLoader, startStop, opts.timeoutMs ?? 15_000)
        if (this.currentLoaderId !== startLoader) await this.waitForLoad('load', opts.timeoutMs ?? 15_000, true)
      } catch (e) {
        if (e instanceof TimeoutError) report.push('A navigation started but did not finish loading in time; the page may still be loading.')
        else if (!this.dialog) throw e // a dialog during the load is reported below
      }
    }
    if (this.dialog) report.push(`Done, then a ${this.dialog.type} dialog opened: "${truncate(this.dialog.message, 200)}". Call dialog to handle it.`)
    if (this.epoch !== startEpoch) report.push(`Navigated to ${this.info.url}. Earlier refs are now invalid; take a new snapshot.`)
    else if (this.sameDocNavCount !== startSame && this.info.url !== startUrl) report.push(`URL changed to ${this.info.url} (same page).`)
    for (const [h, t] of this.helm.tabs) if (!knownTabs.has(h) && t.info.openerId === this.targetId) report.push(`Opened a new tab ${h}: ${t.url || '(loading)'}`)
    for (const [g, d] of this.helm.downloads) if (!knownDownloads.has(g)) report.push(`Started a download: ${d.filename} (downloads action=wait to wait for it).`)
    report.push(...this.notices)
    this.notices = []
    return { value, report, navigated: this.epoch !== startEpoch }
  }

  /**
   * After a navigation started, waits for its document to commit (a new
   * loader id) or for loading to stop without one (downloads, 204s, aborts).
   */
  async waitForNewDocument(prevLoaderId: string, prevStop: number, timeoutMs: number) {
    const end = Date.now() + timeoutMs
    while (this.currentLoaderId === prevLoaderId && this.stopCount === prevStop) {
      this.assertNoDialog()
      if (Date.now() >= end) throw new TimeoutError(`The navigation did not commit within ${timeoutMs} ms`)
      await sleep(25)
    }
  }

  /** Waits for the current main-frame load to reach a lifecycle point. */
  async waitForLoad(until: WaitUntil, timeoutMs: number, newNavigation = false): Promise<void> {
    if (until === 'none') return
    const s = await this.attach()
    const want = until === 'domcontentloaded' ? 'DOMContentLoaded' : until === 'networkidle' ? 'networkIdle' : until === 'commit' ? 'init' : 'load'
    const end = Date.now() + timeoutMs
    // A fresh navigation's 'init' may not have arrived yet.
    if (newNavigation) await sleep(0)
    for (;;) {
      this.assertNoDialog()
      const seen = this.lifecycle.get(this.currentLoaderId)
      if (seen?.has(want) || (want === 'networkIdle' && seen?.has('load') && this.network.inflight() === 0 && this.network.quietFor() > 500)) return
      // Pages that were already loaded when we attached have no events.
      if (!seen && !newNavigation) {
        const state = await this.evaluate<string>('document.readyState', { world: 'isolated', timeoutMs: 2000 }).catch(() => '')
        if (state === 'complete' && want !== 'networkIdle') return
        if (state === 'interactive' && want === 'DOMContentLoaded') return
        if (state === 'complete' && want === 'networkIdle' && this.network.inflight() === 0) return
      }
      if (Date.now() >= end) throw new TimeoutError(`Waiting for ${until} timed out after ${timeoutMs} ms`)
      await Promise.race([
        s.waitFor('Page.lifecycleEvent', () => true, Math.max(50, Math.min(500, end - Date.now()))).catch(() => {}),
        sleep(Math.min(500, Math.max(10, end - Date.now()))),
      ])
    }
  }

  async waitForNetworkIdle(idleMs: number, timeoutMs: number) {
    const end = Date.now() + timeoutMs
    while (Date.now() < end) {
      if (this.network.inflight() === 0 && this.network.quietFor() >= idleMs) return
      await sleep(50)
    }
    throw new TimeoutError(`The network did not go idle within ${timeoutMs} ms (${this.network.inflight()} requests in flight: ${this.network.inflightUrls().slice(0, 3).join(', ')})`)
  }

  /** Strips secret values (from secure login fill) out of text bound for the agent. */
  redact(text: string): string { return this.helm.redact(text) }

  /** True while this document holds a password Helm MCP filled. */
  get secretMode() { return this.helm.isArmed(this) }

  async withQueue<T>(fn: () => Promise<T>): Promise<T> {
    return this.queue.run(async () => {
      if (this.pendingAction) { await this.pendingAction; this.pendingAction = undefined }
      return fn()
    })
  }
}

export function fedcmText(d: FedCmDialog): string {
  const accts = d.accounts.map((a, i) => `${i}) ${a.email ?? a.name ?? a.id}${a.name && a.email ? ` (${a.name})` : ''}${a.idp ? ` via ${a.idp}` : ''}`).join('; ')
  if (d.type === 'AccountChooser' || d.type === 'AutoReauthn') return `Helm shows a sign-in prompt: "${d.title}"${accts ? `, accounts ${accts}` : ''}. Call dialog with account (index or email) to continue, or accept: false to dismiss.`
  if (d.type === 'ConfirmIdpLogin') return `Helm asks to sign in to the identity provider first: "${d.title}". Call dialog accept: true to open its sign-in page, or accept: false.`
  return `Helm shows a sign-in error: "${d.title}". Call dialog accept: false to close it.`
}

export class DialogInterrupt extends Error {
  constructor(readonly dialog: any) { super(`dialog opened: ${dialog.message}`) }
}

export function exceptionText(d: any): string {
  const desc: string = d.exception?.description ?? d.exception?.value ?? d.text ?? 'unknown error'
  return truncate(String(desc).split('\n').slice(0, 4).join('\n'), 600)
}

export { withTimeout }
