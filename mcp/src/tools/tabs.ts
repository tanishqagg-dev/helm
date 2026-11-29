import { z } from 'zod'
import { tool, tabArg, observeArg, lines, onTab, text } from './registry.js'
import { observe } from '../page/observe.js'
import { ToolError } from '../util/errors.js'
import { truncate } from '../util/text.js'
import { sleep } from '../util/async.js'
import type { Tab } from '../browser/tab.js'
import type { Ctx } from './registry.js'
import { refreshTitle } from './navigation.js'

async function tabId(ctx: Ctx, t: Tab): Promise<number> {
  return ctx.helm.privileged.ext<number>('return await helm.tabIdFor(args.targetId)', { targetId: t.targetId }, { fallback: false, need: 'This tab operation' })
}

async function handlesFor(ctx: Ctx, handles: string[]): Promise<Tab[]> {
  await ctx.helm.pageTargets()
  return Promise.all(handles.map(h => {
    const t = ctx.helm.tabs.get(h)
    if (!t) throw new ToolError(`No tab ${h}.`, 'Call tabs_list.')
    return t
  }))
}

tool({
  name: 'tabs_list',
  title: 'List tabs',
  toolset: 'core',
  description: 'Lists open tabs grouped by window, with handles (t1, t2, …), titles, URLs, and pinned, group, audio and active state. Other tools take these handles in `tab`.',
  annotations: { readOnlyHint: true },
  schema: {},
  async handler(_a, ctx) {
    const tabs = await ctx.helm.pageTargets()
    const st = await ctx.helm.privileged.state().catch(() => null)
    const cur = ctx.helm.current?.handle
    if (!st) {
      const out = tabs.map(t => `  ${t.handle}${t.handle === cur ? ' *' : ''} ${truncate(t.title || '(untitled)', 80)} — ${t.url}`)
      return lines(`${tabs.length} tabs (window details need the bridge extension: ${ctx.helm.privileged.bridgeError ?? 'off'}):`, out, cur ? `Current tab: ${cur}` : '')
    }
    const byTarget = new Map(tabs.map(t => [t.targetId, t]))
    const groups = new Map(st.groups.map((g: any) => [g.id, g]))
    const out: string[] = []
    for (const w of st.windows) {
      const wt = st.tabs.filter((t: any) => t.windowId === w.id).sort((a: any, b: any) => a.index - b.index)
      const shown = wt.filter((t: any) => byTarget.has(t.targetId))
      if (!shown.length) continue
      out.push(`Window ${w.id}${w.focused ? ' (focused)' : ''}${w.incognito ? ' (incognito)' : ''}${w.state !== 'normal' ? ` [${w.state}]` : ''}:`)
      for (const bt of shown) {
        const t = byTarget.get(bt.targetId)!
        const flags = [bt.active && 'active', bt.pinned && 'pinned', bt.audible && 'playing audio', bt.muted && 'muted', bt.discarded && 'asleep']
        const g: any = bt.groupId >= 0 ? groups.get(bt.groupId) : undefined
        if (g) flags.push(`group ${g.id} "${g.title}" ${g.color}${g.collapsed ? ' collapsed' : ''}`)
        const f = flags.filter(Boolean)
        out.push(`  ${t.handle}${t.handle === cur ? ' *' : ''} ${truncate(bt.title || t.title || '(untitled)', 80)} — ${bt.url ?? t.url}${f.length ? `  [${f.join(', ')}]` : ''}`)
      }
    }
    // Tabs in browser contexts the extension can't see (agent contexts).
    const seen = new Set(st.tabs.map((t: any) => t.targetId))
    const others = tabs.filter(t => !seen.has(t.targetId))
    if (others.length) {
      out.push('Agent contexts:')
      for (const t of others) out.push(`  ${t.handle}${t.handle === cur ? ' *' : ''} ${truncate(t.title || '(untitled)', 80)} — ${t.url}${t.info.browserContextId ? `  [context ${ctx.helm.contextName(t.info.browserContextId)}]` : ''}`)
    }
    return lines(out, cur ? `Current tab (*): ${cur}` : 'No current tab yet; tools use the active tab.')
  },
})

