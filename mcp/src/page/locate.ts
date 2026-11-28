// Turns what the agent points at (a ref, a selector, or coordinates) into a
// live DOM node, re-finding refs whose node was replaced.
import type { Session } from '../cdp/connection.js'
import { CDPError } from '../cdp/connection.js'
import type { Tab } from '../browser/tab.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { truncate } from '../util/text.js'
import { snapshot } from './snapshot.js'
import { pick } from './match.js'

export interface TargetSpec {
  ref?: string
  selector?: string
  /** Plain words: "Sign in button", "email field", "second Delete button". */
  target?: string
}

export interface Resolved {
  session: Session
  frameId: string
  backendNodeId: number
  objectId: string
  label: string
  ref?: string
  refound?: boolean
}

const DESCRIBE = `function() {
  const e = this; if (!e || !e.tagName) return String(e && e.nodeName || 'node');
  let s = e.tagName.toLowerCase();
  if (e.id) s += '#' + e.id;
  const cls = (typeof e.className === 'string' ? e.className : '').trim().split(/\\s+/).filter(Boolean).slice(0, 2);
  if (cls.length) s += '.' + cls.join('.');
  const t = (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
  return t ? s + ' "' + t + '"' : s;
}`

export async function describe(tab: Tab, s: Session, objectId: string): Promise<string> {
  return tab.callOn<string>(s, objectId, DESCRIBE).catch(() => 'element')
}

async function resolveBackend(s: Session, backendNodeId: number): Promise<string | null> {
  try {
    const { object } = await s.send('DOM.resolveNode', { backendNodeId, objectGroup: 'helm-mcp' })
    return object?.objectId ?? null
  } catch { return null }
}

async function isConnected(tab: Tab, s: Session, objectId: string): Promise<boolean> {
  return tab.callOn<boolean>(s, objectId, 'function() { return this.isConnected }').catch(() => false)
}

/** Root (document) object of a frame, for AX queries. */
async function frameDocument(tab: Tab, frameId: string): Promise<{ session: Session; objectId: string } | null> {
  const s = tab.sessionForFrame(frameId)
  try {
    const ctx = await tab.contextId(frameId, 'isolated')
    const r = await s.send('Runtime.evaluate', { expression: 'document', contextId: ctx, returnByValue: false })
    return r.result?.objectId ? { session: s, objectId: r.result.objectId } : null
  } catch { return null }
}

export async function resolveRef(tab: Tab, ref: string): Promise<Resolved> {
  const norm = ref.trim().replace(/^\[?ref=/, '').replace(/\]$/, '')
  const e = tab.refs.get(norm)
  if (!e) {
    const hint = /^e\d+$/.test(norm) ? 'Refs come from snapshot or find and reset when the page navigates. Take a new snapshot.' : 'Refs look like "e12". Pass a CSS selector with `selector` instead if you have one.'
    throw new ToolError(`Unknown ref "${ref}" on tab ${tab.handle}.`, hint)
  }
  const label = `${e.role}${e.name ? ` "${truncate(e.name, 60)}"` : ''}`
  const s = tab.conn.sessions.get(e.sessionId) ?? (e.sessionId === tab.session?.id ? tab.session : undefined)
  if (s && !s.detached) {
    const objectId = await resolveBackend(s, e.backendNodeId)
    if (objectId && await isConnected(tab, s, objectId)) {
      return { session: s, frameId: e.frameId, backendNodeId: e.backendNodeId, objectId, label, ref: norm }
    }
  }
  // The node is gone (re-rendered or the frame reloaded). Find its twin by
  // role + accessible name, in the same frame.
  const doc = await frameDocument(tab, e.frameId)
  if (doc) {
    const q = await doc.session.send('Accessibility.queryAXTree', { objectId: doc.objectId, accessibleName: e.name || undefined, role: e.role }).catch(() => null)
    const nodes = (q?.nodes ?? []).filter((n: any) => !n.ignored && n.backendDOMNodeId)
    // One match: it's the twin. Several: trust the index only if the page
    // still has as many matches as the snapshot saw (rows may have shifted).
    const pick = nodes.length === 1 ? nodes[0] : (e.total !== undefined && e.nth >= 0 && nodes.length === e.total ? nodes[e.nth] : undefined)
    if (pick) {
      const objectId = await resolveBackend(doc.session, pick.backendDOMNodeId)
      if (objectId) {
        tab.refs.repoint(norm, pick.backendDOMNodeId, doc.session.id)
        return { session: doc.session, frameId: e.frameId, backendNodeId: pick.backendDOMNodeId, objectId, label, ref: norm, refound: true }
      }
    }
    if (nodes.length > 1) throw new ToolError(`Ref ${norm} (${label}) went stale and ${nodes.length} elements now match it.`, 'Take a new snapshot and use the new ref.')
  }
  throw new ToolError(`The element for ref ${norm} (${label}) is no longer on the page.`, 'The page changed. Take a new snapshot (or use find) and retry with a fresh ref.')
}

