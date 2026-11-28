import { z } from 'zod'
import { tool, tabArg, lines, fmtJson, assertNoSecret } from './registry.js'
import { ToolError } from '../util/errors.js'
import { truncate, bytes, globToRegExp, shortUrl } from '../util/text.js'
import type { RequestEntry } from '../browser/network-log.js'

function row(e: RequestEntry): string {
  const status = e.failed ? `FAILED ${e.failed}${e.blockedReason ? ` (${e.blockedReason})` : ''}` : e.status ?? '…'
  const ms = e.end ? `${e.end - e.start} ms` : 'pending'
  return `${e.id} ${e.method} ${status} ${e.type} ${shortUrl(e.url, 120)} ${e.size !== undefined ? bytes(e.size) : ''} ${ms}${e.fromCache ? ' (cache)' : ''}`
}

tool({
  name: 'network_requests',
  title: 'Network log',
  toolset: 'network',
  description: 'Lists the requests a tab made since Helm MCP attached to it (newest last), filtered by URL, type or status. Pass requestId for one request\'s headers, request body and response body.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    filter: z.string().optional().describe('URL substring, or a glob with *.'),
    type: z.string().optional().describe('Resource type: Document, XHR, Fetch, Script, Stylesheet, Image, Font, Media, WebSocket, Other.'),
    failedOnly: z.boolean().optional(),
    minStatus: z.number().int().optional().describe('e.g. 400 for errors only.'),
    limit: z.number().int().min(1).max(500).optional(),
    requestId: z.string().optional().describe('Show full details of this request.'),
    clear: z.boolean().optional().describe('Empty the log after reading.'),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    if (a.requestId) {
      assertNoSecret(t, 'Reading request bodies')
      const e = t.network.list().find(x => x.id === a.requestId)
      if (!e) throw new ToolError(`No request ${a.requestId} in ${t.handle}'s log.`)
      const s = ctx.helm.conn!.sessions.get(e.sessionId) ?? t.session!
      let body = ''
      try {
        const b = await s.send('Network.getResponseBody', { requestId: e.id })
        body = b.base64Encoded ? (/^(text|application\/(json|javascript|xml))/.test(e.mimeType ?? '') ? Buffer.from(b.body, 'base64').toString('utf8') : `(${bytes(Buffer.from(b.body, 'base64').length)} of binary ${e.mimeType})`) : b.body
      } catch (err: any) { body = `(body unavailable: ${err.message.replace(/^Network.getResponseBody: /, '')})` }
      let post = e.postData
      if (!post && e.hasPostData) post = (await s.send('Network.getRequestPostData', { requestId: e.id }).catch(() => null))?.postData
      return t.redact(lines(row(e), `URL: ${e.url}`, e.remoteAddress ? `Server: ${e.remoteAddress}` : '',
        'Request headers:', fmtJson(e.requestHeaders ?? {}, 4000),
        post ? `Request body:\n${truncate(t.redact(post), 8000)}` : '',
        e.responseHeaders ? `Response headers:\n${fmtJson(e.responseHeaders, 4000)}` : '',
        `Response body:\n${truncate(t.redact(body), 30_000)}`))
    }
    const re = a.filter?.includes('*') ? globToRegExp(a.filter) : undefined
    let list = t.network.list().filter(e =>
      (!a.filter || (re ? re.test(e.url) : e.url.includes(a.filter))) &&
      (!a.type || e.type.toLowerCase() === a.type.toLowerCase()) &&
      (!a.failedOnly || !!e.failed) &&
      (!a.minStatus || (e.status ?? 0) >= a.minStatus || !!e.failed))
    const total = list.length
    list = list.slice(-(a.limit ?? 60))
    if (a.clear) t.network.clear()
    if (!list.length) return `No matching requests on ${t.handle} (the log starts when Helm MCP first touched the tab; reload to capture a page load).`
    return t.redact(lines(`${total} matching requests on ${t.handle}${total > list.length ? `, last ${list.length}` : ''}:`, list.map(row), 'Pass requestId for headers and bodies.'))
  },
})

