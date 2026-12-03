// The connection to one Helm: launching or attaching, tracking targets and
// tabs, browser contexts, downloads, and per-tab setup (routes, init scripts,
// headers) that has to be re-applied to every new tab and frame.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { Connection, CDPTimeoutError, type Session } from '../cdp/connection.js'
import { ToolError } from '../util/errors.js'
import { log } from '../util/log.js'
import { sleep } from '../util/async.js'
import { Tab, type TargetInfo } from './tab.js'
import { defaultProfileDir, isAlive, isDevBuild, launchHelm, profileOwner, readActivePort, userHelmDataDirs, wsFromPort, type Launched } from './launcher.js'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { dataDir } from '../util/paths.js'
import { Privileged } from './privileged.js'
import { agentToken } from './vault.js'
import { Router } from './router.js'

export interface HelmConfig {
  /** Attach to a running Helm on this DevTools port. */
  port?: number
  /** Attach to this browser WebSocket URL. */
  wsUrl?: string
  /** Attach to the user's everyday Helm in approval mode (chrome://inspect/#remote-debugging). */
  attachUser?: boolean
  executable?: string
  profile?: string
  /** Put this server's tabs in their own browser context (separate cookies and storage). */
  isolated?: boolean
  headless?: boolean
  /** Quit Helm when the server exits (only if this server launched it). */
  closeOnExit?: boolean
  bridge?: boolean
  webmcp?: boolean
  /** Launch the person's own Helm profile (real logins) when Helm isn't running. */
  useMyProfile?: boolean
  mockKeychain?: boolean
  extraArgs?: string[]
  launchLog?: string
}

export interface DownloadEntry {
  guid: string
  url: string
  filename: string
  state: 'inProgress' | 'completed' | 'canceled'
  received: number
  total: number
  path?: string
  started: number
  frameId?: string
}

export interface InitScript { id: string; source: string; world: 'main' | 'isolated'; scope: string; ids: Map<string, string> }

const INTERNAL_URL = /^chrome:\/\/(bookmarks|history|extensions|downloads|password-manager)\b/
// Ports Helm MCP must never connect to, whatever it's asked (another browser on this Mac).
const DENY_PORTS = (process.env.HELM_MCP_DENY_PORTS ?? '9333').split(',').map(Number).filter(Boolean)

export class Helm {
  conn?: Connection
  launched?: Launched
  attachedTo = ''
  version = ''
  readonly tabs = new Map<string, Tab>()
  private byTarget = new Map<string, Tab>()
  private targets = new Map<string, TargetInfo>()
  private nextHandle = 1
  current?: Tab
  readonly internalTargets = new Set<string>()
  readonly privileged = new Privileged(this)
  readonly router = new Router(this)
  /** Browser context for this server's tabs (isolated mode or contexts tool). */
  defaultContextId?: string
  readonly contexts = new Map<string, { id: string; proxy?: string; created: number }>()
  readonly downloads = new Map<string, DownloadEntry>()
  readonly reportedDownloads = new Set<string>()
  downloadDir?: string
  readonly initScripts = new Map<string, InitScript>()
  private initSeq = 0
  extraHeaders: Record<string, string> = {}
  defaultDialogPolicy: 'manual' | 'accept' | 'dismiss' = 'manual'
  private connecting?: Promise<Connection>
  restarts = 0
  /** Every password Helm MCP has filled, kept in memory only to scrub outputs. */
  private readonly secretValues = new Set<string>()
  /** targetId -> the document (loader id) holding a filled password. */
  readonly armed = new Map<string, { loaderId: string; fieldBackendNodeId: number; sessionId: string; host: string }>()
  /** Tool-level dev-build quirks (DCHECKs) apply when true. */
  dcheckBuild = false
  /** Shown in Helm's approval prompt; set from the MCP client's name. */
  clientName = 'An AI agent'
  private agentStateSupported?: boolean
  private lastAgentState = new Map<string, { state: string; at: number }>()

  constructor(readonly cfg: HelmConfig) {}

