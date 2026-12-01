import { z } from 'zod'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { tool, lines, fmtJson } from './registry.js'
import { ToolError } from '../util/errors.js'
import { truncate, shortUrl } from '../util/text.js'
import type { Helm } from '../browser/helm.js'

// --- prefs (settingsPrivate, via the hidden chrome://password-manager page) ---

async function prefGet(h: Helm, key: string) {
  return h.privileged.inPage<any>('passwords', 'return await chrome.settingsPrivate.getPref(args.key)', { key })
}
async function prefSet(h: Helm, key: string, value: unknown): Promise<boolean> {
  return h.privileged.inPage<boolean>('passwords', 'return await chrome.settingsPrivate.setPref(args.key, args.value)', { key, value })
}

function fmtPref(p: any) {
  return `${p.key} = ${JSON.stringify(p.value)} (${p.type.toLowerCase()})${p.enforcement ? ` [${p.enforcement.toLowerCase()}${p.controlledBy ? ' by ' + p.controlledBy.toLowerCase() : ''}]` : ''}`
}

tool({
  name: 'prefs',
  title: 'Browser preferences',
  toolset: 'data',
  description: 'Reads and changes Helm\'s preferences (the ones Settings can change: about 250, including every helium.* and helium.helm.* look pref). list filters by key prefix, e.g. "helium.", "browser.", "download.".',
  schema: {
    action: z.enum(['list', 'get', 'set']),
    key: z.string().optional().describe('get/set: the pref name, e.g. "helium.browser.zen_mode".'),
    value: z.any().optional().describe('set: new value (boolean, number, string, list or object, matching the pref type).'),
    prefix: z.string().optional().describe('list: only keys starting with this.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      const all = await h.privileged.inPage<any[]>('passwords', 'return await chrome.settingsPrivate.getAllPrefs()')
      const list = all.filter(p => !a.prefix || p.key.startsWith(a.prefix))
      return lines(`${list.length} prefs${a.prefix ? ` starting with ${a.prefix}` : ''}:`, list.slice(0, 400).map(fmtPref))
    }
    if (!a.key) throw new ToolError('Pass key.')
    const cur = await prefGet(h, a.key).catch(() => null)
    if (!cur) throw new ToolError(`Pref ${a.key} is not readable from Settings (unknown, or not on Helm's settings allowlist).`, 'prefs action=list shows the ones that are. Anything else needs a native change (see NATIVE-REQUESTS.md).')
    if (a.action === 'get') return fmtPref(cur)
    if (a.value === undefined) throw new ToolError('set needs value.')
    const want = coerce(cur.type, a.value)
    const ok = await prefSet(h, a.key, want)
    const after = await prefGet(h, a.key)
    if (!ok) throw new ToolError(`Helm refused to set ${a.key}${cur.enforcement ? ` (it is ${cur.enforcement.toLowerCase()})` : ''}.`, `Current: ${fmtPref(after)}`)
    return `Set ${fmtPref(after)} (was ${JSON.stringify(cur.value)}).`
  },
})

