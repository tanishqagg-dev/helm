import { z } from 'zod'
import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from '../util/paths.js'
import { tool, lines, assertNoSecret } from './registry.js'
import { ToolError } from '../util/errors.js'
import { truncate } from '../util/text.js'
import { sleep } from '../util/async.js'
import type { Tab } from '../browser/tab.js'
import { navigateTab } from '../browser/helm.js'

const sessionsDir = () => dataDir('sessions')
const fileFor = (name: string) => {
  if (!/^[\w .-]{1,80}$/.test(name)) throw new ToolError('Session names may use letters, digits, spaces, dots, dashes and underscores.')
  return join(sessionsDir(), name + '.json')
}

interface SavedTab { url: string; title: string; pinned?: boolean; group?: { title: string; color: string; key: number } }
interface SavedSession { name: string; saved: string; tabs: SavedTab[]; cookies?: any[]; storage?: Record<string, Record<string, string>> }

tool({
  name: 'sessions',
  title: 'Save and restore tab sets',
  toolset: 'sessions',
  description: 'Saves a set of tabs (all, one window, or chosen tabs) under a name, with pins and groups, optionally with cookies and localStorage so logins come back too. restore reopens them (in a new window by default, or in a browser context). Saved on this Mac, outside the browser profile.',
  schema: {
    action: z.enum(['save', 'restore', 'list', 'delete']),
    name: z.string().optional(),
    tabs: z.array(z.string()).optional().describe('save: these handles (default: all tabs, or windowId).'),
    windowId: z.number().int().optional().describe('save: only this window.'),
    includeStorage: z.boolean().optional().describe('save: also cookies and localStorage of those sites (sensitive: this stores logins on disk).'),
    newWindow: z.boolean().optional().describe('restore: into a new window (default true).'),
    context: z.string().optional().describe('restore: into this browser context.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      const files = readdirSync(sessionsDir()).filter(f => f.endsWith('.json'))
      if (!files.length) return 'No saved sessions.'
      return lines(files.map(f => {
        try { const s: SavedSession = JSON.parse(readFileSync(join(sessionsDir(), f), 'utf8')); return `${s.name}: ${s.tabs.length} tabs, saved ${s.saved.slice(0, 16).replace('T', ' ')}${s.cookies ? ', with storage' : ''}` } catch { return `${f}: unreadable` }
      }))
    }
    if (!a.name) throw new ToolError('Pass name.')
    const file = fileFor(a.name)
    if (a.action === 'delete') { if (!existsSync(file)) throw new ToolError(`No session "${a.name}".`); rmSync(file); return `Deleted session ${a.name}.` }
    if (a.action === 'save') {
      if (a.includeStorage) assertNoSecret(ctx, 'Saving storage')
      const all = await h.pageTargets()
      const st = await h.privileged.state().catch(() => null)
      let chosen = a.tabs?.length ? all.filter(t => a.tabs!.includes(t.handle)) : all
      if (a.windowId !== undefined) {
        if (!st) throw new ToolError('Saving one window needs the bridge extension.')
        const ids = new Set(st.tabs.filter((x: any) => x.windowId === a.windowId).map((x: any) => x.targetId))
        chosen = chosen.filter(t => ids.has(t.targetId))
      }
      const groups = new Map<number, any>(st?.groups.map((g: any) => [g.id, g]) ?? [])
      const order = new Map<string, any>(st?.tabs.map((x: any) => [x.targetId, x]) ?? [])
      chosen.sort((x, y) => ((order.get(x.targetId)?.windowId ?? 0) - (order.get(y.targetId)?.windowId ?? 0)) || ((order.get(x.targetId)?.index ?? 0) - (order.get(y.targetId)?.index ?? 0)))
      const tabs: SavedTab[] = chosen.filter(t => !/^(about:blank|chrome:\/\/newtab)/.test(t.url) || chosen.length === 1).map(t => {
        const b = order.get(t.targetId)
        const g = b && b.groupId >= 0 ? groups.get(b.groupId) : undefined
        return { url: t.url, title: t.title, pinned: b?.pinned || undefined, group: g ? { title: g.title, color: g.color, key: g.id } : undefined }
      })
      if (!tabs.length) throw new ToolError('No tabs to save.')
      const saved: SavedSession = { name: a.name, saved: new Date().toISOString(), tabs }
      if (a.includeStorage) {
        const origins = [...new Set(tabs.map(t => { try { return new URL(t.url).origin } catch { return '' } }).filter(o => o.startsWith('http')))]
        const t0 = await h.tab()
        saved.cookies = (await t0.session!.send('Network.getCookies', { urls: tabs.map(t => t.url).filter(u => u.startsWith('http')) })).cookies
        saved.storage = {}
        for (const t of chosen) {
          let o = ''
          try { o = new URL(t.url).origin } catch {}
          if (!origins.includes(o) || saved.storage[o]) continue
          await t.attach()
          saved.storage[o] = await t.evaluate('Object.fromEntries(Object.entries(localStorage))', { world: 'main', timeoutMs: 3000 }).catch(() => ({}))
        }
      }
      writeFileSync(file, JSON.stringify(saved, null, 1))
      // Google ties its sign-in sessions to this profile's device key (DBSC),
      // so copied Google cookies get signed out elsewhere.
      const google = saved.cookies?.some((c: any) => /(^|\.)(google|youtube|gmail)\.[a-z.]+$/.test(String(c.domain).replace(/^\./, '')))
      return lines(`Saved session "${a.name}": ${tabs.length} tabs${saved.cookies ? `, ${saved.cookies.length} cookies, localStorage for ${Object.keys(saved.storage ?? {}).length} sites` : ''} → ${file}`,
        google ? 'Note: Google sign-ins usually do not carry over to another profile or context (Google binds them to this profile). Restore into this profile, or sign in once in the other one.' : '')
    }
    // restore
    if (!existsSync(file)) throw new ToolError(`No session "${a.name}".`, 'sessions action=list shows saved ones.')
    const s: SavedSession = JSON.parse(readFileSync(file, 'utf8'))
    const contextId = a.context ? h.contextId(a.context) : undefined
    const conn = await h.ensure()
    if (s.cookies?.length) await conn.send('Storage.setCookies', { cookies: s.cookies.map(c => ({ ...c, expires: c.expires > 0 ? c.expires : undefined })), ...(contextId ?? h.defaultContextId ? { browserContextId: contextId ?? h.defaultContextId } : {}) })
    const opened: Tab[] = []
    for (let i = 0; i < s.tabs.length; i++) {
      const t = await h.openTab({ url: 'about:blank', newWindow: i === 0 && (a.newWindow ?? true), background: i > 0, contextId })
      opened.push(t)
    }
    // Load each page; where localStorage was saved, write it and reload so
    // the page starts with it.
    const restoredOrigins = new Set<string>()
    await Promise.all(opened.map(async (t, i) => {
      const st = s.tabs[i]
      await navigateTab(t, st.url, 'domcontentloaded', 30_000).catch(() => {})
      let o = ''
      try { o = new URL(st.url).origin } catch {}
      const items = s.storage?.[o]
      if (!items || !Object.keys(items).length || restoredOrigins.has(o)) return
      restoredOrigins.add(o)
      await t.evaluate(`(() => { const items = ${JSON.stringify(items)}; for (const k in items) localStorage.setItem(k, items[k]) })()`, { world: 'main' }).catch(() => {})
      await t.session!.send('Page.reload').catch(() => {})
      await t.waitForLoad('load', 15_000, true).catch(() => {})
    }))
    let extra = ''
    const st = await h.privileged.state().catch(() => null)
    if (st && !contextId) {
      const byGroup = new Map<number, { title: string; color: string; targets: string[] }>()
      const pins: string[] = []
      s.tabs.forEach((x, i) => {
        if (x.pinned) pins.push(opened[i].targetId)
        if (x.group) { const g = byGroup.get(x.group.key) ?? { title: x.group.title, color: x.group.color, targets: [] }; g.targets.push(opened[i].targetId); byGroup.set(x.group.key, g) }
      })
      if (pins.length || byGroup.size) {
        await h.privileged.ext(`
          for (const t of args.pins) await chrome.tabs.update(await helm.tabIdFor(t), { pinned: true })
          for (const g of args.groups) { const ids = []; for (const t of g.targets) ids.push(await helm.tabIdFor(t)); const id = await chrome.tabs.group({ tabIds: ids }); await chrome.tabGroups.update(id, { title: g.title, color: g.color }) }`,
          { pins, groups: [...byGroup.values()] }).catch(() => {})
        extra = ` Restored ${pins.length} pins and ${byGroup.size} groups.`
      }
    }
    await sleep(300)
    return lines(`Restored "${s.name}": ${opened.length} tabs.${extra}`, opened.map((t, i) => `  ${t.handle}: ${truncate(s.tabs[i].title || s.tabs[i].url, 80)}`))
  },
})

