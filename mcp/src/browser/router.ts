// Request interception (CDP Fetch domain): block, mock, rewrite requests and
// rewrite responses. Routes apply per tab or to every tab, including
// cross-origin iframes, which have their own sessions.
import type { Session } from '../cdp/connection.js'
import { ToolError } from '../util/errors.js'
import { globToRegExp } from '../util/text.js'
import { log } from '../util/log.js'
import type { Helm } from './helm.js'
import type { Tab } from './tab.js'

export interface Route {
  id: string
  pattern: string
  scope: string // tab handle or 'all'
  resourceTypes?: string[]
  method?: string
  action: 'block' | 'fulfill' | 'continue' | 'modify_response'
  status?: number
  body?: string
  bodyBase64?: string
  contentType?: string
  responseHeaders?: Record<string, string>
  setRequestHeaders?: Record<string, string>
  removeRequestHeaders?: string[]
  url?: string
  newMethod?: string
  postData?: string
  replace?: { find: string; replace: string; regex?: boolean }[]
  times?: number
  hits: number
  re: RegExp
}

const RESOURCE_TYPES = ['Document', 'Stylesheet', 'Image', 'Media', 'Font', 'Script', 'TextTrack', 'XHR', 'Fetch', 'Prefetch', 'EventSource', 'WebSocket', 'Manifest', 'SignedExchange', 'Ping', 'CSPViolationReport', 'Preflight', 'FedCM', 'Other']

export class Router {
  readonly routes = new Map<string, Route>()
  private seq = 0
  private wired = new WeakSet<Session>()
  httpAuth?: { username: string; password: string }

  constructor(private helm: Helm) {}

  add(r: Omit<Route, 'id' | 'hits' | 're'>): Route {
    for (const t of r.resourceTypes ?? []) {
      if (!RESOURCE_TYPES.includes(t)) throw new ToolError(`Unknown resource type "${t}".`, `Use one of: ${RESOURCE_TYPES.join(', ')}`)
    }
    const route: Route = { ...r, id: 'r' + (++this.seq), hits: 0, re: globToRegExp(r.pattern) }
    this.routes.set(route.id, route)
    return route
  }

  remove(id: string) {
    if (id === 'all') { this.routes.clear(); return }
    if (!this.routes.delete(id)) throw new ToolError(`No route ${id}.`, `Routes: ${[...this.routes.keys()].join(', ') || 'none'}`)
  }

  private routesFor(tab: Tab) { return [...this.routes.values()].filter(r => r.scope === 'all' || r.scope === tab.handle) }

  /** (Re)applies Fetch interception patterns to every session of every attached tab. */
  async refresh() {
    for (const t of this.helm.tabs.values()) {
      if (!t.session) continue
      for (const s of [t.session, ...t.oopifs.values()]) await this.applyToSession(t, s)
    }
  }

  async applyToSession(tab: Tab, s: Session) {
    const routes = this.routesFor(tab)
    if (!routes.length && !this.httpAuth) {
      await s.send('Fetch.disable').catch(() => {})
      return
    }
    const patterns: any[] = []
    for (const r of routes) {
      const stage = r.action === 'modify_response' ? 'Response' : 'Request'
      if (r.resourceTypes?.length) for (const rt of r.resourceTypes) patterns.push({ urlPattern: r.pattern, resourceType: rt, requestStage: stage })
      else patterns.push({ urlPattern: r.pattern, requestStage: stage })
    }
    if (!patterns.length && this.httpAuth) patterns.push({ urlPattern: '*', requestStage: 'Request' })
    if (!this.wired.has(s)) {
      this.wired.add(s)
      s.on('Fetch.requestPaused', (e) => { this.onPaused(tab, s, e).catch(err => { log.debug('route failed', err); s.send('Fetch.continueRequest', { requestId: e.requestId }).catch(() => {}) }) })
      s.on('Fetch.authRequired', (e) => {
        const a = this.httpAuth
        s.send('Fetch.continueWithAuth', { requestId: e.requestId, authChallengeResponse: a ? { response: 'ProvideCredentials', username: a.username, password: a.password } : { response: 'Default' } }).catch(() => {})
      })
    }
    await s.send('Fetch.enable', { patterns, handleAuthRequests: !!this.httpAuth })
  }

