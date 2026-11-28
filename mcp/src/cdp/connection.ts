// A minimal Chrome DevTools Protocol client over one browser-level WebSocket.
// Every target is reached through a flattened session (Target.attachToTarget
// with flatten: true), so there is exactly one socket per Helm.
import { log } from '../util/log.js'

export class CDPError extends Error {
  constructor(
    readonly method: string,
    readonly code: number,
    message: string,
    readonly data?: string,
  ) {
    super(`${method}: ${message}${data ? ` (${data})` : ''}`)
  }
}

export class CDPTimeoutError extends Error {
  constructor(readonly method: string, readonly ms: number) {
    super(`${method} timed out after ${ms} ms`)
  }
}

export class CDPClosedError extends Error {
  constructor(message = 'The connection to Helm closed') {
    super(message)
  }
}

type Handler = (params: any) => void
interface Pending {
  resolve: (v: any) => void
  reject: (e: Error) => void
  method: string
  sessionId: string
  timer?: NodeJS.Timeout
}

export const DEFAULT_TIMEOUT = 30_000
const SLOW_LOG = !!(process.env.HELM_MCP_DEBUG || process.env.HELM_MCP_LOG)

export class Connection {
  private ws: WebSocket
  private nextId = 0
  private pending = new Map<number, Pending>()
  // sessionId ('' = browser) -> method -> handlers
  private handlers = new Map<string, Map<string, Set<Handler>>>()
  private anyHandlers = new Set<(method: string, params: any, sessionId: string) => void>()
  readonly sessions = new Map<string, Session>()
  readonly browser: Session
  closed = false
  private closeListeners = new Set<() => void>()

  private constructor(ws: WebSocket, readonly url: string) {
    this.ws = ws
    this.browser = new Session(this, '', '', 'browser')
    ws.onmessage = (e: MessageEvent) => this.onMessage(typeof e.data === 'string' ? e.data : Buffer.from(e.data as ArrayBuffer).toString('utf8'))
    ws.onclose = () => this.onClose()
    ws.onerror = () => {}
  }