  get profileDir() { return this.cfg.profile ?? defaultProfileDir() }

  /** Connects (launching Helm if needed). Safe to call before every tool. */
  async ensure(): Promise<Connection> {
    if (this.conn && !this.conn.closed) return this.conn
    if (this.connecting) return this.connecting
    this.connecting = this.connect().finally(() => { this.connecting = undefined })
    return this.connecting
  }

  private async connect(): Promise<Connection> {
    const hadConnection = !!this.conn
    this.resetState()
    let wsUrl: string
    if (this.cfg.wsUrl) {
      wsUrl = this.cfg.wsUrl
      this.attachedTo = wsUrl
    } else if (this.cfg.port) {
      wsUrl = await wsFromPort(this.cfg.port).catch(e => {
        throw new ToolError(`Nothing answers on DevTools port ${this.cfg.port} (${e.message}).`, `Start Helm with --remote-debugging-port=${this.cfg.port}, or drop --port to let the server launch its own Helm.`)
      })
      this.attachedTo = `port ${this.cfg.port}`
    } else if (this.cfg.attachUser) {
      const found = userHelmDataDirs().map(d => ({ d, ap: readActivePort(d) })).find(x => x.ap)
      if (!found) throw new ToolError('Your Helm is not accepting agent connections.', 'In Helm, open chrome://inspect/#remote-debugging and turn on "Allow remote debugging for this browser instance", then retry. Helm asks you to approve the connection once.')
      // Helm's prompt names the client and offers "Always allow" for a
      // token it remembers (stored hashed); the path id is ignored.
      const u = new URL(found.ap!.url)
      u.searchParams.set('client', this.clientName.slice(0, 40))
      const token = await agentToken().catch(e => { log.warn('no agent token:', e.message); return null })
      if (token) u.searchParams.set('token', token)
      wsUrl = u.toString()
      this.attachedTo = `your Helm (${found.d}, approval mode)`
    } else {
      wsUrl = await this.launchOrReuse()
    }
    const port = Number(new URL(wsUrl).port)
    if (DENY_PORTS.includes(port)) throw new ToolError(`Port ${port} is on Helm MCP's deny list (HELM_MCP_DENY_PORTS), so the server won't connect to it.`)
    const conn = await Connection.connect(wsUrl, this.cfg.attachUser ? 120_000 : 15_000)
    this.conn = conn
    conn.onClosed(() => {
      log.warn('connection to Helm closed')
      for (const t of this.tabs.values()) t.session = undefined
    })
    if (this.launched) await this.verifyPid(conn, this.launched.pid)
    this.dcheckBuild = await this.detectDcheckBuild(conn)
    const v = await conn.send('Browser.getVersion')
    this.version = v.product
    conn.on('', 'Target.targetCreated', ({ targetInfo }) => this.onTarget(targetInfo))
    conn.on('', 'Target.targetInfoChanged', ({ targetInfo }) => this.onTarget(targetInfo))
    conn.on('', 'Target.targetDestroyed', ({ targetId }) => this.onTargetGone(targetId))
    conn.on('', 'Target.targetCrashed', ({ targetId }) => { const t = this.byTarget.get(targetId); if (t) t.notices.push('The tab crashed. Reload it.') })
    conn.on('', 'Browser.downloadWillBegin', (p) => {
      this.downloads.set(p.guid, { guid: p.guid, url: p.url, filename: p.suggestedFilename, state: 'inProgress', received: 0, total: 0, started: Date.now(), frameId: p.frameId })
    })
    conn.on('', 'Browser.downloadProgress', (p) => {
      const d = this.downloads.get(p.guid)
      if (!d) return
      d.state = p.state; d.received = p.receivedBytes; d.total = p.totalBytes
      if (p.filePath) d.path = p.filePath
      else if (p.state === 'completed' && this.downloadDir && !d.path) d.path = join(this.downloadDir, d.filename)
    })
    await conn.send('Target.setDiscoverTargets', { discover: true })
    await conn.send('Browser.setDownloadBehavior', { behavior: this.downloadDir ? 'allow' : 'default', downloadPath: this.downloadDir, eventsEnabled: true }).catch(e => log.debug('download events', e))
    if (this.cfg.isolated) {
      const { browserContextId } = await conn.send('Target.createBrowserContext', { disposeOnDetach: true })
      this.defaultContextId = browserContextId
      this.contexts.set('agent', { id: browserContextId, created: Date.now() })
    }
    if (hadConnection) this.restarts++
    log.info(`connected to ${this.version} (${this.attachedTo})`)
    return conn
  }

