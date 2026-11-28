// Keeps the last requests of a tab (and its OOPIFs) for network_requests,
// and counts in-flight requests for network-idle waits.
import type { Session } from '../cdp/connection.js'

export interface RequestEntry {
  id: string
  sessionId: string
  url: string
  method: string
  type: string
  status?: number
  statusText?: string
  mimeType?: string
  size?: number
  start: number
  end?: number
  failed?: string
  fromCache?: boolean
  requestHeaders?: Record<string, string>
  responseHeaders?: Record<string, string>
  postData?: string
  hasPostData?: boolean
  remoteAddress?: string
  blockedReason?: string
  frameId?: string
}

const MAX = 1500
// Long-lived connections that never "finish" must not block idle waits.
const IGNORE_FOR_IDLE = new Set(['WebSocket', 'EventSource'])

export class NetworkLog {
  readonly entries = new Map<string, RequestEntry>()
  /** requestId -> entry key. Ids are matched across sessions on purpose: an
   *  OOPIF's navigation starts in the parent session and ends in the child. */
  private live = new Map<string, string>()
  private lastActivity = Date.now()
  seq = 0

  wire(s: Session) {
    s.on('Network.requestWillBeSent', (p) => {
      const key = s.id + ':' + p.requestId
      const prev = this.entries.get(key)
      // A redirect reuses the request id; keep the hop as its own row.
      if (prev && p.redirectResponse) {
        prev.status = p.redirectResponse.status
        prev.statusText = p.redirectResponse.statusText
        prev.end = Date.now()
        this.entries.delete(key)
        this.entries.set(key + ':r' + (++this.seq), prev)
      }
      this.entries.set(key, {
        id: p.requestId,
        sessionId: s.id,
        url: p.request.url,
        method: p.request.method,
        type: p.type ?? 'Other',
        start: Date.now(),
        requestHeaders: p.request.headers,
        postData: p.request.postData,
        hasPostData: p.request.hasPostData,
        frameId: p.frameId,
      })
      if (!IGNORE_FOR_IDLE.has(p.type)) this.live.set(p.requestId, key)
      this.lastActivity = Date.now()
      this.trim()
    })
    s.on('Network.responseReceived', (p) => {
      const e = this.entries.get(s.id + ':' + p.requestId)
      if (!e) return
      e.status = p.response.status
      e.statusText = p.response.statusText
      e.mimeType = p.response.mimeType
      e.responseHeaders = p.response.headers
      e.fromCache = p.response.fromDiskCache || p.response.fromServiceWorker || p.response.fromPrefetchCache
      e.remoteAddress = p.response.remoteIPAddress
      if (p.type) e.type = p.type
    })
    s.on('Network.loadingFinished', (p) => {
      const key = s.id + ':' + p.requestId
      const e = this.entries.get(key)
      if (e) { e.end = Date.now(); e.size = p.encodedDataLength }
      this.live.delete(p.requestId)
      this.lastActivity = Date.now()
    })
    s.on('Network.loadingFailed', (p) => {
      const key = s.id + ':' + p.requestId
      const e = this.entries.get(key)
      if (e) { e.end = Date.now(); e.failed = p.canceled ? 'canceled' : p.errorText; e.blockedReason = p.blockedReason }
      this.live.delete(p.requestId)
      this.lastActivity = Date.now()
    })
    s.on('Network.webSocketCreated', (p) => {
      this.entries.set(s.id + ':' + p.requestId, { id: p.requestId, sessionId: s.id, url: p.url, method: 'GET', type: 'WebSocket', start: Date.now() })
    })
    s.onDetached(() => {
      for (const [id, k] of this.live) if (k.startsWith(s.id + ':')) this.live.delete(id)
    })
  }

  private trim() {
    if (this.entries.size <= MAX) return
    const drop = this.entries.size - MAX
    let i = 0
    for (const k of this.entries.keys()) { if (i++ >= drop) break; this.entries.delete(k) }
  }

  inflight(): number {
    // Requests stuck for over 30 s (long polls) don't count.
    const now = Date.now()
    let n = 0
    for (const k of this.live.values()) { const e = this.entries.get(k); if (e && now - e.start < 30_000) n++ }
    return n
  }
  inflightUrls(): string[] { return [...this.live.values()].map(k => this.entries.get(k)?.url ?? '').filter(Boolean) }
  quietFor(): number { return Date.now() - this.lastActivity }
  /** An OOPIF took over its frame: its document request finished elsewhere. */
  finishFrameDocument(frameId: string) {
    for (const [id, k] of this.live) { const e = this.entries.get(k); if (e?.frameId === frameId && e.type === 'Document') { e.end ??= Date.now(); this.live.delete(id) } }
  }
  clear() { this.entries.clear(); this.live.clear() }
  list(): RequestEntry[] { return [...this.entries.values()] }
}