  static async connect(url: string, timeoutMs = 15_000): Promise<Connection> {
    const ws = new WebSocket(url)
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => {
        try { ws.close() } catch {}
        reject(new Error(`Timed out connecting to ${url}. If Helm is in approval mode, accept the "Allow remote debugging?" prompt in Helm.`))
      }, timeoutMs)
      ws.onopen = () => { clearTimeout(t); resolve() }
      ws.onerror = (ev: Event) => { clearTimeout(t); reject(new Error(`Could not connect to ${url}: ${(ev as any).message ?? 'connection refused'}`)) }
      ws.onclose = () => { clearTimeout(t); reject(new Error(`Helm closed the DevTools connection to ${url} (was the connection declined?)`)) }
    })
    return new Connection(ws, url)
  }

  private onMessage(raw: string) {
    let msg: any
    try { msg = JSON.parse(raw) } catch { return }
    if (msg.id !== undefined) {
      const p = this.pending.get(msg.id)
      if (!p) return
      this.pending.delete(msg.id)
      if (p.timer) clearTimeout(p.timer)
      if (msg.error) p.reject(new CDPError(p.method, msg.error.code, msg.error.message, msg.error.data))
      else p.resolve(msg.result)
      return
    }
    const sessionId: string = msg.sessionId ?? ''
    const { method, params } = msg
    if (method === 'Inspector.targetCrashed' && sessionId) {
      // A crashed renderer never answers: fail its pending commands now.
      for (const [id, p] of this.pending) if (p.sessionId === sessionId) {
        this.pending.delete(id)
        if (p.timer) clearTimeout(p.timer)
        p.reject(new CDPClosedError('The page crashed (its renderer process died). Reload the tab to continue.'))
      }
    }
    if (method === 'Target.detachedFromTarget') {
      const s = this.sessions.get(params.sessionId)
      if (s) { s.detached = true; this.sessions.delete(params.sessionId); s.emitDetached() }
    }
    const byMethod = this.handlers.get(sessionId)?.get(method)
    if (byMethod) for (const h of [...byMethod]) {
      try { h(params) } catch (e) { log.error(`handler for ${method} threw`, e) }
    }
    for (const h of this.anyHandlers) {
      try { h(method, params, sessionId) } catch {}
    }
  }

  private onClose() {
    if (this.closed) return
    this.closed = true
    for (const [, p] of this.pending) { if (p.timer) clearTimeout(p.timer); p.reject(new CDPClosedError()) }
    this.pending.clear()
    for (const s of this.sessions.values()) { s.detached = true; s.emitDetached() }
    for (const l of this.closeListeners) l()
  }

  onClosed(fn: () => void) { this.closeListeners.add(fn); return () => this.closeListeners.delete(fn) }

  send<T = any>(method: string, params: object = {}, sessionId = '', timeoutMs = DEFAULT_TIMEOUT): Promise<T> {
    if (this.closed) return Promise.reject(new CDPClosedError())
    const id = ++this.nextId
    const t0 = SLOW_LOG ? performance.now() : 0
    return new Promise<T>((resolve, reject) => {
      const p: Pending = SLOW_LOG
        ? { resolve: (v) => { const ms = performance.now() - t0; if (ms > 700) log.debug(`slow CDP ${method} ${Math.round(ms)} ms`); resolve(v) }, reject, method, sessionId }
        : { resolve, reject, method, sessionId }
      if (timeoutMs > 0) p.timer = setTimeout(() => { this.pending.delete(id); reject(new CDPTimeoutError(method, timeoutMs)) }, timeoutMs)
      this.pending.set(id, p)
      const msg: any = { id, method, params }
      if (sessionId) msg.sessionId = sessionId
      this.ws.send(JSON.stringify(msg))
    })
  }

  on(sessionId: string, method: string, h: Handler): () => void {
    let m = this.handlers.get(sessionId)
    if (!m) this.handlers.set(sessionId, (m = new Map()))
    let set = m.get(method)
    if (!set) m.set(method, (set = new Set()))
    set.add(h)
    return () => set!.delete(h)
  }

  onAny(h: (method: string, params: any, sessionId: string) => void) { this.anyHandlers.add(h); return () => this.anyHandlers.delete(h) }

  dropSessionHandlers(sessionId: string) { this.handlers.delete(sessionId) }

  async attach(targetId: string, type = 'page'): Promise<Session> {
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true })
    return this.adopt(sessionId, targetId, type)
  }

  adopt(sessionId: string, targetId: string, type: string): Session {
    let s = this.sessions.get(sessionId)
    if (!s) { s = new Session(this, sessionId, targetId, type); this.sessions.set(sessionId, s) }
    return s
  }

  close() {
    try { this.ws.close() } catch {}
    this.onClose()
  }
}

export class Session {
  detached = false
  private detachListeners = new Set<() => void>()
  constructor(readonly conn: Connection, readonly id: string, readonly targetId: string, readonly type: string) {}

  send<T = any>(method: string, params: object = {}, timeoutMs = DEFAULT_TIMEOUT): Promise<T> {
    if (this.detached) return Promise.reject(new CDPClosedError(`The ${this.type} target is gone (closed or crashed)`))
    return this.conn.send<T>(method, params, this.id, timeoutMs)
  }

  on(method: string, h: Handler) { return this.conn.on(this.id, method, h) }

  /** Resolves with the first event matching `pred`, or rejects after `timeoutMs`. */
  waitFor<T = any>(method: string, pred: (p: T) => boolean = () => true, timeoutMs = DEFAULT_TIMEOUT): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const off = this.on(method, (p) => { if (pred(p)) { cleanup(); resolve(p) } })
      const offDetach = this.onDetached(() => { cleanup(); reject(new CDPClosedError(`The ${this.type} target went away while waiting for ${method}`)) })
      const t = timeoutMs > 0 ? setTimeout(() => { cleanup(); reject(new CDPTimeoutError(method, timeoutMs)) }, timeoutMs) : undefined
      const cleanup = () => { off(); offDetach(); if (t) clearTimeout(t) }
    })
  }

  onDetached(fn: () => void) { this.detachListeners.add(fn); return () => { this.detachListeners.delete(fn) } }
  emitDetached() {
    for (const f of this.detachListeners) { try { f() } catch {} }
    this.detachListeners.clear()
    this.conn.dropSessionHandlers(this.id)
  }

  async detach() {
    if (this.detached) return
    await this.conn.send('Target.detachFromTarget', { sessionId: this.id }).catch(() => {})
  }
}
