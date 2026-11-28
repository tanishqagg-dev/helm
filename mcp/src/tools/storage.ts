import { z } from 'zod'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { tool, tabArg, lines, fmtJson, assertNoSecret } from './registry.js'
import { ToolError } from '../util/errors.js'
import { truncate, bytes, shortUrl } from '../util/text.js'
import { sleep } from '../util/async.js'

tool({
  name: 'cookies',
  title: 'Cookies',
  toolset: 'storage',
  description: 'Reads, sets, deletes or clears cookies, including HttpOnly ones the page itself can\'t see. get filters by URL, domain or name; set takes name, value and url or domain.',
  schema: {
    action: z.enum(['get', 'set', 'delete', 'clear']),
    url: z.string().optional().describe('get: cookies sent to this URL. set/delete: the cookie\'s URL.'),
    domain: z.string().optional(),
    name: z.string().optional(),
    value: z.string().optional(),
    path: z.string().optional(),
    secure: z.boolean().optional(), httpOnly: z.boolean().optional(),
    sameSite: z.enum(['Strict', 'Lax', 'None']).optional(),
    expires: z.number().optional().describe('Unix time in seconds; omit for a session cookie.'),
    context: z.string().optional().describe('Browser context name (default: this server\'s context).'),
    showValues: z.boolean().optional().describe('get: include values (default true).'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const conn = await h.ensure()
    const browserContextId = a.context ? h.contextId(a.context) : h.defaultContextId
    const bc = browserContextId ? { browserContextId } : {}
    if (a.action === 'get') {
      let cookies: any[]
      if (a.url) {
        const t = await h.tab()
        cookies = (await t.session!.send('Network.getCookies', { urls: [a.url] })).cookies
      } else cookies = (await conn.send('Storage.getCookies', bc)).cookies
      cookies = cookies.filter((c: any) => (!a.domain || c.domain.replace(/^\./, '').endsWith(a.domain.replace(/^\./, ''))) && (!a.name || c.name === a.name))
      if (!cookies.length) return 'No matching cookies.'
      const show = a.showValues ?? true
      return lines(`${cookies.length} cookies:`, cookies.slice(0, 200).map((c: any) => `${c.domain}${c.path} ${c.name}${show ? '=' + truncate(c.value, 120) : ''}${c.httpOnly ? ' HttpOnly' : ''}${c.secure ? ' Secure' : ''}${c.sameSite ? ' SameSite=' + c.sameSite : ''}${c.expires > 0 ? ' expires ' + new Date(c.expires * 1000).toISOString().slice(0, 10) : ' session'}`))
    }
    if (a.action === 'set') {
      if (!a.name || a.value === undefined || (!a.url && !a.domain)) throw new ToolError('set needs name, value and url or domain.')
      const c: any = { name: a.name, value: a.value, ...(a.url ? { url: a.url } : { domain: a.domain, path: a.path ?? '/' }), ...(a.path ? { path: a.path } : {}) }
      for (const k of ['secure', 'httpOnly', 'sameSite', 'expires'] as const) if (a[k] !== undefined) c[k] = a[k]
      await conn.send('Storage.setCookies', { cookies: [c], ...bc })
      return `Set cookie ${a.name} for ${a.url ?? a.domain}.`
    }
    if (a.action === 'delete') {
      if (!a.name) throw new ToolError('delete needs name (and url or domain).')
      const t = await h.tab()
      await t.session!.send('Network.deleteCookies', { name: a.name, ...(a.url ? { url: a.url } : {}), ...(a.domain ? { domain: a.domain } : {}), ...(a.path ? { path: a.path } : {}) })
      return `Deleted cookie ${a.name}.`
    }
    if (a.domain) {
      const all = (await conn.send('Storage.getCookies', bc)).cookies.filter((c: any) => c.domain.replace(/^\./, '').endsWith(a.domain!.replace(/^\./, '')))
      const t = await h.tab()
      for (const c of all) await t.session!.send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path })
      return `Cleared ${all.length} cookies for ${a.domain}.`
    }
    await conn.send('Storage.clearCookies', bc)
    return browserContextId ? 'Cleared all cookies in this context.' : 'Cleared all cookies in the default profile.'
  },
})

