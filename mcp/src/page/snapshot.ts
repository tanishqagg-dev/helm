// Accessibility snapshots: Blink's accessibility tree (exact roles and
// names, closed shadow roots, every frame including cross-origin ones),
// joined with a DOMSnapshot for layout, click handlers and cursor styles,
// then flattened into a compact outline with element refs.
import type { Session } from '../cdp/connection.js'
import type { Tab } from '../browser/tab.js'
import { truncate, oneLine } from '../util/text.js'
import type { RefCandidate } from './refs.js'
import { log } from '../util/log.js'

export interface SNode {
  role: string
  name: string
  value?: string
  props: string[]
  url?: string
  level?: number
  backendNodeId?: number
  sessionId: string
  frameId: string
  children: SNode[]
  clickable: boolean
  focusable: boolean
  bounds?: [number, number, number, number]
  ref?: string
  text?: string // for StaticText
}

export interface SnapshotOptions {
  /** Backend node id (and its session) to start from instead of the page. */
  root?: { backendNodeId: number; sessionId: string }
  scope?: 'full' | 'viewport'
  /** auto (default): full outline, or controls only when the page is big. */
  mode?: 'auto' | 'full' | 'interactive'
  /** auto mode switches to the interactive view above this many characters. */
  autoLimit?: number
  maxChars?: number
  frames?: boolean
  textLimit?: number
  urls?: boolean
}

export interface Snapshot {
  lines: string[]
  /** The full outline, uncapped (for diffs); absent for interactive-only or partial snapshots. */
  fullLines?: string[]
  /** Set when auto mode showed the interactive view of a big page. */
  autoInteractive?: { fullChars: number }
  text: string
  truncated: boolean
  nodes: number
  refs: number
  ms: number
  tree: SNode
}