tool({
  name: 'tab_open',
  title: 'Open a tab',
  toolset: 'core',
  description: 'Opens a new tab (optionally in a new window, an existing window, or an isolated browser context) and waits for it to load. It becomes the current tab unless `background` is true.',
  schema: {
    url: z.string().default('about:blank').describe('Address to open. Bare hosts get https://.'),
    background: z.boolean().optional().describe('Open without switching to it.'),
    newWindow: z.boolean().optional().describe('Open in a new window.'),
    windowId: z.number().int().optional().describe('Open in this window (ids from tabs_list).'),
    context: z.string().optional().describe('Name of a browser context from contexts (separate cookies and storage).'),
    timeout: z.number().int().positive().max(300_000).optional().describe('ms to wait for the page to load (default 30000).'),
    observe: observeArg,
  },
  async handler(a, ctx) {
    const url = normalizeUrl(a.url)
    const contextId = a.context ? ctx.helm.contextId(a.context) : undefined
    const t = await ctx.helm.openTab({ url, background: a.background, newWindow: a.newWindow, windowId: a.windowId, contextId, timeoutMs: a.timeout })
    await refreshTitle(t)
    const notes = t.notices.splice(0)
    const page = url === 'about:blank' ? '' : await observe(t, a.observe ?? 'snapshot', true)
    return lines(`Opened ${t.handle}: ${t.title || '(untitled)'} — ${t.url}`, notes, a.background ? '' : `${t.handle} is now the current tab.`, page)
  },
})

tool({
  name: 'tab_close',
  title: 'Close tabs',
  toolset: 'core',
  description: 'Closes one or more tabs. Pages that ask "leave site?" are closed anyway.',
  annotations: { destructiveHint: true },
  schema: { tabs: z.array(z.string()).optional().describe('Handles to close. Omit to close the current tab.') },
  async handler(a, ctx) {
    const list = a.tabs?.length ? await handlesFor(ctx, a.tabs) : [await ctx.helm.tab()]
    for (const t of list) {
      t.closing = true
      t.dialogPolicy = 'accept'
      await ctx.helm.conn!.send('Target.closeTarget', { targetId: t.targetId })
    }
    await sleep(100)
    const left = await ctx.helm.pageTargets()
    return `Closed ${list.map(t => t.handle).join(', ')}. ${left.length} tabs open.`
  },
})

tool({
  name: 'tab_focus',
  title: 'Focus a tab',
  toolset: 'core',
  description: 'Brings a tab to the front of its window and focuses the window, so the user sees it. Agents can work in background tabs without this.',
  schema: { tab: z.string().describe('Tab handle.') },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    await ctx.helm.conn!.send('Target.activateTarget', { targetId: t.targetId })
    await ctx.helm.privileged.ext('const id = await helm.tabIdFor(args.targetId); const tab = await chrome.tabs.update(id, { active: true }); if (!args.quiet) await chrome.windows.update(tab.windowId, { focused: true })', { targetId: t.targetId, quiet: !!process.env.HELM_MCP_QUIET }).catch(() => {})
    return `${t.handle} is in front: ${t.title} — ${t.url}`
  },
})

tool({
  name: 'tab_update',
  title: 'Pin, mute, zoom or move a tab',
  toolset: 'tabs',
  description: 'Changes tab state: pin or unpin, mute or unmute, page zoom, or move it to another window or position. Pass only what should change.',
  schema: {
    tab: tabArg,
    pinned: z.boolean().optional(),
    muted: z.boolean().optional(),
    zoom: z.number().min(0.25).max(5).optional().describe('Page zoom factor, e.g. 1.25 (1 = 100%).'),
    windowId: z.number().int().optional().describe('Move to this window.'),
    index: z.number().int().optional().describe('Move to this position in the window (0 = first, -1 = last).'),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const r = await ctx.helm.privileged.ext<any>(`
      const id = await helm.tabIdFor(args.targetId)
      if (args.pinned !== undefined || args.muted !== undefined) await chrome.tabs.update(id, { ...(args.pinned !== undefined ? { pinned: args.pinned } : {}), ...(args.muted !== undefined ? { muted: args.muted } : {}) })
      if (args.zoom !== undefined) await chrome.tabs.setZoom(id, args.zoom)
      if (args.windowId !== undefined || args.index !== undefined) {
        const cur = await chrome.tabs.get(id)
        await chrome.tabs.move(id, { windowId: args.windowId ?? cur.windowId, index: args.index ?? -1 })
      }
      const x = await chrome.tabs.get(id)
      let zoom = 1; try { zoom = await chrome.tabs.getZoom(id) } catch {}
      return { pinned: x.pinned, muted: !!x.mutedInfo?.muted, windowId: x.windowId, index: x.index, zoom }`, { targetId: t.targetId, ...a }, { need: 'Pinning, muting, zooming or moving tabs' })
    return `${t.handle}: pinned ${r.pinned}, muted ${r.muted}, zoom ${Math.round(r.zoom * 100)}%, window ${r.windowId} position ${r.index}.`
  },
})

