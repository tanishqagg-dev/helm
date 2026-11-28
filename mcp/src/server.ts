// Builds the MCP server: registers every tool in the chosen toolsets and
// wraps handlers with connection handling and agent-readable errors.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { registry, text, type Toolset, type ToolDef } from './tools/registry.js'
import { errorText } from './util/errors.js'
import { CDPClosedError } from './cdp/connection.js'
import { log } from './util/log.js'
import type { Helm } from './browser/helm.js'
import './tools/browser.js'
import './tools/tabs.js'
import './tools/navigation.js'
import './tools/page.js'
import './tools/act.js'
import './tools/js.js'
import './tools/network.js'
import './tools/emulation.js'
import './tools/storage.js'
import './tools/data.js'
import './tools/sessions.js'
import './tools/logins.js'
import './tools/webmcp.js'

export const VERSION = '0.1.0'

export const INSTRUCTIONS = `Helm MCP drives the Helm browser for you.
- Start with snapshot: it lists the page with refs like [ref=e12]. Act with click, fill, fill_form, select_option, check, press_key, using those refs. Refs survive re-renders; after navigation take a new snapshot.
- Big pages: snapshot with mode "interactive" or scope "viewport", or use find to search. page_markdown reads articles.
- Tabs have handles (t1, t2). Tools default to the current tab: the last one you used or opened. You can work in background tabs; tab_focus shows one to the user.
- Action results report navigations, new tabs and dialogs. If a dialog is open, answer it with dialog.
- Browser data: prefs, helm_look, search_engines, history, bookmarks, extensions, downloads, cookies. Sign-ins: logins fills saved passwords without showing them to you.`

export function createServer(helm: Helm, toolsets: Set<Toolset>): McpServer {
  const server = new McpServer({ name: 'helm', title: 'Helm', version: VERSION }, { instructions: INSTRUCTIONS })
  for (const t of registry) {
    if (!toolsets.has(t.toolset)) continue
    server.registerTool(t.name, { title: t.title, description: t.description, inputSchema: t.schema, annotations: { title: t.title, openWorldHint: true, ...t.annotations } }, (async (args: any) => run(helm, t, args)) as any)
  }
  return server
}

async function run(helm: Helm, t: ToolDef, args: any) {
  const t0 = performance.now()
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await t.handler(args ?? {}, { helm })
      log.debug(`${t.name} ok in ${Math.round(performance.now() - t0)} ms`)
      return scrub(helm, typeof r === 'string' ? text(r) : r)
    } catch (e) {
      // Helm went away (crash, rebuild, quit). Reconnect; retry once if the
      // tool only reads.
      const helmGone = !helm.conn || helm.conn.closed
      if (helmGone && (e instanceof CDPClosedError || (e instanceof Error && /connection to Helm closed|target is gone/.test(e.message)))) {
        if (attempt === 0 && t.annotations?.readOnlyHint) {
          log.warn(`${t.name}: Helm connection lost, reconnecting`)
          try { await helm.ensure(); continue } catch (e2) { return fail(t, e2) }
        }
        return fail(t, new Error(`Helm closed or restarted during ${t.name}. Tab handles were reset: call tabs_list, and check whether the action took effect before retrying it.`))
      }
      return scrub(helm, fail(t, e))
    }
  }
}

/** Last line of defence: no filled password leaves the server, in results or errors. */
function scrub(helm: Helm, r: any) {
  for (const c of r.content ?? []) if (c.type === 'text') c.text = helm.redact(c.text)
  return r
}

function fail(t: ToolDef, e: unknown) {
  log.debug(`${t.name} failed`, e)
  return { isError: true, content: [{ type: 'text' as const, text: errorText(e) }] }
}

export function allTools(): ToolDef[] { return registry }
