import { z } from 'zod'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { tool, tabArg, refArg, selectorArg, targetArg, onTab, lines, type ToolResult } from './registry.js'
import { snapshot, diffLines, findNodes, buildTree } from '../page/snapshot.js'
import { rank } from '../page/match.js'
import { resolveTarget, elementPoint } from '../page/locate.js'
import { TO_MARKDOWN, VISIBLE_TEXT } from '../page/extract.js'
import { ToolError } from '../util/errors.js'
import { truncate, bytes } from '../util/text.js'
import { sleep, withTimeout } from '../util/async.js'
import { refreshTitle } from './navigation.js'
import type { Tab } from '../browser/tab.js'

function header(t: Tab) {
  return `Tab ${t.handle}: ${t.title || '(untitled)'} — ${t.url}`
}

async function rootFor(t: Tab, ref?: string, selector?: string) {
  if (!ref && !selector) return undefined
  const r = await resolveTarget(t, { ref, selector })
  return { backendNodeId: r.backendNodeId, sessionId: r.session.id, objectId: r.objectId, session: r.session, label: r.label }
}

tool({
  name: 'snapshot',
  title: 'Accessibility snapshot',
  toolset: 'core',
  description: [
    'Returns the page as a compact outline of its accessibility tree (roles, names, values, states), across all frames including cross-origin iframes.',
    'Elements you can act on carry refs like [ref=e12]; pass them to click, fill and the other action tools. A node keeps its ref across snapshots, even when the page re-renders it.',
    'Big pages show only controls, headings and landmarks unless you pass mode "full". Use scope "viewport" for what is on screen, root to zoom into a part, or diff to see only what changed since your last look at this tab.',
    'You often don\'t need it: action tools take target (plain words like "Sign in button") and report what changed.',
  ].join(' '),
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    mode: z.enum(['auto', 'full', 'interactive']).optional().describe('auto (default): full outline, or controls only when the page is big. full: always structure and text. interactive: only controls, headings and landmarks.'),
    scope: z.enum(['full', 'viewport']).optional().describe('viewport: only what is currently visible on screen.'),
    root: z.string().optional().describe('Ref of an element to snapshot instead of the whole page.'),
    rootSelector: z.string().optional().describe('CSS selector of the element to snapshot.'),
    diff: z.boolean().optional().describe('Return only lines added (+) or removed (-) since the last snapshot of this tab.'),
    maxChars: z.number().int().min(500).max(400_000).optional().describe('Output budget (default 25000 characters).'),
    urls: z.boolean().optional().describe('Show link targets (default true).'),
    frames: z.boolean().optional().describe('Include iframes (default true).'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      await refreshTitle(t)
      const root = await rootFor(t, a.root, a.rootSelector)
      const snap = await snapshot(t, { mode: a.mode, scope: a.scope, root, maxChars: a.maxChars, urls: a.urls, frames: a.frames })
      const prev = t.lastSnapshot
      if (snap.fullLines) t.lastSnapshot = { lines: snap.fullLines, epoch: t.epoch }
      const dialog = t.dialog ? `A ${t.dialog.type} dialog is open: "${truncate(t.dialog.message, 150)}". Call dialog before acting.` : ''
      if (a.diff && snap.fullLines) {
        if (!prev || prev.epoch !== t.epoch) return lines(header(t), 'No earlier look at this page to compare with; here is the snapshot.', dialog, snap.text)
        const d = diffLines(prev.lines, snap.fullLines)
        return lines(header(t), dialog, d.length ? `${d.length} changed lines:` : 'No changes since the last look.', capLines(d, a.maxChars ?? 25_000))
      }
      const stats = `${snap.refs} refs, ${snap.nodes} accessibility nodes, ${snap.ms} ms`
      const autoNote = snap.autoInteractive ? `Big page (${Math.round(snap.autoInteractive.fullChars / 1000)}k characters in full): showing controls, headings and landmarks. For the text use page_text or page_markdown; for everything pass mode: "full".` : ''
      return lines(header(t), root ? `Subtree of ${root.label}` : '', dialog, autoNote, snap.text || '(the page has no accessible content)', `[${stats}]`)
    })
  },
})