// Selector engine run in the page's isolated world. Supports CSS (piercing
// open shadow roots), "text=…" (visible text, case-insensitive substring),
// "xpath=…" or "//…", and "role=button[name=\"Save\"]" is handled outside.
const QUERY = `(sel, all) => {
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' };
  const deep = (root, css, out) => {
    try { root.querySelectorAll(css).forEach(e => out.push(e)) } catch (err) { throw new Error('Invalid selector: ' + css) }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    for (let n = walker.currentNode; n; n = walker.nextNode()) if (n.shadowRoot) deep(n.shadowRoot, css, out);
    return out;
  };
  let found = [];
  if (sel.startsWith('text=')) {
    const want = sel.slice(5).replace(/^"|"$/g, '').toLowerCase().trim();
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_ELEMENT);
    const hits = [];
    for (let n = walker.currentNode; n; n = walker.nextNode()) {
      const t = (n.innerText || (n.type === 'password' ? '' : n.value) || n.getAttribute('aria-label') || '').toLowerCase().replace(/\\s+/g, ' ').trim();
      if (t && t.includes(want) && visible(n)) hits.push(n);
    }
    // Keep the innermost matches.
    found = hits.filter(h => !hits.some(o => o !== h && h.contains(o)));
  } else if (sel.startsWith('xpath=') || sel.startsWith('//') || sel.startsWith('(//')) {
    const xp = sel.startsWith('xpath=') ? sel.slice(6) : sel;
    const r = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    for (let i = 0; i < r.snapshotLength; i++) found.push(r.snapshotItem(i));
  } else {
    found = deep(document, sel.startsWith('css=') ? sel.slice(4) : sel, []);
  }
  if (all) return found.length;
  const vis = found.filter(visible);
  return vis[0] || found[0] || null;
}`