tool({
  name: 'storage',
  title: 'Local and session storage',
  toolset: 'storage',
  description: 'Reads and writes localStorage or sessionStorage for the tab\'s current site, or clears all site data (storage, IndexedDB, cache, service workers) for its origin.',
  schema: {
    tab: tabArg,
    action: z.enum(['get', 'set', 'remove', 'clear', 'clear_site_data']),
    type: z.enum(['local', 'session']).optional().describe('Default local.'),
    key: z.string().optional().describe('get: one key (omit for all). set/remove: the key.'),
    value: z.string().optional(),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    assertNoSecret(t, 'Reading storage')
    const store = (a.type ?? 'local') === 'local' ? 'localStorage' : 'sessionStorage'
    if (a.action === 'clear_site_data') {
      const origin = new URL(t.url).origin
      await t.session!.send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' }).catch(() =>
        t.conn.send('Storage.clearDataForOrigin', { origin, storageTypes: 'cookies,local_storage,session_storage,indexeddb,cache_storage,service_workers,file_systems,websql' }))
      return `Cleared all site data for ${origin}.`
    }
    if (a.action === 'get') {
      const v = await t.evaluate(a.key ? `${store}.getItem(${JSON.stringify(a.key)})` : `Object.fromEntries(Object.entries(${store}))`, { world: 'main' })
      return t.redact(a.key ? (v === null ? `${a.key} is not set.` : fmtJson(v)) : `${store} for ${new URL(t.url).origin}:\n${fmtJson(v)}`)
    }
    if (a.action === 'set') {
      if (!a.key || a.value === undefined) throw new ToolError('set needs key and value.')
      await t.evaluate(`${store}.setItem(${JSON.stringify(a.key)}, ${JSON.stringify(a.value)})`, { world: 'main' })
      return `Set ${store}.${a.key}.`
    }
    if (a.action === 'remove') {
      if (!a.key) throw new ToolError('remove needs key.')
      await t.evaluate(`${store}.removeItem(${JSON.stringify(a.key)})`, { world: 'main' })
      return `Removed ${store}.${a.key}.`
    }
    await t.evaluate(`${store}.clear()`, { world: 'main' })
    return `Cleared ${store} for ${new URL(t.url).origin}.`
  },
})

tool({
  name: 'downloads',
  title: 'Downloads',
  toolset: 'downloads',
  description: 'Sets the download folder, lists downloads (this session, plus Helm\'s download history), waits for the next or a given download to finish, or cancels one.',
  schema: {
    action: z.enum(['list', 'wait', 'set_folder', 'cancel']),
    folder: z.string().optional().describe('set_folder: where files go (created if missing). Omit to restore Helm\'s own setting.'),
    guid: z.string().optional().describe('wait/cancel: a download id from list.'),
    history: z.boolean().optional().describe('list: include Helm\'s download history (default true).'),
    timeout: z.number().int().positive().max(600_000).optional().describe('wait: ms (default 60000).'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    await h.ensure()
    if (a.action === 'set_folder') {
      const dir = a.folder ? resolve(a.folder.replace(/^~(?=\/)/, process.env.HOME ?? '~')) : undefined
      if (dir) mkdirSync(dir, { recursive: true })
      await h.setDownloadDir(dir)
      return dir ? `Downloads now go to ${dir} without asking.` : 'Downloads follow Helm\'s own settings again.'
    }
    if (a.action === 'cancel') {
      if (!a.guid) throw new ToolError('cancel needs guid.')
      await h.conn!.send('Browser.cancelDownload', { guid: a.guid, ...(h.defaultContextId ? { browserContextId: h.defaultContextId } : {}) })
      return `Cancelled ${a.guid}.`
    }
    if (a.action === 'wait') {
      const timeout = a.timeout ?? 60_000
      const end = Date.now() + timeout
      for (;;) {
        // The oldest download that finished and that wait hasn't reported yet
        // (a fast download can finish before wait is even called).
        const pick = a.guid ? h.downloads.get(a.guid) : [...h.downloads.values()].find(d => !h.reportedDownloads.has(d.guid) && d.state !== 'inProgress')
        if (pick && pick.state !== 'inProgress') {
          h.reportedDownloads.add(pick.guid)
          const size = pick.path && existsSync(pick.path) ? statSync(pick.path).size : pick.received
          return `${pick.state === 'completed' ? 'Finished' : 'Cancelled'}: ${pick.filename} (${bytes(size)})${pick.path ? ` at ${pick.path}` : ''} from ${shortUrl(pick.url)}.`
        }
        if (Date.now() > end) {
          const live = [...h.downloads.values()].filter(d => d.state === 'inProgress')
          throw new ToolError(`No download finished within ${timeout} ms.`, live.length ? `In progress: ${live.map(d => `${d.filename} ${bytes(d.received)}/${bytes(d.total)}`).join(', ')}` : 'Nothing is downloading. Click the download link first (wait can run after it).')
        }
        await sleep(200)
      }
    }
    const out: string[] = []
    const sess = [...h.downloads.values()]
    if (sess.length) {
      out.push('This session:')
      for (const d of sess) out.push(`  ${d.guid} ${d.state} ${d.filename} ${bytes(d.received)}${d.total ? '/' + bytes(d.total) : ''}${d.path ? ` → ${d.path}` : ''}`)
    }
    if (a.history !== false) {
      const hist = await h.privileged.ext<any[]>(`return (await chrome.downloads.search({ orderBy: ['-startTime'], limit: 30 })).map(d => ({ id: d.id, file: d.filename, url: d.finalUrl || d.url, state: d.state, bytes: d.fileSize || d.bytesReceived, start: d.startTime, exists: d.exists }))`, {}, { fallback: false }).catch(() => null)
      if (hist?.length) {
        out.push('Helm download history (newest first):')
        for (const d of hist) out.push(`  #${d.id} ${d.state} ${d.file} (${bytes(d.bytes)}) ${d.start?.slice(0, 16).replace('T', ' ')}${d.exists === false ? ' (file gone)' : ''}`)
      }
    }
    if (h.downloadDir) out.push(`Folder: ${h.downloadDir}`)
    return out.length ? lines(out) : 'No downloads yet.'
  },
})