// AI mode (RAM council, item 6): Helm keeps as little memory as it can while a
// local model runs. The browser side is chrome/browser/ui/helm/helm_ai_mode.cc.
tool({
  name: 'ai_mode',
  title: 'AI mode',
  toolset: 'core',
  description: 'Makes room for a local model. Call it with on=true just before loading weights (ollama, llama.cpp, LM Studio, MLX) and on=false when the model is done. While it is on, Helm holds every cache in every process at zero, drops hidden tabs\' saved frames, and draws at 30 fps while it is not the front app and nothing is playing. No tab is closed or reloaded. Leave out on to read the current state. Every Helm launch starts with it off.',
  schema: {
    on: z.boolean().optional().describe('true to turn AI mode on, false to turn it off; leave out to read it.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const key = 'helium.helm.ai_mode'
    const cur = await prefGet(h, key).catch(() => null)
    if (!cur) throw new ToolError('This Helm has no AI mode yet (it needs a build from 2026-12-01 or later).')
    if (a.on === undefined) return `AI mode is ${cur.value ? 'on' : 'off'}.`
    if (cur.value === a.on) return `AI mode was already ${a.on ? 'on' : 'off'}.`
    if (!(await prefSet(h, key, a.on))) throw new ToolError('Helm refused to change AI mode.')
    return a.on
      ? 'AI mode is on. Caches are being released now; tabs stay as they are.'
      : 'AI mode is off. Caches refill as pages are used.'
  },
})

function coerce(type: string, v: any) {
  if (type === 'BOOLEAN' && typeof v === 'string') return v === 'true'
  if (type === 'NUMBER' && typeof v === 'string') return Number(v)
  return v
}

// --- Helm's look -------------------------------------------------------------

const LAYOUTS = ['classic', 'compact', 'vertical', 'dynamic'] as const
const ICONS = ['glow', 'midnight', 'paper', 'ember', 'ocean', 'mono'] as const
const BUTTONS: Record<string, string> = {
  back: 'helium.browser.show_back_button', reload: 'helium.browser.show_reload_button', extensions: 'helium.browser.show_extensions_button',
  menu: 'helium.browser.show_menu_button', avatar: 'helium.browser.show_avatar_button', media: 'helium.browser.show_media_button',
  zoom: 'helium.browser.show_zoom_indicator', progressBar: 'helium.browser.show_progress_bar', newTab: 'helium.browser.show_dynamic_new_tab_button',
  sidebarCollapse: 'helium.browser.show_vertical_tabs_collapse_button',
}
const LOOK_PREFS: Record<string, string> = {
  layout: 'helium.browser.layout', compactSidebar: 'helium.helm.look.compact', appIcon: 'helium.helm.look.app_icon', zenMode: 'helium.browser.zen_mode',
  roundedFrame: 'helium.browser.rounded_frame', centeredAddressBar: 'helium.browser.centered_location_bar', minimalAddressBar: 'helium.browser.minimal_location_bar',
  sidebarOnRight: 'helium.browser.vertical_right_aligned', density: 'helium.browser.ui_density', newTabNextToActive: 'helium.browser.new_tab_next_to_active',
  // Allowlisted in newer Helm builds (NATIVE-REQUESTS.md item 4).
  verticalTabs: 'helium.helm.look.vertical_tabs', newTabGlow: 'helium.helm.look.ntp_glow',
  commandBar: 'helium.helm.features.command_bar', autoClean: 'helium.helm.features.autoclean', autoPip: 'helium.helm.features.auto_pip',
}

tool({
  name: 'helm_look',
  title: 'Helm look and layout',
  toolset: 'data',
  description: 'Reads or changes how Helm looks: layout (classic, compact, vertical sidebar, dynamic), compact sidebar, app icon (glow, midnight, paper, ember, ocean, mono), zen mode, rounded frame, address bar style, sidebar side, and which toolbar buttons show. Call with no arguments to see the current look. Changes apply live.',
  schema: {
    layout: z.enum(LAYOUTS).optional(),
    compactSidebar: z.boolean().optional(),
    appIcon: z.enum(ICONS).optional(),
    zenMode: z.boolean().optional().describe('Hide the browser chrome.'),
    roundedFrame: z.boolean().optional(),
    centeredAddressBar: z.boolean().optional(),
    minimalAddressBar: z.boolean().optional(),
    sidebarOnRight: z.boolean().optional(),
    density: z.number().int().min(0).max(2).optional().describe('UI density: 0 default, 1 compact, 2 most compact.'),
    newTabNextToActive: z.boolean().optional(),
    verticalTabs: z.boolean().optional().describe('Newer builds: vertical tabs.'),
    newTabGlow: z.boolean().optional().describe('Newer builds: the Helm glow on the new tab page.'),
    commandBar: z.boolean().optional().describe('Newer builds: the Cmd+E command bar.'),
    autoClean: z.boolean().optional().describe('Newer builds: auto-clean of cookie banners and pop-ups.'),
    autoPip: z.boolean().optional().describe('Newer builds: picture-in-picture when you switch tabs.'),
    buttons: z.object(Object.fromEntries(Object.keys(BUTTONS).map(k => [k, z.boolean().optional()])) as Record<string, z.ZodOptional<z.ZodBoolean>>).optional().describe(`Show or hide toolbar items: ${Object.keys(BUTTONS).join(', ')}.`),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const changes: [string, unknown][] = []
    for (const [k, pref] of Object.entries(LOOK_PREFS)) {
      const v = (a as any)[k]
      if (v === undefined) continue
      changes.push([pref, k === 'layout' ? LAYOUTS.indexOf(v) : v])
    }
    for (const [k, v] of Object.entries(a.buttons ?? {})) if (v !== undefined) changes.push([BUTTONS[k], v])
    const failed: string[] = []
    for (const [pref, v] of changes) {
      const ok = await prefSet(h, pref, v).catch(() => false)
      if (!ok) failed.push(pref)
    }
    const all = await h.privileged.inPage<any[]>('passwords', 'return await chrome.settingsPrivate.getAllPrefs()')
    const val = (k: string) => all.find(p => p.key === k)?.value
    const out = [
      `Layout: ${LAYOUTS[val(LOOK_PREFS.layout)] ?? val(LOOK_PREFS.layout)}${val(LOOK_PREFS.compactSidebar) ? ' (compact sidebar)' : ''}${val(LOOK_PREFS.sidebarOnRight) ? ', sidebar on the right' : ''}`,
      `App icon: ${val(LOOK_PREFS.appIcon)}`,
      `Zen mode: ${val(LOOK_PREFS.zenMode) ? 'on' : 'off'}; rounded frame: ${val(LOOK_PREFS.roundedFrame) ? 'on' : 'off'}; density: ${val(LOOK_PREFS.density)}`,
      `Address bar: ${val(LOOK_PREFS.centeredAddressBar) ? 'centered' : 'left'}${val(LOOK_PREFS.minimalAddressBar) ? ', minimal' : ''}; new tabs open ${val(LOOK_PREFS.newTabNextToActive) ? 'next to the active tab' : 'at the end'}`,
      `Toolbar: ${Object.entries(BUTTONS).map(([k, p]) => `${k} ${val(p) ? 'shown' : 'hidden'}`).join(', ')}`,
    ]
    const extra = (['verticalTabs', 'newTabGlow', 'commandBar', 'autoClean', 'autoPip'] as const).filter(k => val(LOOK_PREFS[k]) !== undefined)
    if (extra.length) out.push(`Helm features: ${extra.map(k => `${k} ${val(LOOK_PREFS[k]) ? 'on' : 'off'}`).join(', ')}`)
    return lines(changes.length ? `Changed ${changes.length - failed.length} of ${changes.length} settings.` : '', failed.length ? `Helm refused: ${failed.join(', ')}.` : '', out)
  },
})

// --- search engines (chrome://settings, background tab) ----------------------

const ENGINE_LIST = `
  const m = await import('chrome://settings/settings.js')
  const l = await m.SearchEnginesBrowserProxyImpl.getInstance().getSearchEnginesList()
  const map = (e, kind) => ({ id: e.id, modelIndex: e.modelIndex, name: e.name, keyword: e.keyword, url: e.url, isDefault: !!e.default, kind })
  return [...l.defaults.map(e => map(e, 'default')), ...l.actives?.map?.(e => map(e, 'site')) ?? [], ...l.others.map(e => map(e, 'site')), ...l.extensions.map(e => map(e, 'extension'))]`

tool({
  name: 'search_engines',
  title: 'Search engines',
  toolset: 'data',
  description: 'Lists Helm\'s search engines or sets the default one (used by the address bar and the new tab page). On older Helm builds it opens Settings in a background tab for a moment.',
  schema: {
    action: z.enum(['list', 'set_default']),
    engine: z.string().optional().describe('set_default: name, keyword or id, e.g. "DuckDuckGo", "kagi.com" or "db:3".'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    // Newer Helm builds expose chrome.search.listEngines/setDefault to the
    // bridge, so no Settings tab is needed.
    const native = await h.privileged.ext<any[] | null>(`
      if (typeof chrome.search?.listEngines !== 'function') return null
      return (await chrome.search.listEngines()).map(e => ({ id: e.id, name: e.name, keyword: e.keyword, isDefault: !!e.isDefault, canBeDefault: e.canBeDefault !== false, siteSearch: !!e.siteSearch }))`, {}, { fallback: false }).catch(() => null)
    if (native) {
      const fmt = (e: any) => `${e.isDefault ? '* ' : '  '}${e.name} (keyword ${e.keyword}, id ${e.id})${e.siteSearch ? ' [site search]' : ''}`
      if (a.action === 'list') return lines(`${native.length} search engines (* = default):`, native.map(fmt))
      if (!a.engine) throw new ToolError('Pass engine.')
      const q = a.engine.toLowerCase()
      const e = native.find(x => String(x.id) === a.engine) ?? native.find(x => x.name.toLowerCase() === q || x.keyword.toLowerCase() === q) ?? native.find(x => x.name.toLowerCase().includes(q))
      if (!e) throw new ToolError(`No search engine matches "${a.engine}".`, `Engines: ${native.map(x => x.name).join(', ')}`)
      if (!e.canBeDefault) throw new ToolError(`${e.name} can't be the default engine.`)
      await h.privileged.ext('await chrome.search.setDefault(args.id)', { id: e.id }, { fallback: false })
      const now = (await h.privileged.ext<any[]>('return await chrome.search.listEngines()', {}, { fallback: false })).find((x: any) => x.isDefault)
      if (now?.name !== e.name) throw new ToolError(`Helm did not switch to ${e.name}; the default is still ${now?.name}.`, 'A policy may lock the default search engine.')
      return `Default search engine is now ${now.name}.`
    }
    const list = await h.privileged.inPage<any[]>('settings', ENGINE_LIST)
    const fmt = (e: any) => `${e.isDefault ? '* ' : '  '}${e.name} (keyword ${e.keyword}, id ${e.id})${e.kind !== 'default' ? ` [${e.kind}]` : ''}`
    if (a.action === 'list') return lines(`${list.length} search engines (* = default):`, list.map(fmt))
    if (!a.engine) throw new ToolError('Pass engine.')
    const q = a.engine.toLowerCase()
    const e = list.find(x => String(x.id) === a.engine) ?? list.find(x => x.name.toLowerCase() === q || x.keyword.toLowerCase() === q) ?? list.find(x => x.name.toLowerCase().includes(q))
    if (!e) throw new ToolError(`No search engine matches "${a.engine}".`, `Engines: ${list.map(x => x.name).join(', ')}`)
    await h.privileged.inPage('settings', `
      const m = await import('chrome://settings/settings.js')
      const p = m.SearchEnginesBrowserProxyImpl.getInstance()
      await p.setDefaultSearchEngine(args.id, 1, false)`, { id: e.modelIndex ?? e.id })
    const after = await h.privileged.inPage<any[]>('settings', ENGINE_LIST)
    const now = after.find(x => x.isDefault)
    if (now?.name !== e.name) throw new ToolError(`Helm did not switch to ${e.name}; the default is still ${now?.name}.`, 'A policy may lock the default search engine.')
    return `Default search engine is now ${now.name}.`
  },
})

// --- history -----------------------------------------------------------------

function since(v?: string | number): number | undefined {
  if (v === undefined) return undefined
  if (typeof v === 'number') return Date.now() - v * 86_400_000
  const rel = /^(\d+)\s*(h|hours?|d|days?|w|weeks?)$/i.exec(v.trim())
  if (rel) { const n = +rel[1]; const unit = rel[2][0].toLowerCase(); return Date.now() - n * (unit === 'h' ? 3_600_000 : unit === 'd' ? 86_400_000 : 604_800_000) }
  const t = Date.parse(v)
  if (Number.isNaN(t)) throw new ToolError(`Can't read the time "${v}".`, 'Use "2h", "3d", "1w" or an ISO date.')
  return t
}

tool({
  name: 'history',
  title: 'Browsing history',
  toolset: 'data',
  description: 'Searches browsing history (title and URL), or deletes entries: one URL, everything in a time range, or all of it.',
  schema: {
    action: z.enum(['search', 'delete_url', 'delete_range', 'delete_all']),
    query: z.string().optional().describe('search: words in the title or URL (empty = most recent).'),
    since: z.union([z.string(), z.number()]).optional().describe('search/delete_range: "2h", "3d", "1w", an ISO date, or days as a number.'),
    until: z.string().optional().describe('delete_range: end (ISO date; default now).'),
    url: z.string().optional().describe('delete_url: the exact URL.'),
    limit: z.number().int().min(1).max(1000).optional(),
  },
  annotations: { destructiveHint: true },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'search') {
      const startTime = since(a.since) ?? 0
      let items = await h.privileged.ext<any[]>(`return (await chrome.history.search({ text: args.q, maxResults: args.n, startTime: args.start })).map(i => ({ url: i.url, title: i.title, last: i.lastVisitTime, visits: i.visitCount }))`, { q: a.query ?? '', n: a.limit ?? 30, start: startTime }, { fallback: false }).catch(() => null)
      if (!items) {
        items = await h.privileged.inPage<any[]>('history', `
          const m = await import('chrome://history/history.js')
          const r = await m.BrowserProxyImpl.getInstance().handler.queryHistory(args.q, args.n, args.start || null, true, true, [])
          return r.results.value.map(e => ({ url: e.url, title: e.title, last: e.time, visits: undefined }))`, { q: a.query ?? '', n: a.limit ?? 30, start: startTime })
      }
      if (!items.length) return `No history${a.query ? ` matching "${a.query}"` : ''}.`
      return lines(`${items.length} history entries${a.query ? ` matching "${a.query}"` : ''} (newest first):`, items.map(i => `${new Date(i.last).toISOString().slice(0, 16).replace('T', ' ')}  ${truncate(i.title || '(no title)', 70)} — ${shortUrl(i.url, 110)}${i.visits ? ` (${i.visits} visits)` : ''}`))
    }
    if (a.action === 'delete_url') {
      if (!a.url) throw new ToolError('Pass url.')
      await h.privileged.ext('await chrome.history.deleteUrl({ url: args.url })', { url: a.url }, { fallback: false, need: 'Deleting history' })
      return `Deleted ${a.url} from history.`
    }
    if (a.action === 'delete_range') {
      const start = since(a.since)
      if (start === undefined) throw new ToolError('delete_range needs since.')
      const end = a.until ? Date.parse(a.until) : Date.now()
      await h.privileged.ext('await chrome.history.deleteRange({ startTime: args.start, endTime: args.end })', { start, end }, { fallback: false, need: 'Deleting history' })
      return `Deleted history from ${new Date(start).toISOString()} to ${new Date(end).toISOString()}.`
    }
    await h.privileged.ext('await chrome.history.deleteAll()', {}, { fallback: false, need: 'Deleting history' })
    return 'Deleted all browsing history.'
  },
})