  private resetState() {
    this.tabs.clear(); this.byTarget.clear(); this.targets.clear(); this.internalTargets.clear()
    this.current = undefined
    this.privileged.reset()
    this.contexts.clear()
    this.defaultContextId = undefined
  }

  private async verifyPid(conn: Connection, pid: number) {
    const info = await conn.send('SystemInfo.getProcessInfo').catch(() => null)
    const browser = info?.processInfo?.find((p: any) => p.type === 'browser')
    if (!browser || browser.id !== pid) {
      conn.close()
      throw new ToolError(`The DevTools endpoint isn't the Helm this server launched (pid ${browser?.id ?? 'unknown'}, expected ${pid}). Refusing to drive it.`, 'Another process holds that port. Use the default (a free port is picked automatically).')
    }
  }

  /** Component (dev) builds have DCHECKs on; a few CDP calls need care there. */
  private async detectDcheckBuild(conn: Connection): Promise<boolean> {
    if (this.launched) return isDevBuild(this.launched.executable)
    const info = await conn.send('SystemInfo.getProcessInfo').catch(() => null)
    const pid = info?.processInfo?.find((p: any) => p.type === 'browser')?.id
    if (!pid) return false
    try { return isDevBuild(execFileSync('ps', ['-o', 'comm=', '-p', String(pid)]).toString()) } catch { return false }
  }

  /**
   * Tells Helm an agent is working in (or needs the person at) a tab: Helm
   * keeps it painting and unthrottled and shows it in the tab strip. The
   * state expires after ttlSeconds, so nothing stays marked if we stop.
   * Fire-and-forget; older builds without the API are skipped.
   */
  async markTab(tab: Tab, state: 'working' | 'needs-you' | 'idle', ttlSeconds = 60) {
    if (this.agentStateSupported === false || this.cfg.bridge === false || tab.closed) return
    // HELM_MCP_AGENT_STATE=off sends nothing; =quiet skips 'working' (for
    // dev builds from before 2026-11-29, where it crashed the tab strip).
    const mode = process.env.HELM_MCP_AGENT_STATE ?? 'all'
    if (mode === 'off' || (state === 'working' && mode === 'quiet')) return
    const prev = this.lastAgentState.get(tab.targetId)
    if (state === 'working' && prev?.state === 'working' && Date.now() - prev.at < 20_000) return
    this.lastAgentState.set(tab.targetId, { state, at: Date.now() })
    try {
      const r = await this.privileged.ext<string>(`
        if (typeof chrome.helmPrivate?.setAgentTabState !== 'function') return 'unsupported'
        await chrome.helmPrivate.setAgentTabState(await helm.tabIdFor(args.t), args.s, { ttlSeconds: args.ttl })
        return 'ok'`, { t: tab.targetId, s: state, ttl: Math.max(1, Math.min(900, Math.round(ttlSeconds))) }, { fallback: false })
      if (r === 'unsupported') this.agentStateSupported = false
    } catch { /* agent contexts aren't visible to extensions; fine */ }
  }

  // --- secrets (logins) ------------------------------------------------------

  /** Scrubs a value from every output from now on (2FA codes, passwords). */
  rememberSecret(value: string) { if (value) this.secretValues.add(value) }

  arm(tab: Tab, secret: string, fieldBackendNodeId: number, sessionId: string) {
    this.secretValues.add(secret)
    let host = ''
    try { host = new URL(tab.url).host } catch {}
    this.armed.set(tab.targetId, { loaderId: tab.currentLoaderId, fieldBackendNodeId, sessionId, host })
  }