tool({
  name: 'find',
  title: 'Find elements',
  toolset: 'core',
  description: 'Finds elements by what they say or do, across all frames, and returns them best match first with refs and where they sit. Takes plain words ("checkout button", "email", "next page") and/or a role (button, link, textbox, checkbox, heading, combobox; "clickable" = anything with a click handler). Cheaper than a snapshot on big pages.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    text: z.string().optional().describe('Plain words: the label, name, value or nearby text.'),
    role: z.string().optional().describe('Only this ARIA role.'),
    limit: z.number().int().min(1).max(200).optional(),
  },
  async handler(a, ctx) {
    if (!a.text && !a.role) throw new ToolError('Pass text, role or both.')
    return onTab(ctx, a.tab, async t => {
      // A full pass assigns refs the same way snapshot does.
      const snap = await snapshot(t, { mode: 'full', maxChars: 1 })
      if (snap.fullLines) t.lastSnapshot = { lines: snap.fullLines, epoch: t.epoch }
      const hits = a.text
        ? rank(snap.tree, a.text, { role: a.role, limit: a.limit ?? 15 }).map(r => ({ node: r.node, path: r.path }))
        : findNodes(snap.tree, { role: a.role, limit: a.limit ?? 30 })
      if (!hits.length) return `Nothing on ${t.handle} matches${a.role ? ` role ${a.role}` : ''}${a.text ? ` "${a.text}"` : ''}.`
      return lines(`${hits.length} match${hits.length === 1 ? '' : 'es'} on ${t.handle}${a.text ? ', best first' : ''}:`, hits.map(h => {
        const n = h.node
        const where = h.path.length ? `  (in ${h.path.slice(-3).join(' > ')})` : ''
        return t.redact(`- ${n.role}${n.name ? ` "${truncate(n.name, 100)}"` : ''}${n.props.length ? ' [' + n.props.join('] [') + ']' : ''}${n.ref ? ` [ref=${n.ref}]` : ''}${n.value ? `: "${truncate(n.value, 80)}"` : ''}${where}`)
      }))
    })
  },
})

async function onElementOrPage<T>(t: Tab, spec: { ref?: string; selector?: string; target?: string }, fn: string, args: any[]): Promise<T> {
  if (spec.ref || spec.selector || spec.target) {
    const r = await resolveTarget(t, spec)
    return t.callOn<T>(r.session, r.objectId, fn, args)
  }
  const s = await t.attach()
  const ctxId = await t.contextId(undefined, 'isolated')
  const body = await s.send('Runtime.evaluate', { expression: 'document.body || document.documentElement', contextId: ctxId, returnByValue: false })
  return t.callOn<T>(s, body.result.objectId, fn, args)
}

/** Joins lines up to a character budget, saying how many were left out. */
export function capLines(ls: string[], max: number): string {
  let used = 0
  for (let i = 0; i < ls.length; i++) {
    used += ls[i].length + 1
    if (used > max) return ls.slice(0, i).join('\n') + `\n… ${ls.length - i} more changed lines`
  }
  return ls.join('\n')
}

function page(textOut: string, offset: number, max: number): string {
  const total = textOut.length
  const chunk = textOut.slice(offset, offset + max)
  const more = offset + max < total ? `\n… ${total - offset - max} more characters. Call again with offset ${offset + max}.` : ''
  return chunk + more
}

tool({
  name: 'page_text',
  title: 'Visible text',
  toolset: 'core',
  description: 'Returns the visible text of the page or one element, laid out as a user would copy it. Long pages come in chunks (use offset).',
  annotations: { readOnlyHint: true },
  schema: { tab: tabArg, target: targetArg, ref: refArg, selector: selectorArg, maxChars: z.number().int().min(100).max(500_000).optional(), offset: z.number().int().min(0).optional() },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const raw = t.redact(await onElementOrPage<string>(t, a, VISIBLE_TEXT, []))
      return lines(header(t), page(raw, a.offset ?? 0, a.maxChars ?? 40_000))
    })
  },
})