tool({
  name: 'network_route',
  title: 'Intercept requests',
  toolset: 'network',
  description: [
    'Intercepts requests whose URL matches a glob (* and ?) in a tab or in all tabs, including cross-origin iframes.',
    'do: "block" fails them; "fulfill" answers with your status/body/headers without touching the network; "continue" sends them on with a changed URL, method, body or headers;',
    '"modify_response" lets the real response through after find/replace edits (or a new body). Returns a route id for network_routes.',
  ].join(' '),
  schema: {
    pattern: z.string().describe('URL glob, e.g. "*://*.doubleclick.net/*" or "https://api.example.com/v1/*".'),
    do: z.enum(['block', 'fulfill', 'continue', 'modify_response']),
    tab: tabArg,
    allTabs: z.boolean().optional().describe('Apply to every tab (and new ones).'),
    resourceTypes: z.array(z.string()).optional().describe('Only these types: Document, Script, XHR, Fetch, Image, Stylesheet, Font, Media, Other…'),
    method: z.string().optional().describe('Only this HTTP method.'),
    status: z.number().int().min(100).max(599).optional().describe('fulfill/modify_response: status code.'),
    body: z.string().optional().describe('fulfill: response body. modify_response: replaces the whole body.'),
    contentType: z.string().optional().describe('fulfill: Content-Type (e.g. application/json).'),
    responseHeaders: z.record(z.string(), z.string()).optional(),
    setRequestHeaders: z.record(z.string(), z.string()).optional().describe('continue: headers to add or override.'),
    removeRequestHeaders: z.array(z.string()).optional().describe('continue: headers to drop.'),
    url: z.string().optional().describe('continue: send to this URL instead.'),
    newMethod: z.string().optional(),
    postData: z.string().optional().describe('continue: replace the request body.'),
    replace: z.array(z.object({ find: z.string(), replace: z.string(), regex: z.boolean().optional() })).optional().describe('modify_response: edits to the body.'),
    times: z.number().int().positive().optional().describe('Stop after this many matches.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    let scope = 'all'
    if (!a.allTabs) { const t = await h.tab(a.tab); scope = t.handle; assertNoSecret(t, 'Adding request routes') }
    // A route could redirect a sign-in request carrying a filled password.
    else for (const t of h.tabs.values()) assertNoSecret(t, 'Adding request routes')
    const r = h.router.add({ pattern: a.pattern, scope, action: a.do, resourceTypes: a.resourceTypes, method: a.method, status: a.status, body: a.body, contentType: a.contentType, responseHeaders: a.responseHeaders, setRequestHeaders: a.setRequestHeaders, removeRequestHeaders: a.removeRequestHeaders, url: a.url, newMethod: a.newMethod, postData: a.postData, replace: a.replace, times: a.times })
    await h.router.refresh()
    return `Route ${r.id}: ${a.do} ${a.pattern} on ${scope === 'all' ? 'all tabs' : scope}. Already-loaded pages are unaffected until they make new requests (reload to apply).`
  },
})

tool({
  name: 'network_routes',
  title: 'List or remove routes',
  toolset: 'network',
  description: 'Lists active request routes with hit counts, or removes one (or all).',
  schema: { remove: z.string().optional().describe('Route id to remove, or "all".') },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.remove) { h.router.remove(a.remove); await h.router.refresh() }
    const list = [...h.router.routes.values()]
    const head = a.remove ? `Removed ${a.remove}. ` : ''
    if (!list.length) return head + 'No routes.'
    return lines(head + `${list.length} routes:`, list.map(r => `${r.id}: ${r.action} ${r.pattern} (${r.scope === 'all' ? 'all tabs' : r.scope}${r.resourceTypes ? ', ' + r.resourceTypes.join('/') : ''}) — ${r.hits} hits${r.times ? ` of ${r.times}` : ''}`))
  },
})

const PRESETS: Record<string, { offline: boolean; latency: number; down: number; up: number }> = {
  offline: { offline: true, latency: 0, down: 0, up: 0 },
  'slow-3g': { offline: false, latency: 2000, down: 50_000, up: 50_000 },
  'fast-3g': { offline: false, latency: 563, down: 180_000, up: 84_375 },
  '4g': { offline: false, latency: 170, down: 1_125_000, up: 375_000 },
  none: { offline: false, latency: 0, down: -1, up: -1 },
}