/** Finds an element by selector in the main frame, then in child frames. Waits up to `timeoutMs`. */
export async function resolveSelector(tab: Tab, selector: string, timeoutMs = 5000): Promise<Resolved> {
  // Matching on value attributes could probe a filled password a character at a time.
  if (tab.helm.anyArmed() && /\[\s*value/i.test(selector)) throw new ToolError('Selectors on value attributes are blocked while a filled password is on a page.', 'Use a ref from snapshot, or finish signing in first.')
  const role = /^role=([\w-]+)(?:\[name=(["'])(.*)\2\])?$/.exec(selector.trim())
  const end = Date.now() + timeoutMs
  for (;;) {
    const frames = [tab.mainFrameId, ...[...tab.frameParents.keys()].slice(0, 30)]
    for (const fid of frames) {
      try {
        if (role) {
          const doc = await frameDocument(tab, fid)
          if (!doc) continue
          const q = await doc.session.send('Accessibility.queryAXTree', { objectId: doc.objectId, role: role[1], accessibleName: role[3] })
          const n = (q.nodes ?? []).find((n: any) => !n.ignored && n.backendDOMNodeId)
          if (!n) continue
          const objectId = await resolveBackend(doc.session, n.backendDOMNodeId)
          if (objectId) return { session: doc.session, frameId: fid, backendNodeId: n.backendDOMNodeId, objectId, label: selector }
          continue
        }
        const s = tab.sessionForFrame(fid)
        const ctx = await tab.contextId(fid, 'isolated')
        const r = await s.send('Runtime.evaluate', { expression: `(${QUERY})(${JSON.stringify(selector)}, false)`, contextId: ctx, returnByValue: false })
        if (r.exceptionDetails) {
          const msg = r.exceptionDetails.exception?.description ?? r.exceptionDetails.text
          if (/Invalid selector/.test(msg)) throw new ToolError(`Invalid selector: ${selector}`, 'Use CSS, text=…, xpath=… or role=button[name="…"].')
          continue
        }
        if (r.result?.subtype === 'null' || !r.result?.objectId) continue
        const { node } = await s.send('DOM.describeNode', { objectId: r.result.objectId })
        return { session: s, frameId: fid, backendNodeId: node.backendNodeId, objectId: r.result.objectId, label: selector }
      } catch (e) {
        if (e instanceof ToolError) throw e
      }
    }
    if (Date.now() >= end) break
    await sleep(150)
  }
  throw new ToolError(`No element matches selector ${JSON.stringify(selector)} on ${tab.handle} (waited ${timeoutMs} ms).`, 'Check the selector, or take a snapshot and use a ref.')
}

/**
 * Finds an element from plain words, without a prior snapshot. Retries
 * briefly while the page is still rendering it. The pass also becomes the
 * baseline for the "what changed" report after the action.
 */
export async function resolveWords(tab: Tab, words: string, timeoutMs = 3000): Promise<Resolved> {
  const end = Date.now() + timeoutMs
  for (;;) {
    const snap = await snapshot(tab, { mode: 'full', maxChars: 1 })
    if (snap.fullLines) tab.lastSnapshot = { lines: snap.fullLines, epoch: tab.epoch }
    const p = pick(snap.tree, words)
    if (p && !p.ambiguous) {
      const n = p.node
      const s = tab.conn.sessions.get(n.sessionId) ?? tab.session!
      const objectId = await resolveBackend(s, n.backendNodeId!)
      if (objectId) return { session: s, frameId: n.frameId, backendNodeId: n.backendNodeId!, objectId, label: `${n.role}${n.name ? ` "${truncate(n.name, 60)}"` : ''}`, ref: n.ref }
    }
    if (p?.ambiguous) {
      const list = p.ambiguous.map(c => `- ${c.node.role}${c.node.name ? ` "${truncate(c.node.name, 70)}"` : ''}${c.node.ref ? ` [ref=${c.node.ref}]` : ''}${c.path.length ? `  (in ${c.path.slice(-2).join(' > ')})` : ''}`).join('\n')
      throw new ToolError(`"${words}" fits ${p.ambiguous.length} elements on ${tab.handle}:\n${list}`, 'Pass the ref of the one you mean, or add words ("second …", "in the cart", the role).')
    }
    if (Date.now() >= end) {
      throw new ToolError(`Nothing on ${tab.handle} matches "${words}".`, 'Use the words shown on the page (find lists close matches), or take a snapshot.')
    }
    await sleep(250)
  }
}

export async function resolveTarget(tab: Tab, spec: TargetSpec, timeoutMs?: number): Promise<Resolved> {
  await tab.attach()
  tab.assertNoDialog()
  if (spec.ref) return resolveRef(tab, spec.ref)
  if (spec.selector) return resolveSelector(tab, spec.selector, timeoutMs)
  if (spec.target) return resolveWords(tab, spec.target, timeoutMs)
  throw new ToolError('Say which element: `target` (plain words, e.g. "Sign in button"), `ref` (from snapshot) or `selector`.')
}

/** Offset of a frame's viewport inside the main frame's viewport (for OOPIFs). */
export async function frameOffset(tab: Tab, frameId: string): Promise<{ x: number; y: number }> {
  let x = 0, y = 0
  let f: string | undefined = frameId
  for (let i = 0; f && f !== tab.mainFrameId && i < 10; i++) {
    const own = tab.oopifs.get(f)
    const parent: string = tab.frameParents.get(f) || tab.mainFrameId
    if (own) {
      const ps = tab.sessionForFrame(parent)
      const owner = await ps.send('DOM.getFrameOwner', { frameId: f })
      const box = await ps.send('DOM.getBoxModel', { backendNodeId: owner.backendNodeId })
      x += box.model.content[0]
      y += box.model.content[1]
    }
    f = parent
  }
  return { x, y }
}

/** Scrolls the element into view and returns a clickable point in main-frame viewport coordinates. */
export async function elementPoint(tab: Tab, r: Resolved): Promise<{ x: number; y: number; w: number; h: number; box: { left: number; top: number; right: number; bottom: number } }> {
  const s = r.session
  await s.send('DOM.scrollIntoViewIfNeeded', { backendNodeId: r.backendNodeId }).catch(() =>
    tab.callOn(s, r.objectId, `function() { this.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }) }`).catch(() => {}))
  let quads: number[][] = []
  try {
    quads = (await s.send('DOM.getContentQuads', { backendNodeId: r.backendNodeId })).quads
  } catch (e) {
    if (e instanceof CDPError && /Could not compute content quads/.test(e.message)) quads = []
    else throw e
  }
  const areas = quads.map(q => ({ q, a: Math.abs((q[0] * q[3] - q[1] * q[2]) + (q[2] * q[5] - q[3] * q[4]) + (q[4] * q[7] - q[5] * q[6]) + (q[6] * q[1] - q[7] * q[0])) / 2 }))
    .filter(x => x.a > 1).sort((a, b) => b.a - a.a)
  if (!areas.length) {
    const why = await tab.callOn<string>(s, r.objectId, `function() {
      if (!this.isConnected) return 'it is no longer attached to the page';
      const cs = this.nodeType === 1 ? getComputedStyle(this) : null;
      if (cs && cs.display === 'none') return 'it has display: none';
      if (cs && cs.visibility === 'hidden') return 'it has visibility: hidden';
      const r = this.getBoundingClientRect ? this.getBoundingClientRect() : null;
      if (r && (r.width === 0 || r.height === 0)) return 'it has zero size';
      return 'it has no layout box';
    }`).catch(() => 'it has no layout box')
    throw new ToolError(`${r.label} is not visible: ${why}.`, 'It may be inside a closed menu or collapsed section. Open that first, or check the snapshot.')
  }
  const q = areas[0].q
  const off = s === tab.session ? { x: 0, y: 0 } : await frameOffset(tab, r.frameId)
  const xs = [q[0], q[2], q[4], q[6]].map(v => v + off.x), ys = [q[1], q[3], q[5], q[7]].map(v => v + off.y)
  const box = { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
  const metrics = await tab.session!.send('Page.getLayoutMetrics').catch(() => null)
  const vw = metrics?.cssLayoutViewport?.clientWidth ?? 1e5
  const vh = metrics?.cssLayoutViewport?.clientHeight ?? 1e5
  // Aim at the middle of the part that is on screen (tall elements, partly
  // scrolled panels). Off-screen means scrolling it into view failed.
  const vis = { left: Math.max(box.left, 0), top: Math.max(box.top, 0), right: Math.min(box.right, vw), bottom: Math.min(box.bottom, vh) }
  if (vis.right - vis.left < 1 || vis.bottom - vis.top < 1) {
    throw new ToolError(`${r.label} is outside the visible area and could not be scrolled into view.`, 'It may sit in a clipped or fixed container. Scroll its container (scroll with ref of the panel) or take a screenshot to see where it is.')
  }
  const x = (vis.left + vis.right) / 2, y = (vis.top + vis.bottom) / 2
  return { x, y, w: box.right - box.left, h: box.bottom - box.top, box }
}

/**
 * Checks that a click at (x, y) lands on the element (or inside it). Returns
 * null when it does, or a description of what covers it.
 */
export async function hitTest(tab: Tab, r: Resolved, x: number, y: number): Promise<string | null> {
  // Hit-test in the session that owns the element; OOPIFs use frame-local
  // coordinates. getNodeForLocation takes document coordinates.
  const s = r.session
  const off = s === tab.session ? { x: 0, y: 0 } : await frameOffset(tab, r.frameId).catch(() => null)
  if (!off) return null
  const m = await s.send('Page.getLayoutMetrics').catch(() => null)
  const sx = m?.cssVisualViewport?.pageX ?? 0, sy = m?.cssVisualViewport?.pageY ?? 0
  let hit: any
  try { hit = await s.send('DOM.getNodeForLocation', { x: Math.round(x - off.x + sx), y: Math.round(y - off.y + sy), includeUserAgentShadowDOM: true, ignorePointerEventsNone: true }) } catch { return null }
  if (!hit?.backendNodeId) return null
  if (hit.backendNodeId === r.backendNodeId) return null
  const hitObj = await resolveBackend(s, hit.backendNodeId)
  if (!hitObj) return null
  const main = s
  const ok = await tab.callOn<boolean>(main, r.objectId, `function(h) {
    for (let n = h; n; n = n.parentNode || n.host) if (n === this) return true;
    const lab = h.closest && h.closest('label');
    if (lab && lab.control === this) return true;
    if (this.tagName === 'LABEL' && this.control && (this.control === h || this.control.contains(h))) return true;
    return false;
  }`, [{ objectId: hitObj }]).catch(() => true)
  if (ok) return null
  return describe(tab, main, hitObj)
}