  /** True while the tab's current document is the one a password was filled into. */
  isArmed(tab: Tab): boolean {
    const a = this.armed.get(tab.targetId)
    return !!a && a.loaderId === tab.currentLoaderId
  }

  /** A tab whose page holds a filled password, if any. */
  anyArmed(): Tab | undefined {
    for (const t of this.tabs.values()) if (this.isArmed(t)) return t
    return undefined
  }

  /** Replaces filled passwords, and their common encodings, with dots. */
  redact(text: string): string {
    if (!this.secretValues.size || !text) return text
    let out = text
    for (const sv of this.secretValues) {
      if (sv.length < 3) continue
      const forms = new Set([sv, encodeURIComponent(sv), encodeURIComponent(sv).replace(/%20/g, '+'), new URLSearchParams({ x: sv }).toString().slice(2), JSON.stringify(sv).slice(1, -1), Buffer.from(sv).toString('base64'), sv.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')])
      for (const f of forms) if (f.length >= 3) out = out.split(f).join('••••••')
    }
    return out
  }

  /** Launches Helm on our profile, or reuses the instance we launched earlier. */
  private async launchOrReuse(): Promise<string> {
    const dir = this.profileDir
    // Kept in Helm MCP's own folder, so nothing is written into a profile.
    const stateFile = join(dataDir('instances'), createHash('sha1').update(dir).digest('hex').slice(0, 16) + '.json')
    if (existsSync(stateFile)) {
      try {
        const st = JSON.parse(readFileSync(stateFile, 'utf8'))
        const port: number | undefined = st.port ?? readActivePort(dir)?.port
        if (st.pid && isAlive(st.pid) && port) {
          const ws = await wsFromPort(port)
          this.launched = { proc: undefined as any, pid: st.pid, executable: st.executable, userDataDir: dir, wsUrl: ws, port }
          this.attachedTo = `Helm pid ${st.pid} on port ${port} (launched earlier with ${dir})`
          this.reused = true
          return ws
        }
      } catch (e) { log.debug('reuse failed', e) }
    }
    if (this.cfg.useMyProfile) {
      const owner = profileOwner(dir)
      if (owner) throw new ToolError(`Your Helm is open (pid ${owner}), so Helm MCP can't start it with agent access.`, 'Either quit Helm and retry (Helm MCP then starts it for you, with your tabs and logins), or turn on Settings > System > "Let AI agents control Helm" and run the server with --attach-user.')
      // Helm refuses a debugging port on your everyday profile unless you've
      // allowed agents in Settings (remote_debugging_server.cc), so ask first
      // instead of launching a Helm that never opens its port.
      const consent = everydayProfileConsent(dir)
      if (consent) throw new ToolError(consent, 'Open Helm, go to Settings > System, turn on "AI features" and "Let AI agents control Helm", quit Helm and retry. Or leave out --use-my-profile to use a separate agent profile.')
    }
    const l = await launchHelm({
      executable: this.cfg.executable,
      userDataDir: dir,
      port: undefined, // the launcher picks a free one
      headless: this.cfg.headless,
      mockKeychain: this.cfg.mockKeychain,
      webmcp: this.cfg.webmcp,
      extraArgs: this.cfg.extraArgs,
      logFile: this.cfg.launchLog,
    })
    this.launched = l
    this.reused = false
    writeFileSync(stateFile, JSON.stringify({ pid: l.pid, port: l.port, executable: l.executable, profile: dir, started: new Date().toISOString() }))
    this.attachedTo = `Helm pid ${l.pid} on port ${l.port} (profile ${dir})`
    return l.wsUrl
  }
  reused = false

  private onTarget(info: TargetInfo) {
    this.targets.set(info.targetId, info)
    const t = this.byTarget.get(info.targetId)
    if (t) { t.info = { ...t.info, ...info }; return }
    // Popups from tabs we drive get a handle right away so actions can report them.
    if (info.type === 'page' && info.openerId && this.byTarget.has(info.openerId) && !this.internalTargets.has(info.targetId)) this.tabFor(info)
  }

  private onTargetGone(targetId: string) {
    this.targets.delete(targetId)
    const t = this.byTarget.get(targetId)
    if (!t) return
    t.closed = true
    this.byTarget.delete(targetId)
    this.tabs.delete(t.handle)
    if (this.current === t) this.current = undefined
  }

  private tabFor(info: TargetInfo): Tab {
    let t = this.byTarget.get(info.targetId)
    if (t) return t
    t = new Tab(this, 't' + this.nextHandle++, info)
    t.dialogPolicy = this.defaultDialogPolicy
    this.byTarget.set(info.targetId, t)
    this.tabs.set(t.handle, t)
    return t
  }

  isTabTarget(info: TargetInfo): boolean {
    if (info.type !== 'page' || this.internalTargets.has(info.targetId)) return false
    if (info.url.startsWith('chrome-extension://' + (this.privileged.bridgeId ?? '-'))) return false
    if (info.url.startsWith('devtools://')) return false
    if (this.cfg.isolated && info.browserContextId !== this.defaultContextId) return false
    return true
  }

  /** Current page targets that are tabs, with handles. */
  async pageTargets(): Promise<Tab[]> {
    const conn = await this.ensure()
    const { targetInfos } = await conn.send('Target.getTargets')
    const live = new Set<string>()
    for (const info of targetInfos as TargetInfo[]) {
      this.targets.set(info.targetId, info)
      if (!this.isTabTarget(info)) continue
      // Our own short-lived privileged pages.
      if (INTERNAL_URL.test(info.url) && this.internalTargets.has(info.targetId)) continue
      live.add(info.targetId)
      const t = this.tabFor(info)
      t.info = { ...t.info, ...info }
    }
    for (const [id, t] of this.byTarget) if (!live.has(id)) { this.byTarget.delete(id); this.tabs.delete(t.handle); t.closed = true }
    return [...this.tabs.values()]
  }

  /** Resolves a tab handle (or the current tab) and attaches to it. */
  async tab(handle?: string): Promise<Tab> {
    await this.ensure()
    if (handle) {
      const h = handle.trim()
      let t = this.tabs.get(h)
      if (!t) {
        await this.pageTargets()
        t = this.tabs.get(h) ?? [...this.tabs.values()].find(x => x.targetId === h || x.targetId.startsWith(h))
      }
      if (!t) throw new ToolError(`No tab ${handle}.`, `Open tabs: ${[...this.tabs.keys()].join(', ') || 'none'}. Call tabs_list.`)
      await t.attach()
      this.current = t
      return t
    }
    if (this.current && !this.current.closed) { await this.current.attach(); return this.current }
    const tabs = await this.pageTargets()
    let pick: Tab | undefined
    const st = await this.privileged.state().catch(() => null)
    if (st) {
      const focusedWin = st.windows.find((w: any) => w.focused)?.id
      const active = st.tabs.find((x: any) => x.active && (focusedWin === undefined || x.windowId === focusedWin)) ?? st.tabs.find((x: any) => x.active)
      pick = tabs.find(t => t.targetId === active?.targetId)
    }
    pick ??= tabs[0]
    if (!pick) pick = await this.openTab({ url: 'about:blank' })
    await pick.attach()
    this.current = pick
    return pick
  }

  async openTab(o: { url: string; background?: boolean; newWindow?: boolean; contextId?: string; windowId?: number; timeoutMs?: number }): Promise<Tab> {
    const conn = await this.ensure()
    const contextId = o.contextId ?? this.defaultContextId
    let targetId: string
    if (o.windowId !== undefined && !contextId) {
      // Opening into a specific window needs the bridge.
      const r = await this.privileged.ext<{ targetId: string }>(`
        const t = await chrome.tabs.create({ windowId: args.windowId, url: 'about:blank', active: !args.background })
        for (let i = 0; i < 50; i++) { const x = (await chrome.debugger.getTargets()).find(x => x.tabId === t.id); if (x) return { targetId: x.id }; await new Promise(r => setTimeout(r, 20)) }
        throw new Error('tab target not found')`, { windowId: o.windowId, background: o.background })
      targetId = r.targetId
    } else {
      const r = await conn.send('Target.createTarget', {
        url: 'about:blank',
        background: o.background ?? false,
        // The first tab of a fresh browser context needs a window of its own.
        newWindow: o.newWindow ?? (!!contextId && ![...this.targets.values()].some(t => t.type === 'page' && t.browserContextId === contextId)),
        ...(contextId ? { browserContextId: contextId } : {}),
      })
      targetId = r.targetId
    }
    let info = this.targets.get(targetId)
    if (!info) info = (await conn.send('Target.getTargetInfo', { targetId })).targetInfo as TargetInfo
    const t = this.tabFor(info)
    await t.attach()
    if (o.url && o.url !== 'about:blank') {
      await navigateTab(t, o.url, 'load', o.timeoutMs ?? 30_000).catch(e => { t.notices.push(`Loading ${o.url} failed: ${e.message}`) })
    }
    if (!o.background) this.current = t
    return t
  }

  /** Applied to every tab when we attach: init scripts, routes, headers. */
  async applyTabSetup(tab: Tab) {
    const s = tab.session!
    await this.applySessionSetup(tab, s)
  }

  async applyFrameSetup(tab: Tab, child: Session) {
    await this.applySessionSetup(tab, child)
  }

  private async applySessionSetup(tab: Tab, s: Session) {
    const jobs: Promise<unknown>[] = []
    for (const sc of this.initScripts.values()) {
      if (sc.scope !== 'all' && sc.scope !== tab.handle) continue
      jobs.push(s.send('Page.addScriptToEvaluateOnNewDocument', { source: sc.source, ...(sc.world === 'isolated' ? { worldName: 'helm-mcp-init' } : {}), runImmediately: false })
        .then(r => { sc.ids.set(s.id, r.identifier) }).catch(() => {}))
    }
    if (Object.keys(this.extraHeaders).length) jobs.push(s.send('Network.setExtraHTTPHeaders', { headers: this.extraHeaders }).catch(() => {}))
    jobs.push(this.router.applyToSession(tab, s))
    await Promise.all(jobs)
  }

  async addInitScript(source: string, world: 'main' | 'isolated', scope: string): Promise<InitScript> {
    const sc: InitScript = { id: 's' + (++this.initSeq), source, world, scope, ids: new Map() }
    this.initScripts.set(sc.id, sc)
    const tabs = scope === 'all' ? [...this.tabs.values()].filter(t => t.session) : [await this.tab(scope)]
    for (const t of tabs) {
      for (const s of [t.session!, ...t.oopifs.values()]) {
        const r = await s.send('Page.addScriptToEvaluateOnNewDocument', { source, ...(world === 'isolated' ? { worldName: 'helm-mcp-init' } : {}) }).catch(() => null)
        if (r) sc.ids.set(s.id, r.identifier)
      }
    }
    return sc
  }

  async removeInitScript(id: string) {
    const sc = this.initScripts.get(id)
    if (!sc) throw new ToolError(`No init script ${id}.`, `Scripts: ${[...this.initScripts.keys()].join(', ') || 'none'}`)
    this.initScripts.delete(id)
    for (const [sid, ident] of sc.ids) {
      const s = this.conn?.sessions.get(sid)
      if (s) await s.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: ident }).catch(() => {})
    }
  }