tool({
  name: 'tab_duplicate',
  title: 'Duplicate a tab',
  toolset: 'tabs',
  description: 'Duplicates a tab with its back/forward history. Returns the new handle.',
  schema: { tab: tabArg },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const r = await ctx.helm.privileged.ext<{ targetId: string }>(`
      const id = await helm.tabIdFor(args.targetId)
      const d = await chrome.tabs.duplicate(id)
      for (let i = 0; i < 100; i++) { const x = (await chrome.debugger.getTargets()).find(x => x.tabId === d.id); if (x) return { targetId: x.id }; await new Promise(r => setTimeout(r, 20)) }
      throw new Error('the duplicate did not appear')`, { targetId: t.targetId })
    await ctx.helm.pageTargets()
    const nt = [...ctx.helm.tabs.values()].find(x => x.targetId === r.targetId)
    return `Duplicated ${t.handle} as ${nt?.handle ?? r.targetId}.`
  },
})

const COLORS = ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'orange'] as const

tool({
  name: 'tab_group',
  title: 'Group tabs',
  toolset: 'tabs',
  description: 'Puts tabs in a tab group (new, or an existing one by id) and sets its title, colour and collapsed state. Call with only `group` to rename or recolour an existing group.',
  schema: {
    tabs: z.array(z.string()).optional().describe('Tab handles to add.'),
    group: z.number().int().optional().describe('Existing group id (from tabs_list). Omit to create a new group.'),
    title: z.string().optional(),
    color: z.enum(COLORS).optional(),
    collapsed: z.boolean().optional(),
  },
  async handler(a, ctx) {
    if (!a.tabs?.length && a.group === undefined) throw new ToolError('Pass tabs to group, or a group id to update.')
    const list = a.tabs?.length ? await handlesFor(ctx, a.tabs) : []
    const r = await ctx.helm.privileged.ext<any>(`
      const ids = []
      for (const t of args.targets) ids.push(await helm.tabIdFor(t))
      let groupId = args.group
      if (ids.length) groupId = await chrome.tabs.group({ tabIds: ids, ...(groupId !== undefined ? { groupId } : {}) })
      const upd = {}
      if (args.title !== undefined) upd.title = args.title
      if (args.color !== undefined) upd.color = args.color
      if (args.collapsed !== undefined) upd.collapsed = args.collapsed
      const g = Object.keys(upd).length ? await chrome.tabGroups.update(groupId, upd) : await chrome.tabGroups.get(groupId)
      return { id: g.id, title: g.title, color: g.color, collapsed: g.collapsed }`, { targets: list.map(t => t.targetId), group: a.group, title: a.title, color: a.color, collapsed: a.collapsed }, { fallback: false, need: 'Tab groups' })
    return `Group ${r.id} "${r.title}" (${r.color}${r.collapsed ? ', collapsed' : ''})${list.length ? ` now holds ${list.map(t => t.handle).join(', ')}` : ''}.`
  },
})

tool({
  name: 'tab_ungroup',
  title: 'Ungroup tabs',
  toolset: 'tabs',
  description: 'Takes tabs out of their tab groups.',
  schema: { tabs: z.array(z.string()).min(1) },
  async handler(a, ctx) {
    const list = await handlesFor(ctx, a.tabs)
    await ctx.helm.privileged.ext('const ids = []; for (const t of args.targets) ids.push(await helm.tabIdFor(t)); await chrome.tabs.ungroup(ids)', { targets: list.map(t => t.targetId) })
    return `Ungrouped ${list.map(t => t.handle).join(', ')}.`
  },
})

