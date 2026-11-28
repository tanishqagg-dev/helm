// Tool definitions and the shared plumbing every tool uses: argument
// schemas, result formatting, error handling, per-tab serialisation.
import { z } from 'zod'
import type { Helm } from '../browser/helm.js'
import type { Tab } from '../browser/tab.js'
import { ToolError } from '../util/errors.js'

export const TOOLSETS = ['core', 'tabs', 'page', 'network', 'emulation', 'storage', 'downloads', 'data', 'sessions', 'logins', 'webmcp'] as const
export type Toolset = typeof TOOLSETS[number]

export type Content =
  | { type: 'text'; text: string }
  | { type: 'image'; data: string; mimeType: string }

export interface ToolResult { content: Content[]; isError?: boolean }

export interface Ctx { helm: Helm }

export interface ToolDef {
  name: string
  title: string
  description: string
  toolset: Toolset
  schema: z.ZodRawShape
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean; openWorldHint?: boolean }
  handler: (args: any, ctx: Ctx) => Promise<ToolResult | string>
}

export const registry: ToolDef[] = []

export function tool<S extends z.ZodRawShape>(def: Omit<ToolDef, 'schema' | 'handler'> & { schema: S; handler: (args: z.infer<z.ZodObject<S>>, ctx: Ctx) => Promise<ToolResult | string> }) {
  if (registry.some(t => t.name === def.name)) throw new Error('duplicate tool ' + def.name)
  registry.push(def as unknown as ToolDef)
}

export const text = (t: string): ToolResult => ({ content: [{ type: 'text', text: t }] })

// --- shared schema pieces ----------------------------------------------------

export const tabArg = z.string().optional().describe('Tab handle such as "t2" (from tabs_list). Omit to use the current tab: the one you last used or opened.')
export const refArg = z.string().optional().describe('Element ref from snapshot or find, such as "e12".')
export const selectorArg = z.string().optional().describe('Instead of a ref: a CSS selector (pierces open shadow roots), "text=Sign in", "role=button[name=\\"Save\\"]" or an XPath ("//a[1]"). Waits up to 5 s for it to appear.')
export const targetArg = z.string().optional().describe('The element in plain words, e.g. "Sign in button", "email field", "Add to cart", "second Delete button". No snapshot needed. If several elements fit, the error lists them with refs.')
export const observeArg = z.enum(['diff', 'snapshot', 'none']).optional().describe('What to return after the action: diff (default) = what changed on the page; snapshot = the page outline; none = nothing (fastest).')
export const timeoutArg = (ms: number) => z.number().int().positive().max(300_000).optional().describe(`Timeout in ms (default ${ms}).`)

/** Runs `fn` on a tab, one action at a time per tab. */
export async function onTab<T>(ctx: Ctx, handle: string | undefined, fn: (tab: Tab) => Promise<T>): Promise<T> {
  const tab = await ctx.helm.tab(handle)
  ctx.helm.markTab(tab, 'working').catch(() => {})
  // A JS dialog blocks the page: anything sent to it would hang.
  tab.assertNoDialog()
  return tab.withQueue(() => { tab.assertNoDialog(); return fn(tab) })
}

/**
 * Tools that could read a filled password refuse while any page holds one:
 * code in one tab can reach another (window.opener, same-origin frames).
 */
export function assertNoSecret(ctxOrTab: Ctx | Tab, what: string) {
  const helm = 'helm' in ctxOrTab ? ctxOrTab.helm : (ctxOrTab as Tab).helm
  const armed = helm.anyArmed()
  if (armed) {
    throw new ToolError(`${what} is blocked while ${armed.handle} (${new URL(armed.url).host}) holds a password Helm filled.`, 'Finish signing in first (click the sign-in button, so the page navigates). Snapshots, text and clicks still work; passwords show as dots.')
  }
}

export function fmtJson(v: unknown, max = 20_000): string {
  let s: string
  try { s = typeof v === 'string' ? v : JSON.stringify(v, null, 1) } catch { s = String(v) }
  if (s === undefined) s = 'undefined'
  return s.length > max ? s.slice(0, max) + `\n… (${s.length - max} more characters)` : s
}

/** JSON with one top-level key (or list item) per line, compact inside: readable and cheap in tokens. */
export function compactJson(v: unknown, max = 40_000): string {
  const one = (x: unknown) => JSON.stringify(x)
  let s: string
  if (Array.isArray(v)) s = '[\n' + v.map(one).join(',\n') + '\n]'
  else if (v && typeof v === 'object') {
    s = '{\n' + Object.entries(v as Record<string, unknown>).map(([k, x]) => Array.isArray(x) && x.length > 1 && typeof x[0] === 'object'
      ? `${one(k)}: [\n  ${x.map(one).join(',\n  ')}\n]`
      : `${one(k)}: ${one(x)}`).join(',\n') + '\n}'
  } else s = one(v) ?? 'undefined'
  return s.length > max ? s.slice(0, max) + `\n… (${s.length - max} more characters; pass a smaller limit or a selector)` : s
}

export function lines(...parts: (string | undefined | false | null | string[])[]): string {
  return parts.flat().filter((p): p is string => typeof p === 'string' && p.length > 0).join('\n')
}

export function tabLine(t: Tab): string {
  return `${t.handle}: ${t.title || '(untitled)'} — ${t.url}`
}