tool({
  name: 'page_markdown',
  title: 'Page as Markdown',
  toolset: 'core',
  description: 'Converts the page (or one element) to clean Markdown: headings, lists, links, tables, code. mainOnly drops navigation, footers and sidebars. Best for reading articles and docs.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg, target: targetArg, ref: refArg, selector: selectorArg,
    mainOnly: z.boolean().optional().describe('Only the main content (default true).'),
    links: z.boolean().optional().describe('Keep links (default true).'),
    images: z.boolean().optional().describe('Keep images with alt text (default false).'),
    maxChars: z.number().int().min(100).max(500_000).optional(), offset: z.number().int().min(0).optional(),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const md = await onElementOrPage<string>(t, a, TO_MARKDOWN, [{ mainOnly: a.mainOnly ?? true, links: a.links ?? true, images: a.images ?? false, title: true, forms: false }])
      return lines(`<!-- ${t.handle}: ${t.url} -->`, page(t.redact(md), a.offset ?? 0, a.maxChars ?? 40_000))
    })
  },
})

const MAX_INLINE = 3_500_000 // base64 chars; clients choke on bigger images

/** While a filled password is on the page, it must still be masked on screen. */
async function assertMasked(t: Tab) {
  const a = t.helm.armed.get(t.targetId)
  if (!a || !t.secretMode) return
  const s = t.conn.sessions.get(a.sessionId) ?? t.session!
  const type = await s.send('DOM.resolveNode', { backendNodeId: a.fieldBackendNodeId }).then(r => t.callOn<string>(s, r.object.objectId, 'function() { return this.isConnected ? this.type : "gone" }')).catch(() => 'gone')
  if (type !== 'password' && type !== 'gone') throw new ToolError('The filled password is visible on screen (a "show password" toggle was used), so screenshots and PDFs are blocked.', 'Hide the password again, or finish signing in first.')
}

async function capture(t: Tab, params: any): Promise<string> {
  const s = await t.attach()
  t.assertNoDialog()
  await assertMasked(t)
  // Background tabs don't paint until something asks for a frame; the
  // capture request does, but give it a generous timeout.
  const r = await withTimeout(t.raceDialog(s.send('Page.captureScreenshot', params, 30_000)), 30_000, 'Screenshot')
  return r.data
}

