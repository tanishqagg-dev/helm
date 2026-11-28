import { z } from 'zod'
import { tool, tabArg, refArg, selectorArg, onTab, lines, fmtJson, assertNoSecret } from './registry.js'
import { resolveTarget } from '../page/locate.js'
import { ToolError } from '../util/errors.js'
import { exceptionText } from '../browser/tab.js'
import { truncate } from '../util/text.js'
import type { Session } from '../cdp/connection.js'

function looksLikeFunction(src: string) {
  return /^\s*(async\s+)?(function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/.test(src)
}

tool({
  name: 'evaluate',
  title: 'Run JavaScript',
  toolset: 'core',
  description: [
    'Runs JavaScript in the page and returns the result as JSON. Pass an expression ("document.title") or a function ("(el, n) => el.children.length * n") with args; with ref/selector the element is the first argument.',
    'world "main" (default) sees the page\'s own variables; "isolated" is a private world the page cannot see or tamper with.',
    'extensionId runs the code in that extension\'s service worker instead.',
  ].join(' '),
  schema: {
    tab: tabArg,
    code: z.string().min(1).describe('An expression, or a function to call.'),
    args: z.array(z.any()).optional().describe('JSON arguments for a function.'),
    ref: refArg, selector: selectorArg,
    world: z.enum(['main', 'isolated']).optional(),
    frame: z.string().optional().describe('Ref of an <iframe> element: run inside that frame.'),
    extensionId: z.string().optional().describe('Run in this extension\'s service worker (see extensions).'),
    timeout: z.number().int().positive().max(300_000).optional().describe('ms (default 30000).'),
  },
  async handler(a, ctx) {
    if (a.extensionId) { assertNoSecret(ctx, 'Running JavaScript'); return evalInExtension(ctx.helm, a.extensionId, a.code, a.args ?? []) }
    return onTab(ctx, a.tab, async t => {
      assertNoSecret(t, 'Running JavaScript')
      // Code run here could watch the page; logins won't fill into it.
      t.agentCodeLoaderId = t.currentLoaderId
      const world = a.world ?? 'main'
      const timeoutMs = a.timeout ?? 30_000
      let frameId: string | undefined
      if (a.frame) {
        const fr = await resolveTarget(t, { ref: a.frame })
        const { node } = await fr.session.send('DOM.describeNode', { backendNodeId: fr.backendNodeId })
        frameId = node.frameId
        if (!frameId) throw new ToolError(`${fr.label} is not an iframe.`)
      }
      let value: unknown
      if (a.ref || a.selector) {
        if (!looksLikeFunction(a.code)) throw new ToolError('With ref or selector, code must be a function taking the element, e.g. "el => el.value".')
        const r = await resolveTarget(t, { ref: a.ref, selector: a.selector })
        let objectId = r.objectId
        let s: Session = r.session
        if (world === 'main') {
          // The isolated-world handle can't be used in the main world: re-resolve there.
          const ctxId = await t.contextId(r.frameId, 'main')
          const { object } = await s.send('DOM.resolveNode', { backendNodeId: r.backendNodeId, ...(ctxId ? { executionContextId: ctxId } : {}) })
          objectId = object.objectId
        }
        const res = await t.raceDialog(s.send('Runtime.callFunctionOn', {
          objectId, functionDeclaration: `function(...args) { return (${a.code})(this, ...args) }`,
          arguments: (a.args ?? []).map(v => ({ value: v })), returnByValue: true, awaitPromise: true, userGesture: true,
        }, timeoutMs))
        if (res.exceptionDetails) throw new ToolError(`JavaScript error: ${exceptionText(res.exceptionDetails)}`)
        value = res.result.value ?? (res.result.type === 'undefined' ? undefined : res.result.description)
      } else {
        const s = t.sessionForFrame(frameId)
        const contextId = await t.contextId(frameId, world)
        value = await runCode(s, a.code, a.args, contextId, timeoutMs, p => t.raceDialog(p))
      }
      // JSON for everything (strings quoted), so an empty string is visible.
      return t.redact(value === undefined ? 'undefined' : fmtJson(JSON.stringify(value, null, 1)))
    })
  },
})


/**
 * Runs code as written (statements allowed; REPL mode when it uses top-level
 * await). If it evaluates to a function, calls that with args.
 */
async function runCode(s: Session, code: string, args: unknown[] | undefined, contextId: number | undefined, timeoutMs: number, guard: <T>(p: Promise<T>) => Promise<T> = p => p): Promise<unknown> {
  const run = async (expression: string, repl: boolean) => {
    // REPL mode returns promises unawaited, so take the result by reference
    // and await it here.
    const res = await guard(s.send('Runtime.evaluate', { expression, contextId, returnByValue: !repl, awaitPromise: true, userGesture: true, replMode: repl, timeout: timeoutMs }, timeoutMs + 2000)).catch(e => {
      if (/Cannot find context/.test(e.message)) throw new ToolError('The frame navigated while the code was starting.', 'Run it again.')
      throw e
    })
    if (res.exceptionDetails) throw new ToolError(`JavaScript error: ${exceptionText(res.exceptionDetails)}`)
    let out = res.result
    if (repl && out.objectId && out.type !== 'function') {
      const r2 = out.subtype === 'promise'
        ? await guard(s.send('Runtime.awaitPromise', { promiseObjectId: out.objectId, returnByValue: true }, timeoutMs + 2000))
        : await s.send('Runtime.callFunctionOn', { objectId: out.objectId, functionDeclaration: 'function() { return this }', returnByValue: true })
      if (r2.exceptionDetails) throw new ToolError(`JavaScript error: ${exceptionText(r2.exceptionDetails)}`)
      out = r2.result
    }
    return out
  }
  let res = args?.length ? { type: 'function' } as any : await run(code, /\bawait\b/.test(code))
  if (res.type === 'function') res = await run(`(${code})(...${JSON.stringify(args ?? [])})`, false)
  return res.value ?? (res.type === 'undefined' ? undefined : res.description ?? res.type)
}

async function evalInExtension(helm: any, id: string, code: string, args: unknown[]) {
  const conn = await helm.ensure()
  const { targetInfos } = await conn.send('Target.getTargets')
  const sw = targetInfos.find((x: any) => (x.type === 'service_worker' || x.type === 'background_page') && x.url.startsWith(`chrome-extension://${id}/`))
  if (!sw) throw new ToolError(`Extension ${id} has no running service worker or background page.`, 'Wake it (open its popup or options page), or check the id with extensions action=list.')
  const s: Session = await conn.attach(sw.targetId, sw.type)
  try {
    const v = await runCode(s, code, args, undefined, 30_000)
    return v === undefined ? 'undefined' : fmtJson(JSON.stringify(v, null, 1))
  } finally { await s.detach() }
}

tool({
  name: 'init_scripts',
  title: 'Scripts on every page',
  toolset: 'page',
  description: 'Adds JavaScript that runs at the start of every new document in a tab (or all tabs), before the page\'s own scripts. Use to stub APIs, set globals or record events. Lists and removes scripts too.',
  schema: {
    action: z.enum(['add', 'remove', 'list']),
    script: z.string().optional().describe('For add: the source.'),
    tab: tabArg,
    allTabs: z.boolean().optional().describe('For add: every tab, including ones opened later.'),
    world: z.enum(['main', 'isolated']).optional().describe('main (default) or a private isolated world.'),
    id: z.string().optional().describe('For remove: the script id.'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      if (!h.initScripts.size) return 'No init scripts.'
      return lines([...h.initScripts.values()].map(s => `${s.id} (${s.scope === 'all' ? 'all tabs' : s.scope}, ${s.world}): ${truncate(s.source.replace(/\s+/g, ' '), 100)}`))
    }
    if (a.action === 'remove') {
      if (!a.id) throw new ToolError('Pass id.')
      await h.removeInitScript(a.id)
      return `Removed init script ${a.id}.`
    }
    if (!a.script) throw new ToolError('Pass script.')
    assertNoSecret(ctx, 'Adding scripts')
    let scope = 'all'
    if (!a.allTabs) { const t = await h.tab(a.tab); scope = t.handle }
    const sc = await h.addInitScript(a.script, a.world ?? 'main', scope)
    return `Added init script ${sc.id} for ${scope === 'all' ? 'all tabs' : scope}. It runs on the next page load (reload to apply now).`
  },
})

tool({
  name: 'console_logs',
  title: 'Console and errors',
  toolset: 'core',
  description: 'Returns the tab\'s recent console messages, uncaught exceptions and browser warnings (CSP, mixed content, failed loads), newest last.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    level: z.enum(['all', 'error', 'warn', 'info', 'log', 'debug']).optional().describe('all (default); error = errors only; warn = warnings and errors; info = info and log.'),
    limit: z.number().int().min(1).max(400).optional(),
    filter: z.string().optional().describe('Only messages containing this text.'),
    clear: z.boolean().optional().describe('Empty the buffer after reading.'),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const lvl = a.level ?? 'all'
    const ok = (l: string) => lvl === 'all' || l === lvl || (lvl === 'warn' && l === 'error') || (lvl === 'info' && ['info', 'log'].includes(l))
    let list = t.console.filter(e => ok(e.level) && (!a.filter || e.text.toLowerCase().includes(a.filter.toLowerCase())))
    list = list.slice(-(a.limit ?? 50))
    if (a.clear) t.console.length = 0
    if (!list.length) return `No ${lvl === 'all' ? '' : lvl + ' '}console messages on ${t.handle}.`
    return t.redact(lines(`${list.length} messages on ${t.handle}:`, list.map(e => `[${e.level}] ${truncate(t.redact(e.text), 500)}${e.url ? `  (${truncate(e.url, 80)}${e.line !== undefined ? ':' + (e.line + 1) : ''})` : ''}`)))
  },
})
