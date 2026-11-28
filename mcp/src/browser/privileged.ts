// Privileged contexts: where the server runs chrome.* and Helm's private
// APIs that CDP itself doesn't offer.
//
// 1. The Helm MCP Bridge extension (bridge/), installed over CDP with
//    Extensions.loadUnpacked and opened as a hidden page: chrome.tabs,
//    tabGroups, windows, bookmarks, history, downloads, browsingData,
//    sessions, management, contentSettings, topSites.
// 2. Helm's own WebUI pages opened as hidden targets (no tab, no window):
//    chrome://password-manager (settingsPrivate, passwordsPrivate),
//    chrome://extensions (developerPrivate, management), chrome://history,
//    chrome://bookmarks (bookmarks, tabs, windows), chrome://downloads.
// 3. chrome://settings, which crashes Helm as a hidden target (SettingsUI
//    needs a tab), so it opens as a background tab and closes again.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { dataDir } from '../util/paths.js'
import type { Session } from '../cdp/connection.js'
import { ToolError } from '../util/errors.js'
import { log } from '../util/log.js'
import { sleep, withTimeout } from '../util/async.js'
import type { Helm } from './helm.js'

declare const __BRIDGE_FILES__: Record<string, string> | undefined

export const BRIDGE_ID = 'idcnmfnbnnofbakinbcdaimipiiibpdf'

export type WebUIPage = 'passwords' | 'extensions' | 'history' | 'bookmarks' | 'downloads' | 'settings'
const WEBUI_URL: Record<WebUIPage, string> = {
  passwords: 'chrome://password-manager/passwords',
  extensions: 'chrome://extensions/',
  history: 'chrome://history/',
  bookmarks: 'chrome://bookmarks/',
  downloads: 'chrome://downloads/',
  settings: 'chrome://settings/',
}
// What each page must expose before we use it.
const WEBUI_READY: Record<WebUIPage, string> = {
  passwords: 'typeof chrome.settingsPrivate === "object" && typeof chrome.passwordsPrivate === "object"',
  extensions: 'typeof chrome.developerPrivate === "object"',
  history: 'document.readyState === "complete"',
  bookmarks: 'typeof chrome.bookmarks === "object"',
  downloads: 'document.readyState === "complete"',
  settings: 'document.readyState === "complete"',
}
const IDLE_CLOSE_MS: Record<WebUIPage, number> = { passwords: 120_000, extensions: 120_000, history: 120_000, bookmarks: 120_000, downloads: 120_000, settings: 8_000 }

interface PageHandle { targetId: string; session: Session; timer?: NodeJS.Timeout; hidden: boolean }

function bridgeDir(): string {
  return dataDir('bridge')
}

/** Writes the bundled bridge files to a folder Helm can read without a privacy prompt. */
function materializeBridge(): string {
  const files = typeof __BRIDGE_FILES__ !== 'undefined' ? __BRIDGE_FILES__ : undefined
  const dir = bridgeDir()
  if (!files) {
    // Running from source: use the repo copy.
    const src = new URL('../../bridge/', import.meta.url).pathname
    if (existsSync(join(src, 'manifest.json'))) return src
    throw new Error('bridge files missing')
  }
  mkdirSync(dir, { recursive: true })
  for (const [name, body] of Object.entries(files)) {
    const p = join(dir, name)
    if (!existsSync(p) || readFileSync(p, 'utf8') !== body) writeFileSync(p, body)
  }
  return dir
}

export function bridgeHash(): string {
  const files = typeof __BRIDGE_FILES__ !== 'undefined' ? __BRIDGE_FILES__ : {}
  return createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 8)
}

export class Privileged {
  bridgeId?: string
  /** True when Helm ships the bridge itself (no Extensions.loadUnpacked). */
  bridgeBuiltIn = false
  bridgeError?: string
  private bridgeSession?: Session
  private bridgeLoading?: Promise<Session | null>
  private pages = new Map<WebUIPage, PageHandle>()
  private opening = new Map<WebUIPage, Promise<PageHandle>>()

  constructor(private helm: Helm) {}

  reset() {
    this.bridgeSession = undefined
    this.bridgeLoading = undefined
    this.bridgeId = undefined
    this.bridgeError = undefined
    this.bridgeBuiltIn = false
    for (const p of this.pages.values()) if (p.timer) clearTimeout(p.timer)
    this.pages.clear()
    this.opening.clear()
  }

  /** The bridge page's session, installing the extension on first use. Null if unavailable. */
  async bridge(): Promise<Session | null> {
    if (this.helm.cfg.bridge === false) return null
    if (this.bridgeSession && !this.bridgeSession.detached) return this.bridgeSession
    if (this.bridgeError) return null
    if (!this.bridgeLoading) this.bridgeLoading = this.loadBridge().finally(() => { this.bridgeLoading = undefined })
    return this.bridgeLoading
  }

  /** Opens the bridge page hidden; resolves to its session once `helm` exists, else null. */
  private async openBridgePage(id: string, tries: number): Promise<Session | null> {
    const conn = this.helm.conn!
    const { targetId } = await conn.send('Target.createTarget', { url: `chrome-extension://${id}/bridge.html`, background: true, hidden: true })
    this.helm.internalTargets.add(targetId)
    const s = await conn.attach(targetId, 'bridge')
    for (let i = 0; i < tries; i++) {
      const r = await s.send('Runtime.evaluate', { expression: 'typeof globalThis.helm === "object" && typeof chrome.tabs === "object"', returnByValue: true }).catch(() => null)
      if (r?.result?.value) return s
      await sleep(50)
    }
    await conn.send('Target.closeTarget', { targetId }).catch(() => {})
    return null
  }