  async setExtraHeaders(h: Record<string, string>) {
    this.extraHeaders = h
    for (const t of this.tabs.values()) {
      if (!t.session) continue
      for (const s of [t.session, ...t.oopifs.values()]) await s.send('Network.setExtraHTTPHeaders', { headers: h }).catch(() => {})
    }
  }

  async setDownloadDir(dir: string | undefined) {
    this.downloadDir = dir
    const conn = await this.ensure()
    const params: any = dir ? { behavior: 'allow', downloadPath: dir, eventsEnabled: true } : { behavior: 'default', eventsEnabled: true }
    await conn.send('Browser.setDownloadBehavior', params)
    for (const c of this.contexts.values()) await conn.send('Browser.setDownloadBehavior', { ...params, browserContextId: c.id }).catch(() => {})
  }

  /** Browser context id for a name from the contexts tool (or a raw id). */
  contextId(name: string): string {
    const c = this.contexts.get(name)
    if (c) return c.id
    for (const v of this.contexts.values()) if (v.id === name) return v.id
    throw new ToolError(`No browser context "${name}".`, `Create it with contexts action=create. Known: ${[...this.contexts.keys()].join(', ') || 'none'}`)
  }

  contextName(id: string): string {
    for (const [n, c] of this.contexts) if (c.id === id) return n
    return id.slice(0, 8)
  }