// Roles whose nodes get a ref (things you act on or point at).
const REF_ROLES = new Set([
  'button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox', 'option', 'checkbox', 'radio', 'switch',
  'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'gridcell',
  'columnheader', 'rowheader', 'img', 'image', 'video', 'audio', 'heading', 'Iframe', 'DisclosureTriangle',
  'ColorWell', 'Date', 'DateTime', 'InputTime', 'PopUpButton', 'ToggleButton', 'MenuListOption', 'scrollbar',
  'textField', 'Canvas', 'figure', 'dialog', 'alertdialog', 'tabpanel', 'form', 'search', 'region', 'row',
  'cell', 'article', 'listitem', 'menu', 'menubar', 'tree', 'grid', 'table', 'toolbar', 'tablist', 'navigation',
  'main', 'banner', 'contentinfo', 'complementary', 'group', 'paragraph', 'list', 'SvgRoot', 'graphics-symbol',
])
// The subset that matters in interactive mode.
const INTERACTIVE = new Set([
  'button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox', 'option', 'checkbox', 'radio', 'switch',
  'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'DisclosureTriangle',
  'ColorWell', 'Date', 'DateTime', 'InputTime', 'PopUpButton', 'ToggleButton', 'MenuListOption', 'textField', 'gridcell',
])
// Containers that add nothing on their own: render their children in place.
const TRANSPARENT = new Set([
  'generic', 'none', 'presentation', 'LayoutTable', 'LayoutTableRow', 'LayoutTableCell', 'GenericContainer',
  'strong', 'emphasis', 'mark', 'time', 'Abbr', 'superscript', 'subscript', 'LabelText', 'Ruby', 'RubyAnnotation',
  'insertion', 'ContentDeletion', 'IframePresentational', 'code', 'Pre', 'Section', 'sectionheader', 'sectionfooter',
  'Legend', 'DescriptionListDetail', 'DescriptionListTerm', 'term', 'definition', 'blockquote', 'Caption', 'Details',
  'emphasis', 'deletion', 'FigureCaption', 'Div', 'Span', 'Unknown', 'Paragraph', 'Ignored', 'MenuListPopup',
])
// Never shown as "clickable": labels and wrappers whose click just reaches a control inside.
// Flattened blocks still end a text run, so paragraphs don't run together.
const BLOCK_ROLES = new Set(['paragraph', 'LabelText', 'listitem', 'Pre', 'blockquote', 'Section', 'DescriptionListTerm', 'DescriptionListDetail', 'term', 'definition', 'Legend', 'Caption', 'FigureCaption', 'sectionheader', 'sectionfooter', 'Details', 'group', 'region', 'form', 'article', 'list'])
const NEVER_CLICKABLE = new Set(['LabelText', 'RootWebArea', 'MenuListPopup'])
const SKIP = new Set(['InlineTextBox', 'ListMarker', 'LineBreak'])
// Containers kept only when named.
const NAMED_ONLY = new Set(['group', 'region', 'Section', 'form', 'article', 'figure', 'list', 'listitem', 'paragraph', 'SvgRoot', 'document'])
const LANDMARKS = new Set(['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'search', 'form', 'region', 'dialog', 'alertdialog'])
const STATE_PROPS: Record<string, (v: any) => string | null> = {
  checked: v => v === 'true' || v === true ? 'checked' : v === 'mixed' ? 'mixed' : null,
  pressed: v => v === 'true' || v === true ? 'pressed' : v === 'mixed' ? 'mixed' : null,
  selected: v => v === true ? 'selected' : null,
  expanded: v => v === true ? 'expanded' : v === false ? 'collapsed' : null,
  disabled: v => v === true ? 'disabled' : null,
  focused: v => v === true ? 'focused' : null,
  required: v => v === true ? 'required' : null,
  invalid: v => v && v !== 'false' ? 'invalid' : null,
  readonly: v => v === true ? 'readonly' : null,
  modal: v => v === true ? 'modal' : null,
  multiselectable: v => v === true ? 'multiselect' : null,
}

interface DomInfo { bounds?: [number, number, number, number]; clickable: boolean; pointer: boolean }

// DCHECK builds crash the renderer in DOMSnapshot when display-locked content
// (content-visibility, hidden=until-found, closed <details>) has stale style.
// Reading every element's computed style first forces those updates.
const FORCE_STYLES = `(() => {
  const visit = doc => { for (const el of doc.querySelectorAll('*')) { getComputedStyle(el).cursor; if (el.tagName === 'IFRAME') { try { el.contentDocument && visit(el.contentDocument) } catch {} } } };
  visit(document);
})()`

/** Layout, click handlers and cursor per backend node id, from one DOMSnapshot. */
async function domIndex(tab: Tab, s: Session): Promise<{ map: Map<number, DomInfo>; vp: { x: number; y: number; w: number; h: number } }> {
  // Builds that ship the bridge built in also carry the DOMSnapshot fix.
  if (tab.helm.dcheckBuild && !tab.helm.privileged.bridgeBuiltIn) {
    const ctx = await tab.contextId(undefined, 'isolated').catch(() => undefined)
    await s.send('Runtime.evaluate', { expression: FORCE_STYLES, contextId: ctx, returnByValue: true }, 10_000).catch(() => {})
  }
  const [snap, metrics] = await Promise.all([
    s.send('DOMSnapshot.captureSnapshot', { computedStyles: ['cursor'], includeDOMRects: false, includePaintOrder: false }),
    s.send('Page.getLayoutMetrics').catch(() => null),
  ])
  const map = new Map<number, DomInfo>()
  const strings: string[] = snap.strings
  const doc = snap.documents?.[0]
  // With zoom-for-DSF (Retina), layout bounds are device pixels: convert to CSS px.
  const cssW = metrics?.cssContentSize?.width
  const scale = doc?.contentWidth && cssW ? doc.contentWidth / cssW : 1
  for (const d of snap.documents ?? []) {
    const ids: number[] = d.nodes.backendNodeId
    const clickable = new Set<number>(d.nodes.isClickable?.index ?? [])
    const layout = d.layout
    const byNodeIndex = new Map<number, number>()
    layout.nodeIndex.forEach((ni: number, li: number) => byNodeIndex.set(ni, li))
    ids.forEach((bid, ni) => {
      const li = byNodeIndex.get(ni)
      const isClick = clickable.has(ni)
      let pointer = false
      let bounds: DomInfo['bounds']
      if (li !== undefined) {
        const style = layout.styles[li]
        if (style && style[0] !== undefined && style[0] >= 0) pointer = strings[style[0]] === 'pointer'
        // Only main-document bounds are in page coordinates.
        if (d === doc) { const b = layout.bounds[li]; bounds = scale === 1 ? b : [b[0] / scale, b[1] / scale, b[2] / scale, b[3] / scale] }
      }
      if (isClick || pointer || bounds) map.set(bid, { bounds, clickable: isClick, pointer })
    })
  }
  const v = metrics?.cssVisualViewport
  return { map, vp: v ? { x: v.pageX, y: v.pageY, w: v.clientWidth, h: v.clientHeight } : { x: 0, y: 0, w: 1e6, h: 1e6 } }
}

function prop(n: any, name: string) {
  return n.properties?.find((p: any) => p.name === name)?.value?.value
}

/** Builds the normalized tree for a tab (all frames). */
export async function buildTree(tab: Tab, opts: SnapshotOptions = {}): Promise<{ root: SNode; vp: { x: number; y: number; w: number; h: number }; count: number }> {
  const main = await tab.attach()
  tab.assertNoDialog()
  const withFrames = opts.frames !== false
  const [ax, dom] = await Promise.all([
    tab.raceDialog(main.send('Accessibility.getFullAXTree', {})),
    domIndex(tab, main).catch(e => { log.debug('DOMSnapshot failed', e); return { map: new Map<number, DomInfo>(), vp: { x: 0, y: 0, w: 1e6, h: 1e6 } } }),
  ])

  // Frame trees: same-process children come from the main session with a
  // frameId; OOPIFs from their own sessions.
  const frameTrees = new Map<string, { nodes: any[]; session: Session; frameId: string }>()
  const ownerToFrame = new Map<string, string>() // sessionId:backendNodeId of <iframe> -> frameId
  let count = ax.nodes.length
  if (withFrames) {
    const frameIds = [...tab.frameParents.keys()].slice(0, 40)
    await Promise.all(frameIds.map(async fid => {
      try {
        const parent = tab.frameParents.get(fid) || tab.mainFrameId
        const parentSession = tab.sessionForFrame(parent)
        const own = tab.oopifs.get(fid)
        const owner = await parentSession.send('DOM.getFrameOwner', { frameId: fid }, 5000).catch(() => null)
        if (!owner) return
        const tree = own
          ? await own.send('Accessibility.getFullAXTree', {}, 10_000)
          : await main.send('Accessibility.getFullAXTree', { frameId: fid }, 10_000)
        ownerToFrame.set(parentSession.id + ':' + owner.backendNodeId, fid)
        frameTrees.set(fid, { nodes: tree.nodes, session: own ?? main, frameId: fid })
        count += tree.nodes.length
      } catch (e) { log.debug('frame tree failed', fid, e) }
    }))
  }

  const convert = (nodes: any[], session: Session, frameId: string, rootId?: string): SNode => {
    const byId = new Map<string, any>()
    for (const n of nodes) byId.set(n.nodeId, n)
    const isMainSession = session === main
    const visit = (n: any, depth: number): SNode[] => {
      if (depth > 200) return []
      const role: string = n.role?.value ?? 'generic'
      const kids = (): SNode[] => (n.childIds ?? []).flatMap((id: string) => { const c = byId.get(id); return c ? visit(c, depth + 1) : [] })
      if (n.ignored) return kids()
      if (SKIP.has(role)) return role === 'LineBreak' ? [{ role: 'StaticText', name: '', text: ' ', props: [], sessionId: session.id, frameId, children: [], clickable: false, focusable: false }] : []
      const bid: number | undefined = n.backendDOMNodeId
      const info = bid !== undefined && isMainSession ? dom.map.get(bid) : undefined
      const node: SNode = {
        role,
        name: tab.redact(oneLine(String(n.name?.value ?? ''))),
        props: [],
        backendNodeId: bid,
        sessionId: session.id,
        frameId,
        children: [],
        clickable: !!(info?.clickable || info?.pointer),
        focusable: prop(n, 'focusable') === true,
        bounds: info?.bounds,
      }
      // Keep edge spaces in text runs ("nylon, " + "12 mm") so joins read right.
      if (role === 'StaticText') { node.text = tab.redact(String(n.name?.value ?? '').replace(/\s+/g, ' ')); return [node] }
      const v = n.value?.value
      if (v !== undefined && v !== null && v !== '') node.value = tab.redact(String(v))
      for (const p of n.properties ?? []) {
        const f = STATE_PROPS[p.name]
        if (f) { const s = f(p.value?.value); if (s) node.props.push(s) }
        if (p.name === 'level') node.level = p.value?.value
        if (p.name === 'url') node.url = p.value?.value
      }
      if (role === 'Iframe' && bid !== undefined) {
        const fid = ownerToFrame.get(session.id + ':' + bid)
        const ft = fid ? frameTrees.get(fid) : undefined
        if (ft) {
          const sub = convert(ft.nodes, ft.session, ft.frameId)
          node.children = sub.children
          if (!node.name) node.name = sub.name
          return [node]
        }
      }
      node.children = kids()
      return [node]
    }
    const root = rootId ? byId.get(rootId) : nodes.find(n => !n.parentId) ?? nodes[0]
    if (!root) return { role: 'RootWebArea', name: '', props: [], sessionId: session.id, frameId, children: [], clickable: false, focusable: false }
    const out = visit(root, 0)
    return out.length === 1 ? out[0] : { role: 'RootWebArea', name: '', props: [], sessionId: session.id, frameId, children: out, clickable: false, focusable: false }
  }

  let root = convert(ax.nodes, main, tab.mainFrameId)
  if (opts.root) {
    const found = findByBackend(root, opts.root.backendNodeId, opts.root.sessionId)
    if (!found) {
      // Not in the AX tree itself (ignored element): use its AX subtree.
      const s = tab.conn.sessions.get(opts.root.sessionId) ?? main
      const partial = await s.send('Accessibility.getPartialAXTree', { backendNodeId: opts.root.backendNodeId, fetchRelatives: false }).catch(() => null)
      const id = partial?.nodes?.[0]?.nodeId
      const src = s === main ? ax.nodes : [...frameTrees.values()].find(f => f.session === s)?.nodes
      root = id && src ? convert(src, s, tab.mainFrameId, id) : { ...root, children: [] }
    } else root = found
  }
  return { root, vp: dom.vp, count }
}

function findByBackend(n: SNode, bid: number, sid: string): SNode | undefined {
  if (n.backendNodeId === bid && n.sessionId === sid) return n
  for (const c of n.children) { const f = findByBackend(c, bid, sid); if (f) return f }
  return undefined
}

function inViewport(n: SNode, vp: { x: number; y: number; w: number; h: number }) {
  // The document's box is the LayoutView, which doesn't move with scrolling.
  if (!n.bounds || n.role === 'RootWebArea') return true
  const [x, y, w, h] = n.bounds
  if (w === 0 && h === 0) return true
  return x < vp.x + vp.w && x + w > vp.x && y < vp.y + vp.h && y + h > vp.y
}

function hasControl(n: SNode): boolean {
  for (const c of n.children) if (INTERACTIVE.has(c.role) || hasControl(c)) return true
  return false
}

function nodeText(n: SNode): string {
  if (n.role === 'StaticText') return n.text ?? ''
  return n.children.map(nodeText).join('')
}

function wantsRef(n: SNode, interactiveOnly: boolean): boolean {
  if (n.backendNodeId === undefined) return false
  if (interactiveOnly) return INTERACTIVE.has(n.role) || n.clickable || n.focusable
  if (REF_ROLES.has(n.role) && (INTERACTIVE.has(n.role) || n.name || n.role === 'Iframe' || n.role === 'heading')) return true
  return n.clickable || n.focusable
}

/** Renders the outline and assigns refs. */
export async function snapshot(tab: Tab, opts: SnapshotOptions = {}): Promise<Snapshot> {
  const t0 = performance.now()
  const { root, vp, count } = await buildTree(tab, opts)
  const maxChars = opts.maxChars ?? 25_000
  const textLimit = opts.textLimit ?? 300
  let interactive = opts.mode === 'interactive'
  const auto = !opts.mode || opts.mode === 'auto'
  const viewportOnly = opts.scope === 'viewport'
  const showUrls = opts.urls !== false
  const origin = (() => { try { return new URL(tab.url).origin } catch { return '' } })()

  interface Line { depth: number; text: string; node?: SNode; inline?: string }
  let lines: Line[] = []
  let cands: RefCandidate[] = []
  let candNodes: SNode[] = []
  let nth = new Map<string, number>()

  const addRefCand = (n: SNode) => {
    const key = `${n.frameId}|${n.role}|${n.name}`
    const i = nth.get(key) ?? 0
    nth.set(key, i + 1)
    cands.push({ backendNodeId: n.backendNodeId!, sessionId: n.sessionId, frameId: n.frameId, role: n.role, name: n.name, nth: i })
    candNodes.push(n)
  }

  const fmtUrl = (u: string) => {
    if (!showUrls || !u || u.startsWith('javascript:')) return ''
    let s = u
    if (origin && u.startsWith(origin + '/')) s = u.slice(origin.length)
    return ' → ' + truncate(s, 90)
  }

  const label = (n: SNode): string => {
    const role = n.clickable && TRANSPARENT.has(n.role) ? 'clickable' : n.role
    let s = role
    if (n.name) s += ' ' + JSON.stringify(truncate(n.name, 160))
    const flags = [...n.props]
    if (n.role === 'heading' && n.level) flags.unshift('level=' + n.level)
    for (const f of flags) s += ` [${f}]`
    if (n.ref) s += ` [ref=${n.ref}]`
    if (n.value !== undefined && !['slider', 'progressbar', 'scrollbar'].includes(n.role) || (n.value !== undefined && n.role === 'slider')) {
      if (n.value !== n.name) s += ': ' + JSON.stringify(truncate(n.value!, 200))
    }
    if (n.role === 'link' && n.url) s += fmtUrl(n.url)
    return s
  }

  // Emits a node; inline text runs are buffered and flushed as one line.
  const walk = (n: SNode, depth: number, out: Line[]) => {
    if (viewportOnly && !inViewport(n, vp)) {
      // Containers without bounds may still hold visible children.
      if (n.bounds) return
    }
    const isText = n.role === 'StaticText'
    if (isText) {
      if (interactive) return
      const t = n.text ?? ''
      const last = out[out.length - 1]
      if (last && last.node === TEXT_MARK && last.depth === depth) last.text += t
      else out.push({ depth, text: t, node: TEXT_MARK })
      return
    }
    if (n.clickable && (NEVER_CLICKABLE.has(n.role) || (TRANSPARENT.has(n.role) && hasControl(n)))) n.clickable = false
    const ref = wantsRef(n, interactive)
    const transparent = (TRANSPARENT.has(n.role) && !n.clickable) || (NAMED_ONLY.has(n.role) && !n.name && !ref) || n.role === 'RootWebArea' && depth === 0
    if (transparent && !(ref && n.clickable)) {
      const block = BLOCK_ROLES.has(n.role)
      if (block) out.push({ depth, text: '', node: BREAK_MARK })
      for (const c of n.children) walk(c, depth, out)
      if (block) out.push({ depth, text: '', node: BREAK_MARK })
      return
    }
    if (interactive && !ref && !LANDMARKS.has(n.role) && n.role !== 'heading' && n.role !== 'Iframe' && n.role !== 'RootWebArea') {
      for (const c of n.children) walk(c, depth, out)
      return
    }
    if (ref) addRefCand(n)
    const self: Line = { depth, text: '', node: n }
    out.push(self)
    // Children: drop text that only repeats the name.
    const sub: Line[] = []
    for (const c of n.children) walk(c, depth + 1, sub)
    const nameText = n.name.replace(/\s+/g, '')
    const valueText = (n.value ?? '').replace(/\s+/g, '')
    const kept = sub.filter(l => {
      if (l.node === BREAK_MARK) return false
      if (l.node !== TEXT_MARK) return true
      const t = l.text.replace(/\s+/g, '')
      return !((nameText && nameText.includes(t)) || (valueText && valueText === t))
    })
    // A single text child goes on the same line: `- paragraph: text`.
    if (kept.length === 1 && kept[0].node === TEXT_MARK && !n.value) {
      self.inline = kept[0].text
      return
    }
    // Table rows of plain cells collapse to `cell | cell | cell`.
    if (n.role === 'row' && kept.length > 1 && kept.every(l => l.node && l.node !== TEXT_MARK && l.node.role.endsWith('cell') || l.node && (l.node as any).role === 'columnheader') && kept.every(l => l.depth === depth + 1)) {
      const allLeaf = kept.every(l => l.node && l.node !== TEXT_MARK && !l.node.ref && !(l.node.children.some(c => c.role !== 'StaticText')))
      if (allLeaf) {
        self.inline = kept.map(l => (l.node as SNode).name || l.inline || '').join(' | ')
        return
      }
    }
    out.push(...kept)
  }
  const TEXT_MARK = {} as SNode
  const BREAK_MARK = {} as SNode
  const collect = () => {
    lines = []; cands = []; candNodes = []; nth = new Map()
    walk(root, 0, lines)
    for (let i = lines.length - 1; i >= 0; i--) if (lines[i].node === BREAK_MARK) lines.splice(i, 1)
    // A label's text right before its control repeats the control's name.
    for (let i = lines.length - 2; i >= 0; i--) {
      const l = lines[i], next = lines[i + 1]
      if (l.node === TEXT_MARK && next.node && next.node !== TEXT_MARK && next.depth === l.depth && next.node.name && oneLine(l.text) === next.node.name) lines.splice(i, 1)
    }
  }
  const format = (ls: Line[], max: number) => {
    const rendered: string[] = []
    let chars = 0, shown = 0, truncated = false
    for (const l of ls) {
      let text: string
      if (l.node === TEXT_MARK) {
        const t = oneLine(l.text)
        if (!t) continue
        text = '- text: ' + truncate(t, textLimit)
      } else {
        text = '- ' + label(l.node!)
        const inl = l.inline
        if (inl) { const t = oneLine(inl); if (t) text += ': ' + truncate(t, textLimit) }
      }
      const line = '  '.repeat(l.depth) + text
      if (chars + line.length + 1 > max) { truncated = true; break }
      rendered.push(tab.redact(line))
      chars += line.length + 1
      shown++
    }
    return { rendered, chars, shown, truncated }
  }

  // One pass over the tree; refs come from it, so every view shares them.
  collect()
  for (const c of cands) c.total = nth.get(`${c.frameId}|${c.role}|${c.name}`)
  const refs = tab.refs.assign(cands, !opts.root && !viewportOnly)
  candNodes.forEach((n, i) => { n.ref = refs[i] })
  const refCount = cands.length
  const full = interactive ? undefined : format(lines, Infinity)
  let autoInteractive: Snapshot['autoInteractive']
  if (auto && full && full.chars > (opts.autoLimit ?? 12_000)) {
    // Big page: show controls, headings and landmarks; refs are already set.
    interactive = true
    collect()
    autoInteractive = { fullChars: full.chars }
  }
  const out = format(lines, maxChars)
  const rendered = out.rendered
  if (out.truncated) {
    rendered.push(`… truncated at ${maxChars} characters (${lines.length - out.shown} more lines). Narrow it with root (a ref or selector), scope: "viewport", or use find.`)
  }
  return {
    lines: rendered,
    fullLines: full && !opts.root && !viewportOnly ? full.rendered : undefined,
    autoInteractive,
    text: rendered.join('\n'),
    truncated: out.truncated,
    nodes: count,
    refs: refCount,
    ms: Math.round(performance.now() - t0),
    tree: root,
  }
}

/** Line-based diff (Myers would be overkill: snapshots are a few hundred lines). */
export function diffLines(beforeAll: string[], afterAll: string[]): string[] {
  // Changes are usually local: strip the shared head and tail first.
  let head = 0
  while (head < beforeAll.length && head < afterAll.length && beforeAll[head] === afterAll[head]) head++
  let tail = 0
  while (tail < beforeAll.length - head && tail < afterAll.length - head && beforeAll[beforeAll.length - 1 - tail] === afterAll[afterAll.length - 1 - tail]) tail++
  const before = beforeAll.slice(head, beforeAll.length - tail)
  const after = afterAll.slice(head, afterAll.length - tail)
  const n = before.length, m = after.length
  if (n * m > 4_000_000) return ['(most of the page changed; take a snapshot)']
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = before[i] === after[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: string[] = []
  let i = 0, j = 0
  while (i < n || j < m) {
    if (i < n && j < m && before[i] === after[j]) { i++; j++; continue }
    if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) out.push('+ ' + after[j++])
    else out.push('- ' + before[i++])
  }
  return out
}

/** Searches the tree by text and/or role; returns matching nodes with context. */
export function findNodes(root: SNode, query: { text?: string; role?: string; limit?: number }): { node: SNode; path: string[] }[] {
  const q = query.text?.toLowerCase()
  const role = query.role?.toLowerCase()
  const out: { node: SNode; path: string[] }[] = []
  const walk = (n: SNode, path: string[]) => {
    if (out.length >= (query.limit ?? 30)) return
    if (n.role !== 'StaticText') {
      const hay = (n.name + ' ' + (n.value ?? '') + ' ' + (n.children.length < 6 ? nodeText(n) : '')).toLowerCase()
      const roleOk = !role || n.role.toLowerCase() === role || (role === 'clickable' && n.clickable)
      const textOk = !q || hay.includes(q)
      if (roleOk && textOk && n.backendNodeId !== undefined && (q || role) && !(TRANSPARENT.has(n.role) && !n.clickable && !role)) {
        out.push({ node: n, path })
      }
      const here = (LANDMARKS.has(n.role) || n.role === 'heading' || n.role === 'dialog' || n.role === 'Iframe') && n.name ? [...path, `${n.role} "${truncate(n.name, 40)}"`] : path
      for (const c of n.children) walk(c, here)
    }
  }
  walk(root, [])
  // Prefer the most specific match: drop ancestors of other matches.
  return out.filter(m => !out.some(o => o !== m && isAncestor(m.node, o.node)))
}

function isAncestor(a: SNode, b: SNode): boolean {
  for (const c of a.children) if (c === b || isAncestor(c, b)) return true
  return false
}