tool({
  name: 'network_conditions',
  title: 'Network conditions',
  toolset: 'network',
  description: 'Sets network behaviour: throttling presets or custom speeds, offline mode, cache off, extra request headers for every tab, HTTP basic-auth credentials, ignoring certificate errors, and bypassing Content-Security-Policy.',
  schema: {
    tab: tabArg,
    preset: z.enum(['none', 'offline', 'slow-3g', 'fast-3g', '4g']).optional(),
    latencyMs: z.number().min(0).optional(),
    downloadKbps: z.number().min(0).optional(),
    uploadKbps: z.number().min(0).optional(),
    cacheDisabled: z.boolean().optional(),
    extraHeaders: z.record(z.string(), z.string()).optional().describe('Sent with every request from every tab. {} clears them.'),
    httpAuth: z.object({ username: z.string(), password: z.string() }).nullable().optional().describe('Answer HTTP auth challenges. null to stop.'),
    ignoreCertificateErrors: z.boolean().optional().describe('Accept self-signed and invalid certificates (all tabs).'),
    bypassCSP: z.boolean().optional().describe('Ignore the page\'s Content-Security-Policy (applies on next load).'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const t = await h.tab(a.tab)
    const s = t.session!
    const out: string[] = []
    if (a.preset || a.latencyMs !== undefined || a.downloadKbps !== undefined || a.uploadKbps !== undefined) {
      const p = PRESETS[a.preset ?? 'none']
      const cond = {
        offline: p.offline,
        latency: a.latencyMs ?? p.latency,
        downloadThroughput: a.downloadKbps !== undefined ? a.downloadKbps * 128 : p.down,
        uploadThroughput: a.uploadKbps !== undefined ? a.uploadKbps * 128 : p.up,
      }
      await s.send('Network.emulateNetworkConditions', cond)
      out.push(`${t.handle}: ${cond.offline ? 'offline' : a.preset === 'none' && a.latencyMs === undefined ? 'no throttling' : `latency ${cond.latency} ms, down ${cond.downloadThroughput < 0 ? '∞' : Math.round(cond.downloadThroughput / 128) + ' kbps'}, up ${cond.uploadThroughput < 0 ? '∞' : Math.round(cond.uploadThroughput / 128) + ' kbps'}`}.`)
    }
    if (a.cacheDisabled !== undefined) { await s.send('Network.setCacheDisabled', { cacheDisabled: a.cacheDisabled }); out.push(`Cache ${a.cacheDisabled ? 'off' : 'on'} for ${t.handle}.`) }
    if (a.extraHeaders) { await h.setExtraHeaders(a.extraHeaders); out.push(Object.keys(a.extraHeaders).length ? `Extra headers on all tabs: ${Object.keys(a.extraHeaders).join(', ')}.` : 'Extra headers cleared.') }
    if (a.httpAuth !== undefined) { h.router.httpAuth = a.httpAuth ?? undefined; await h.router.refresh(); out.push(a.httpAuth ? `HTTP auth answers as ${a.httpAuth.username}.` : 'HTTP auth handling off.') }
    if (a.ignoreCertificateErrors !== undefined) { await h.conn!.send('Security.setIgnoreCertificateErrors', { ignore: a.ignoreCertificateErrors }); out.push(`Certificate errors ${a.ignoreCertificateErrors ? 'ignored' : 'enforced'}.`) }
    if (a.bypassCSP !== undefined) { await s.send('Page.setBypassCSP', { enabled: a.bypassCSP }); out.push(`CSP ${a.bypassCSP ? 'bypassed' : 'enforced'} on ${t.handle} from the next load.`) }
    if (!out.length) throw new ToolError('Nothing to change.', 'Pass preset, latencyMs, cacheDisabled, extraHeaders, httpAuth, ignoreCertificateErrors or bypassCSP.')
    return lines(out)
  },
})