tool({
  name: 'contexts',
  title: 'Browser contexts',
  toolset: 'sessions',
  description: 'Creates isolated browser contexts: like separate incognito profiles with their own cookies, storage and cache, optionally through a proxy. Use one per agent or per account, then open tabs in it with tab_open context. Closing a context closes its tabs and forgets its data.',
  schema: {
    action: z.enum(['create', 'list', 'close']),
    name: z.string().optional(),
    proxy: z.string().optional().describe('create: proxy for this context, e.g. "http://127.0.0.1:8080" or "socks5://host:1080".'),
    proxyBypass: z.string().optional().describe('create: comma-separated hosts that skip the proxy.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const conn = await h.ensure()
    if (a.action === 'list') {
      const tabs = await h.pageTargets()
      const { browserContextIds } = await conn.send('Target.getBrowserContexts')
      const out = [...h.contexts].map(([name, c]) => `${name} (${c.id.slice(0, 8)}…): ${tabs.filter(t => t.info.browserContextId === c.id).map(t => t.handle).join(', ') || 'no tabs'}${c.proxy ? `, proxy ${c.proxy}` : ''}`)
      const foreign = (browserContextIds as string[]).filter(id => ![...h.contexts.values()].some(c => c.id === id))
      if (foreign.length) out.push(`${foreign.length} other contexts made by other clients.`)
      return out.length ? lines(out) : 'No browser contexts besides the default profile.'
    }
    if (!a.name) throw new ToolError('Pass name.')
    if (a.action === 'create') {
      if (h.contexts.has(a.name)) throw new ToolError(`Context "${a.name}" exists.`)
      const { browserContextId } = await conn.send('Target.createBrowserContext', { disposeOnDetach: true, ...(a.proxy ? { proxyServer: a.proxy } : {}), ...(a.proxyBypass ? { proxyBypassList: a.proxyBypass } : {}) })
      h.contexts.set(a.name, { id: browserContextId, proxy: a.proxy, created: Date.now() })
      if (h.downloadDir) await conn.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: h.downloadDir, browserContextId, eventsEnabled: true }).catch(() => {})
      return `Created context "${a.name}"${a.proxy ? ` via ${a.proxy}` : ''}. Open tabs in it with tab_open {context: "${a.name}"}.`
    }
    const c = h.contexts.get(a.name)
    if (!c) throw new ToolError(`No context "${a.name}".`, `Contexts: ${[...h.contexts.keys()].join(', ') || 'none'}`)
    if (c.id === h.defaultContextId) throw new ToolError('That is this server\'s own isolated context.')
    await conn.send('Target.disposeBrowserContext', { browserContextId: c.id })
    h.contexts.delete(a.name)
    return `Closed context "${a.name}" and its tabs.`
  },
})