  /** Window id (shared with chrome.windows) for a tab's target. */
  async windowOf(targetId: string): Promise<number | undefined> {
    const conn = await this.ensure()
    const r = await conn.send('Browser.getWindowForTarget', { targetId }).catch(() => null)
    return r?.windowId
  }

  /** Called on exit. Quits Helm only if we launched it and closeOnExit is set. */
  async shutdown() {
    try {
      await this.privileged.closeAll()
      if (this.launched && this.cfg.closeOnExit && !this.reused) {
        await this.conn?.send('Browser.close', {}, '', 3000).catch(() => {})
        await sleep(300)
        if (isAlive(this.launched.pid)) { try { process.kill(this.launched.pid, 'SIGTERM') } catch {} }
      }
    } finally {
      this.conn?.close()
    }
  }
}

/** Navigates and waits; shared by navigate and tab_open. */
export async function navigateTab(tab: Tab, url: string, waitUntil: 'load' | 'domcontentloaded' | 'networkidle' | 'commit' | 'none', timeoutMs: number): Promise<{ status?: number; url: string }> {
  const s = await tab.attach()
  tab.assertNoDialog()
  let status: number | undefined
  const off = s.on('Network.responseReceived', (p) => { if (p.type === 'Document' && p.frameId === tab.mainFrameId && status === undefined) status = p.response.status })
  try {
    const r = await tab.raceDialog(s.send('Page.navigate', { url }, timeoutMs)).catch(e => {
      if (e instanceof CDPTimeoutError) throw new ToolError(`${new URL(url).host} did not start answering within ${Math.round(timeoutMs / 1000)} s.`, 'The site may be slow or unreachable from here. Retry with a longer timeout, or check the address.')
      throw e
    })
    if (r.errorText) throw new ToolError(`Could not load ${url}: ${r.errorText}`, /NAME_NOT_RESOLVED/.test(r.errorText) ? 'Check the address; the host does not resolve.' : /CONNECTION_REFUSED/.test(r.errorText) ? 'Nothing is listening at that address.' : undefined)
    if (r.loaderId) tab.currentLoaderId = r.loaderId
    if (r.loaderId && waitUntil !== 'commit') await tab.waitForLoad(waitUntil, timeoutMs, true)
    return { status, url: tab.url }
  } finally { off() }
}

/**
 * Why Helm will refuse agent access to the everyday profile in `dir`, or
 * undefined when it will allow it. Reads the profile folder's Local State:
 * "Let AI agents control Helm" (devtools.remote_debugging.user-enabled) must
 * be on, and AI features must not be off (helm.ai.off).
 */
export function everydayProfileConsent(dir: string): string | undefined {
  let state: any
  try { state = JSON.parse(readFileSync(join(dir, 'Local State'), 'utf8')) } catch { return undefined }
  if (state?.helm?.ai?.off === true) return 'AI features are off in your Helm, so it won\'t give Helm MCP access to your own profile.'
  if (state?.devtools?.remote_debugging?.['user-enabled'] !== true) return '"Let AI agents control Helm" is off in your Helm, so it won\'t give Helm MCP access to your own profile.'
  return undefined
}