tool({
  name: 'windows',
  title: 'Windows',
  toolset: 'tabs',
  description: 'Lists, opens, resizes, focuses or closes browser windows. action=new can open an incognito window or a window in an agent context.',
  schema: {
    action: z.enum(['list', 'new', 'update', 'close']),
    windowId: z.number().int().optional().describe('For update and close.'),
    url: z.string().optional().describe('For new: first page.'),
    incognito: z.boolean().optional().describe('For new: an incognito window.'),
    context: z.string().optional().describe('For new: browser context name (from contexts).'),
    state: z.enum(['normal', 'minimized', 'maximized', 'fullscreen']).optional(),
    left: z.number().int().optional(), top: z.number().int().optional(),
    width: z.number().int().positive().optional(), height: z.number().int().positive().optional(),
    focused: z.boolean().optional().describe('For update: bring the window to the front.'),
  },
  async handler(a, ctx) {
    const helm = ctx.helm
    const conn = await helm.ensure()
    if (a.action === 'list') {
      const st = await helm.privileged.state().catch(() => null)
      if (st) {
        return lines(st.windows.map((w: any) => `Window ${w.id}: ${w.type}, ${w.state}${w.focused ? ', focused' : ''}${w.incognito ? ', incognito' : ''}, ${w.width}x${w.height} at ${w.left},${w.top}, ${st.tabs.filter((t: any) => t.windowId === w.id).length} tabs`))
      }
      const tabs = await helm.pageTargets()
      const wins = new Map<number, string[]>()
      for (const t of tabs) { const w = await helm.windowOf(t.targetId); if (w !== undefined) wins.set(w, [...(wins.get(w) ?? []), t.handle]) }
      return lines([...wins].map(([w, hs]) => `Window ${w}: ${hs.join(', ')}`))
    }
    if (a.action === 'new') {
      const url = normalizeUrl(a.url ?? 'about:blank')
      if (a.incognito) {
        const r = await helm.privileged.ext<{ targetId: string; windowId: number }>(`
          const w = await chrome.windows.create({ incognito: true, url: args.url, focused: true })
          const tabId = w.tabs?.[0]?.id
          for (let i = 0; i < 100; i++) { const x = (await chrome.debugger.getTargets()).find(x => x.tabId === tabId); if (x) return { targetId: x.id, windowId: w.id }; await new Promise(r => setTimeout(r, 30)) }
          return { targetId: '', windowId: w.id }`, { url }, { need: 'Incognito windows' })
        await helm.pageTargets()
        const t = [...helm.tabs.values()].find(x => x.targetId === r.targetId)
        if (t) helm.current = t
        return `Opened incognito window ${r.windowId}${t ? ` with ${t.handle}` : ''}.`
      }
      const t = await helm.openTab({ url, newWindow: true, contextId: a.context ? helm.contextId(a.context) : undefined })
      const w = await helm.windowOf(t.targetId)
      return `Opened window ${w ?? '?'} with ${t.handle}: ${t.url}`
    }
    if (a.windowId === undefined) throw new ToolError(`windows ${a.action} needs windowId.`, 'Get ids from windows action=list.')
    if (a.action === 'update') {
      const bounds: any = {}
      for (const k of ['left', 'top', 'width', 'height'] as const) if (a[k] !== undefined) bounds[k] = a[k]
      if (a.state) {
        // Leaving minimized/maximized must come before size changes.
        await conn.send('Browser.setWindowBounds', { windowId: a.windowId, bounds: { windowState: a.state } })
      }
      if (Object.keys(bounds).length) {
        if (!a.state || a.state === 'normal') await conn.send('Browser.setWindowBounds', { windowId: a.windowId, bounds: { windowState: 'normal' } }).catch(() => {})
        await conn.send('Browser.setWindowBounds', { windowId: a.windowId, bounds })
      }
      if (a.focused) await helm.privileged.ext('await chrome.windows.update(args.id, { focused: true })', { id: a.windowId })
      const { bounds: b } = await conn.send('Browser.getWindowBounds', { windowId: a.windowId })
      return `Window ${a.windowId}: ${b.windowState}, ${b.width}x${b.height} at ${b.left},${b.top}.`
    }
    // close
    await helm.privileged.ext('await chrome.windows.remove(args.id)', { id: a.windowId }, { need: 'Closing windows' })
    return `Closed window ${a.windowId}.`
  },
})

export function normalizeUrl(u: string): string {
  const s = u.trim()
  if (!s) return 'about:blank'
  if (/^\s*javascript:/i.test(s)) throw new ToolError('javascript: URLs run code in the page.', 'Use evaluate to run JavaScript.')
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(s)) return 'http://' + s
  if (/^[\w.-]+\.[a-z]{2,}(:\d+)?(\/|$)/i.test(s)) return 'https://' + s
  return s
}

export { onTab, text }