  private match(tab: Tab, e: any, responseStage: boolean): Route | undefined {
    for (const r of this.routesFor(tab)) {
      if ((r.action === 'modify_response') !== responseStage) continue
      if (r.times !== undefined && r.hits >= r.times) continue
      if (r.method && r.method.toUpperCase() !== e.request.method) continue
      if (r.resourceTypes?.length && !r.resourceTypes.includes(e.resourceType)) continue
      if (!r.re.test(e.request.url)) continue
      return r
    }
    return undefined
  }

  private async onPaused(tab: Tab, s: Session, e: any) {
    const responseStage = e.responseStatusCode !== undefined || e.responseErrorReason !== undefined
    const r = this.match(tab, e, responseStage)
    if (!r) {
      if (responseStage) await s.send('Fetch.continueResponse', { requestId: e.requestId }).catch(() => s.send('Fetch.continueRequest', { requestId: e.requestId }))
      else await s.send('Fetch.continueRequest', { requestId: e.requestId })
      return
    }
    r.hits++
    switch (r.action) {
      case 'block':
        await s.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'BlockedByClient' })
        return
      case 'fulfill': {
        const headers = { ...(r.contentType ? { 'Content-Type': r.contentType } : {}), ...(r.responseHeaders ?? {}) }
        await s.send('Fetch.fulfillRequest', {
          requestId: e.requestId,
          responseCode: r.status ?? 200,
          responseHeaders: Object.entries(headers).map(([name, value]) => ({ name, value })),
          body: r.bodyBase64 ?? Buffer.from(r.body ?? '').toString('base64'),
        })
        return
      }
      case 'continue': {
        let headers: { name: string; value: string }[] | undefined
        if (r.setRequestHeaders || r.removeRequestHeaders) {
          const h: Record<string, string> = {}
          for (const [k, v] of Object.entries(e.request.headers as Record<string, string>)) h[k.toLowerCase()] = v
          for (const k of r.removeRequestHeaders ?? []) delete h[k.toLowerCase()]
          for (const [k, v] of Object.entries(r.setRequestHeaders ?? {})) h[k.toLowerCase()] = v
          headers = Object.entries(h).map(([name, value]) => ({ name, value }))
        }
        await s.send('Fetch.continueRequest', {
          requestId: e.requestId,
          ...(r.url ? { url: r.url } : {}),
          ...(r.newMethod ? { method: r.newMethod } : {}),
          ...(r.postData !== undefined ? { postData: Buffer.from(r.postData).toString('base64') } : {}),
          ...(headers ? { headers } : {}),
        })
        return
      }
      case 'modify_response': {
        let body = ''
        try {
          const b = await s.send('Fetch.getResponseBody', { requestId: e.requestId })
          body = b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body
        } catch {
          await s.send('Fetch.continueResponse', { requestId: e.requestId }).catch(() => {})
          return
        }
        for (const rep of r.replace ?? []) {
          body = rep.regex ? body.replace(new RegExp(rep.find, 'g'), rep.replace) : body.split(rep.find).join(rep.replace)
        }
        if (r.body !== undefined) body = r.body
        const hdrs: { name: string; value: string }[] = (e.responseHeaders ?? []).filter((h: any) => !/^content-length$|^content-encoding$/i.test(h.name))
        for (const [name, value] of Object.entries(r.responseHeaders ?? {})) {
          const i = hdrs.findIndex(h => h.name.toLowerCase() === name.toLowerCase())
          if (i >= 0) hdrs[i] = { name, value }; else hdrs.push({ name, value })
        }
        await s.send('Fetch.fulfillRequest', { requestId: e.requestId, responseCode: r.status ?? e.responseStatusCode ?? 200, responseHeaders: hdrs, body: Buffer.from(body).toString('base64') })
        return
      }
    }
  }
}