tool({
  name: 'screenshot',
  title: 'Screenshot',
  toolset: 'core',
  description: 'Captures the viewport, the full scrollable page, or one element, as an image you can see. Works on background tabs. Optionally saves it to a file.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg, target: targetArg, ref: refArg, selector: selectorArg,
    fullPage: z.boolean().optional().describe('The whole page, not just the viewport.'),
    format: z.enum(['png', 'jpeg', 'webp']).optional().describe('Default png (jpeg for full pages).'),
    quality: z.number().int().min(1).max(100).optional().describe('jpeg/webp quality.'),
    scale: z.number().min(0.1).max(2).optional().describe('Scale factor, e.g. 0.5 for half size.'),
    path: z.string().optional().describe('Also save to this file path.'),
  },
  async handler(a, ctx): Promise<ToolResult> {
    return onTab(ctx, a.tab, async t => {
      const s = await t.attach()
      const metrics = await s.send('Page.getLayoutMetrics')
      const vv = metrics.cssVisualViewport
      let clip: any
      let what = 'viewport'
      if (a.ref || a.selector || a.target) {
        const r = await resolveTarget(t, a)
        const { box } = await elementPoint(t, r)
        const v2 = (await s.send('Page.getLayoutMetrics')).cssVisualViewport
        clip = { x: Math.max(0, box.left + v2.pageX), y: Math.max(0, box.top + v2.pageY), width: Math.max(1, box.right - box.left), height: Math.max(1, Math.min(box.bottom - box.top, 16_384)), scale: a.scale ?? 1 }
        what = r.label
      } else if (a.fullPage) {
        const cs = metrics.cssContentSize
        const h = Math.min(cs.height, 16_384)
        clip = { x: 0, y: 0, width: cs.width, height: h, scale: a.scale ?? 1 }
        what = `full page ${Math.round(cs.width)}x${Math.round(cs.height)}${cs.height > h ? ` (cut at ${h} px)` : ''}`
      } else if (a.scale && a.scale !== 1) {
        clip = { x: vv.pageX, y: vv.pageY, width: vv.clientWidth, height: vv.clientHeight, scale: a.scale }
      }
      let format = a.format ?? (a.fullPage ? 'jpeg' : 'png')
      const params: any = { format, ...(a.quality && format !== 'png' ? { quality: a.quality } : format === 'jpeg' ? { quality: 80 } : {}), ...(clip ? { clip, captureBeyondViewport: !!a.fullPage || !!a.ref || !!a.selector } : {}) }
      let data = await capture(t, params)
      // Keep inline images a size the client accepts.
      for (let i = 0; data.length > MAX_INLINE && i < 3; i++) {
        format = 'jpeg'
        const sc = (clip?.scale ?? 1) * 0.6
        clip = clip ? { ...clip, scale: sc } : { x: vv.pageX, y: vv.pageY, width: vv.clientWidth, height: vv.clientHeight, scale: sc }
        data = await capture(t, { format: 'jpeg', quality: 70, clip, captureBeyondViewport: !!a.fullPage })
      }
      let saved = ''
      if (a.path) {
        const p = resolve(a.path)
        mkdirSync(dirname(p), { recursive: true })
        writeFileSync(p, Buffer.from(data, 'base64'))
        saved = ` Saved to ${p}.`
      }
      return { content: [
        { type: 'image', data, mimeType: `image/${format}` },
        { type: 'text', text: `${header(t)}\nScreenshot of ${what} (${bytes(Math.round(data.length * 0.75))}).${saved}` },
      ] }
    })
  },
})

tool({
  name: 'pdf',
  title: 'Save as PDF',
  toolset: 'page',
  description: 'Prints the page to a PDF file (like Save as PDF) and returns its path.',
  schema: {
    tab: tabArg,
    path: z.string().optional().describe('Where to save. Default: a file in the temp folder.'),
    landscape: z.boolean().optional(),
    printBackground: z.boolean().optional().describe('Include background colours and images (default true).'),
    paper: z.enum(['letter', 'a4', 'legal', 'a3', 'tabloid']).optional().describe('Default letter.'),
    scale: z.number().min(0.1).max(2).optional(),
    pageRanges: z.string().optional().describe('e.g. "1-3, 5".'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const s = await t.attach()
      const sizes: Record<string, [number, number]> = { letter: [8.5, 11], a4: [8.27, 11.69], legal: [8.5, 14], a3: [11.69, 16.54], tabloid: [11, 17] }
      const [w, h] = sizes[a.paper ?? 'letter']
      await assertMasked(t)
      const r = await s.send('Page.printToPDF', { landscape: a.landscape ?? false, printBackground: a.printBackground ?? true, paperWidth: w, paperHeight: h, scale: a.scale ?? 1, pageRanges: a.pageRanges ?? '' }, 120_000)
      const buf = Buffer.from(r.data, 'base64')
      const p = resolve(a.path ?? join(tmpdir(), `helm-${t.handle}-${Date.now()}.pdf`))
      mkdirSync(dirname(p), { recursive: true })
      writeFileSync(p, buf)
      const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
      return `Saved ${t.url} as a PDF: ${p} (${bytes(buf.length)}, ${pages || '?'} pages).`
    })
  },
})

export { buildTree, sleep }