  private async loadBridge(): Promise<Session | null> {
    const conn = await this.helm.ensure()
    try {
      // Newer Helm builds ship the bridge as a hidden component extension
      // with this id. Use it when it answers; otherwise install our copy.
      // Keep a copy installed in an earlier session current on disk.
      try { materializeBridge() } catch {}
      let s = await this.openBridgePage(BRIDGE_ID, 10).catch(() => null)
      if (s) {
        const it = await s.send('Runtime.evaluate', { expression: 'chrome.management.getSelf().then(x => x.installType)', awaitPromise: true, returnByValue: true }).catch(() => null)
        this.bridgeBuiltIn = it?.result?.value !== 'development'
      } else {
        const dir = materializeBridge()
        const { id } = await withTimeout(conn.send('Extensions.loadUnpacked', { path: dir, enableInIncognito: true }, '', 20_000), 20_000, 'Installing the bridge extension')
        s = await this.openBridgePage(id, 50)
        if (!s) throw new Error('the bridge page did not start')
      }
      this.bridgeId = BRIDGE_ID
      this.bridgeSession = s
      s.onDetached(() => { if (this.bridgeSession === s) this.bridgeSession = undefined })
      log.info(`bridge extension ready (${this.bridgeBuiltIn ? 'built into Helm' : 'unpacked copy'})`)
      return s
    } catch (e: any) {
      this.bridgeError = e.message
      log.warn('bridge unavailable, falling back to WebUI pages:', e.message)
      return null
    }
  }

  /**
   * Runs `body` (an async function body with `args` in scope) in the bridge,
   * or in chrome://bookmarks when `fallback` allows (it has chrome.tabs,
   * chrome.windows and chrome.bookmarks, but not tabGroups and the rest).
   */
  async ext<T = any>(body: string, args: any = {}, opts: { fallback?: boolean; need?: string } = {}): Promise<T> {
    const s = await this.bridge()
    if (s) return this.run<T>(s, body, args)
    if (opts.fallback !== false) {
      const p = await this.page('bookmarks')
      try { return await this.run<T>(p.session, body, args) } finally { this.touch('bookmarks') }
    }
    throw new ToolError(`${opts.need ?? 'This'} needs the Helm MCP Bridge extension, which could not be installed: ${this.bridgeError ?? 'disabled'}.`, 'Run without --no-bridge, or use a Helm build that allows Extensions.loadUnpacked.')
  }

  async run<T>(s: Session, body: string, args: any, timeoutMs = 30_000): Promise<T> {
    const r = await s.send('Runtime.evaluate', {
      expression: `(async (args) => { ${body} })(${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    }, timeoutMs)
    if (r.exceptionDetails) {
      const msg = r.exceptionDetails.exception?.description ?? r.exceptionDetails.text
      throw new ToolError(String(msg).split('\n')[0].replace(/^Error: /, ''))
    }
    return r.result.value as T
  }

  /** Tabs, windows and groups from the bridge (null without it). */
  async state(): Promise<{ tabs: any[]; windows: any[]; groups: any[] } | null> {
    const s = await this.bridge()
    if (!s) return null
    return this.run(s, 'return await helm.state()', {})
  }

  /** Runs `body` in a Helm WebUI page. */
  async inPage<T = any>(page: WebUIPage, body: string, args: any = {}, timeoutMs = 30_000): Promise<T> {
    const p = await this.page(page)
    try {
      return await this.run<T>(p.session, body, args, timeoutMs)
    } finally { this.touch(page) }
  }

  private touch(page: WebUIPage) {
    const p = this.pages.get(page)
    if (!p) return
    if (p.timer) clearTimeout(p.timer)
    p.timer = setTimeout(() => { this.closePage(page).catch(() => {}) }, IDLE_CLOSE_MS[page])
    p.timer.unref?.()
  }

  async page(page: WebUIPage): Promise<PageHandle> {
    const have = this.pages.get(page)
    if (have && !have.session.detached) return have
    const pending = this.opening.get(page)
    if (pending) return pending
    const job = this.openPage(page).finally(() => this.opening.delete(page))
    this.opening.set(page, job)
    return job
  }

  private async openPage(page: WebUIPage): Promise<PageHandle> {
    const conn = await this.helm.ensure()
    // Settings can't live in a hidden target (Helm crashes), so it gets a
    // background tab in the default profile.
    const hidden = page !== 'settings'
    const { targetId } = await conn.send('Target.createTarget', { url: WEBUI_URL[page], background: true, ...(hidden ? { hidden: true } : {}) })
    this.helm.internalTargets.add(targetId)
    const session = await conn.attach(targetId, 'webui')
    for (let i = 0; i < 100; i++) {
      const r = await session.send('Runtime.evaluate', { expression: WEBUI_READY[page], returnByValue: true }).catch(() => null)
      if (r?.result?.value === true) break
      await sleep(50)
    }
    const h: PageHandle = { targetId, session, hidden }
    this.pages.set(page, h)
    session.onDetached(() => { if (this.pages.get(page) === h) this.pages.delete(page) })
    this.touch(page)
    return h
  }

  async closePage(page: WebUIPage) {
    const p = this.pages.get(page)
    if (!p) return
    this.pages.delete(page)
    if (p.timer) clearTimeout(p.timer)
    await this.helm.conn?.send('Target.closeTarget', { targetId: p.targetId }).catch(() => {})
  }

  async closeAll() {
    for (const page of [...this.pages.keys()]) await this.closePage(page)
  }
}