// --- bookmarks ---------------------------------------------------------------

tool({
  name: 'bookmarks',
  title: 'Bookmarks',
  toolset: 'data',
  description: 'Searches, lists, creates, edits, moves and deletes bookmarks and folders. Folder "1" is the bookmarks bar and "2" is Other bookmarks. create without url makes a folder.',
  schema: {
    action: z.enum(['search', 'tree', 'create', 'update', 'move', 'delete']),
    query: z.string().optional().describe('search: words in the title or URL.'),
    id: z.string().optional().describe('update/move/delete: bookmark or folder id. tree: folder to show (default all).'),
    title: z.string().optional(), url: z.string().optional(),
    parentId: z.string().optional().describe('create/move: folder id (default "1", the bookmarks bar).'),
    index: z.number().int().min(0).optional(),
    depth: z.number().int().min(1).max(10).optional().describe('tree: levels to show (default 3).'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const run = <T>(body: string, args: any) => h.privileged.ext<T>(body, args)
    switch (a.action) {
      case 'search': {
        if (!a.query) throw new ToolError('Pass query.')
        const r = await run<any[]>('return (await chrome.bookmarks.search(args.q)).slice(0, 100)', { q: a.query })
        if (!r.length) return `No bookmarks match "${a.query}".`
        return lines(`${r.length} bookmarks:`, r.map(b => `${b.id}: ${b.title}${b.url ? ' — ' + shortUrl(b.url) : ' (folder)'} [in ${b.parentId}]`))
      }
      case 'tree': {
        const nodes = await run<any[]>('return args.id ? await chrome.bookmarks.getSubTree(args.id) : await chrome.bookmarks.getTree()', { id: a.id })
        const out: string[] = []
        const depth = a.depth ?? 3
        const walk = (n: any, d: number) => {
          if (out.length > 600) return
          if (n.title || n.url) out.push('  '.repeat(Math.max(0, d)) + `${n.id}: ${n.url ? `${n.title} — ${shortUrl(n.url, 90)}` : `[${n.title}] (${n.children?.length ?? 0} items)`}`)
          if (n.children && d + 1 < depth) for (const c of n.children) walk(c, d + 1)
        }
        for (const n of nodes) walk(n, a.id ? 0 : -1)
        return lines(out.length ? out : ['No bookmarks.'])
      }
      case 'create': {
        if (!a.title && !a.url) throw new ToolError('Pass title (and url, unless it is a folder).')
        const b = await run<any>('return await chrome.bookmarks.create({ parentId: args.parentId, title: args.title, url: args.url, index: args.index })', { parentId: a.parentId ?? '1', title: a.title ?? a.url, url: a.url, index: a.index })
        return `Created ${b.url ? 'bookmark' : 'folder'} ${b.id}: ${b.title}${b.url ? ' — ' + b.url : ''} in ${b.parentId}.`
      }
      case 'update': {
        if (!a.id) throw new ToolError('Pass id.')
        const b = await run<any>('const c = {}; if (args.title !== undefined) c.title = args.title; if (args.url !== undefined) c.url = args.url; return await chrome.bookmarks.update(args.id, c)', { id: a.id, title: a.title, url: a.url })
        return `Updated ${b.id}: ${b.title}${b.url ? ' — ' + b.url : ''}.`
      }
      case 'move': {
        if (!a.id) throw new ToolError('Pass id.')
        const b = await run<any>('return await chrome.bookmarks.move(args.id, { parentId: args.parentId, index: args.index })', { id: a.id, parentId: a.parentId, index: a.index })
        return `Moved ${b.id} to folder ${b.parentId} at position ${b.index}.`
      }
      case 'delete': {
        if (!a.id) throw new ToolError('Pass id.')
        if (a.id === '0' || a.id === '1' || a.id === '2' || a.id === '3') throw new ToolError('That is a built-in folder and cannot be deleted.')
        await run('const [n] = await chrome.bookmarks.get(args.id); if (n.url) await chrome.bookmarks.remove(args.id); else await chrome.bookmarks.removeTree(args.id)', { id: a.id })
        return `Deleted ${a.id}.`
      }
    }
  },
})

// --- extensions (chrome://extensions developerPrivate) -------------------------

tool({
  name: 'extensions',
  title: 'Extensions',
  toolset: 'data',
  description: 'Manages extensions: list, details (permissions, site access, errors), enable, disable, reload, set access (incognito, file URLs, site access), install an unpacked folder, or uninstall. Use evaluate with extensionId to run code inside one.',
  schema: {
    action: z.enum(['list', 'info', 'enable', 'disable', 'reload', 'set_access', 'install', 'uninstall']),
    id: z.string().optional(),
    path: z.string().optional().describe('install: folder with a manifest.json.'),
    incognito: z.boolean().optional(), fileAccess: z.boolean().optional(),
    siteAccess: z.enum(['on_click', 'on_specific_sites', 'on_all_sites']).optional(),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const dp = <T>(body: string, args: any = {}) => h.privileged.inPage<T>('extensions', body, args)
    if (a.action === 'list') {
      const list = await dp<any[]>('return (await chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true, includeTerminated: true })).map(e => ({ id: e.id, name: e.name, version: e.version, state: e.state, location: e.location, type: e.type }))')
      return lines(`${list.length} extensions:`, list.map(e => `${e.id} ${e.name} ${e.version} — ${e.state.toLowerCase()}${e.location !== 'FROM_STORE' ? `, ${e.location.toLowerCase().replace(/_/g, ' ')}` : ''}${e.id === h.privileged.bridgeId ? ' (Helm MCP bridge)' : ''}`))
    }
    if (a.action === 'install') {
      if (!a.path) throw new ToolError('Pass path.')
      const p = resolve(a.path.replace(/^~(?=\/)/, process.env.HOME ?? '~'))
      if (!existsSync(resolve(p, 'manifest.json'))) throw new ToolError(`No manifest.json in ${p}.`)
      const r = await h.conn!.send('Extensions.loadUnpacked', { path: p }, '', 30_000)
      return `Installed ${r.id} from ${p}.`
    }
    if (!a.id) throw new ToolError('Pass id (from extensions action=list).')
    switch (a.action) {
      case 'info': {
        const e = await dp<any>('return await chrome.developerPrivate.getExtensionInfo(args.id)', { id: a.id })
        return lines(
          `${e.name} ${e.version} (${e.id}) — ${e.state.toLowerCase()}, ${e.location.toLowerCase()}`,
          e.description ? truncate(e.description, 300) : '',
          `Permissions: ${(e.permissions?.simplePermissions ?? []).map((p: any) => p.message).join('; ') || 'none'}`,
          `Site access: ${e.permissions?.runtimeHostPermissions?.hostAccess?.toLowerCase() ?? 'n/a'}${e.permissions?.runtimeHostPermissions?.hosts?.length ? ' — ' + e.permissions.runtimeHostPermissions.hosts.map((x: any) => x.host).slice(0, 10).join(', ') : ''}`,
          `Incognito: ${e.incognitoAccess?.isActive ? 'allowed' : 'off'}; file URLs: ${e.fileAccess?.isActive ? 'allowed' : 'off'}`,
          e.views?.length ? `Running views: ${e.views.map((v: any) => v.type.toLowerCase() + (v.url ? ' ' + v.url : '')).join(', ')}` : '',
          e.runtimeErrors?.length || e.manifestErrors?.length ? `Errors:\n${[...(e.manifestErrors ?? []), ...(e.runtimeErrors ?? [])].slice(0, 20).map((x: any) => '  - ' + truncate(x.message, 200)).join('\n')}` : 'No errors.',
        )
      }
      case 'enable': case 'disable':
        await dp('await chrome.management.setEnabled(args.id, args.on)', { id: a.id, on: a.action === 'enable' })
        return `${a.action === 'enable' ? 'Enabled' : 'Disabled'} ${a.id}.`
      case 'reload':
        await dp('await chrome.developerPrivate.reload(args.id, { failQuietly: true })', { id: a.id })
        return `Reloaded ${a.id}.`
      case 'set_access': {
        const upd: any = { extensionId: a.id }
        if (a.incognito !== undefined) upd.incognitoAccess = a.incognito
        if (a.fileAccess !== undefined) upd.fileAccess = a.fileAccess
        if (a.siteAccess) upd.hostAccess = a.siteAccess.toUpperCase()
        await dp('await chrome.developerPrivate.updateExtensionConfiguration(args)', upd)
        return `Updated access for ${a.id}.`
      }
      case 'uninstall': {
        if (a.id === h.privileged.bridgeId) throw new ToolError('That is the Helm MCP bridge this server uses.', 'Run the server with --no-bridge instead.')
        // CDP handles unpacked extensions directly; management.uninstall from
        // WebUI can wait on a confirmation that never shows, so cap it.
        try { await h.conn!.send('Extensions.uninstall', { id: a.id }, '', 10_000) }
        catch { await h.privileged.inPage('extensions', 'await chrome.management.uninstall(args.id, { showConfirmDialog: false })', { id: a.id }, 8_000) }
        return `Uninstalled ${a.id}.`
      }
    }
    return fmtJson(a)
  },
})

// --- clear browsing data ---------------------------------------------------------

const DATA_TYPES = ['history', 'downloads', 'cache', 'cookies', 'localStorage', 'indexedDB', 'serviceWorkers', 'cacheStorage', 'fileSystems', 'formData', 'passwords', 'webSQL'] as const

tool({
  name: 'clear_browsing_data',
  title: 'Clear browsing data',
  toolset: 'data',
  description: 'Deletes browsing data by type (history, downloads, cache, cookies, site storage, form data, saved passwords) for a time range, optionally only for some sites.',
  annotations: { destructiveHint: true },
  schema: {
    types: z.array(z.enum(DATA_TYPES)).min(1),
    since: z.union([z.string(), z.number()]).optional().describe('"1h", "1d", "1w", "4w", an ISO date, or omit for all time.'),
    origins: z.array(z.string()).optional().describe('Only these sites (https://example.com). Applies to cookies, cache and storage.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const start = since(a.since) ?? 0
    const types = Object.fromEntries(a.types.map(t => [t, true]))
    try {
      await h.privileged.ext('await chrome.browsingData.remove({ since: args.since, ...(args.origins ? { origins: args.origins } : {}) }, args.types)', { since: start, origins: a.origins, types }, { fallback: false })
      return `Cleared ${a.types.join(', ')}${a.origins ? ` for ${a.origins.join(', ')}` : ''}${start ? ` since ${new Date(start).toISOString()}` : ' (all time)'}.`
    } catch (e: any) {
      // Without the bridge, CDP can still clear some of it.
      const conn = await h.ensure()
      const done: string[] = []
      if (a.types.includes('cache')) { const t = await h.tab(); await t.session!.send('Network.clearBrowserCache'); done.push('cache') }
      if (a.types.includes('cookies') && !a.origins) { await conn.send('Storage.clearCookies', {}); done.push('cookies') }
      for (const o of a.origins ?? []) { await conn.send('Storage.clearDataForOrigin', { origin: o, storageTypes: 'all' }); done.push(`site data for ${o}`) }
      if (!done.length) throw e
      return `Cleared ${done.join(', ')} (the rest needs the bridge extension: ${e.message}).`
    }
  },
})
