import { z } from 'zod'
import { tool, lines } from './registry.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { isAlive } from '../browser/launcher.js'

tool({
  name: 'browser_status',
  title: 'Helm status',
  toolset: 'core',
  description: 'Shows which Helm this server controls (version, launched or attached, profile, port), whether the bridge extension is working, the current tab and open tab count. Connects (launching Helm if needed).',
  annotations: { readOnlyHint: true },
  schema: {},
  async handler(_a, ctx) {
    const h = ctx.helm
    await h.ensure()
    const tabs = await h.pageTargets()
    await h.privileged.bridge()
    return lines(
      `${h.version}: ${h.attachedTo}`,
      h.cfg.isolated ? 'Isolated: this server\'s tabs live in their own browser context.' : '',
      `Bridge extension: ${h.privileged.bridgeId ? `ready (${h.privileged.bridgeBuiltIn ? 'built into Helm' : 'installed by Helm MCP'})` : `unavailable (${h.privileged.bridgeError ?? 'disabled'}); tab groups, pinning, incognito windows and history fall back or are off`}`,
      `${tabs.length} tabs. Current: ${h.current ? `${h.current.handle} ${h.current.url}` : 'none yet (the active tab is used)'}`,
      h.restarts ? `Reconnected ${h.restarts} time(s); tab handles were reset.` : '',
      h.contexts.size ? `Contexts: ${[...h.contexts.keys()].join(', ')}` : '',
      h.router.routes.size ? `${h.router.routes.size} request routes active.` : '',
      h.downloadDir ? `Downloads go to ${h.downloadDir}.` : '',
    )
  },
})

tool({
  name: 'browser_connect',
  title: 'Connect to a Helm',
  toolset: 'tabs',
  description: 'Switches which Helm this server drives: a DevTools port, a WebSocket URL, your everyday Helm in approval mode (turn on chrome://inspect/#remote-debugging there first), or a freshly launched Helm with a given profile. The previous Helm keeps running.',
  schema: {
    port: z.number().int().min(1).max(65535).optional(),
    wsUrl: z.string().optional(),
    attachUser: z.boolean().optional().describe('Attach to your own running Helm; it asks you to approve.'),
    profile: z.string().optional().describe('Launch (or reuse) Helm with this profile folder.'),
    executable: z.string().optional().describe('Path to Helm.app or its binary.'),
    headless: z.boolean().optional(),
    isolated: z.boolean().optional(),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    await h.privileged.closeAll().catch(() => {})
    h.conn?.close()
    h.conn = undefined
    h.launched = undefined
    Object.assign(h.cfg, { port: a.port, wsUrl: a.wsUrl, attachUser: a.attachUser, profile: a.profile ?? h.cfg.profile, executable: a.executable ?? h.cfg.executable, headless: a.headless ?? h.cfg.headless, isolated: a.isolated ?? h.cfg.isolated })
    await h.ensure()
    const tabs = await h.pageTargets()
    return `Connected to ${h.version}: ${h.attachedTo}. ${tabs.length} tabs.`
  },
})

tool({
  name: 'browser_close',
  title: 'Quit or disconnect',
  toolset: 'tabs',
  description: 'Quits Helm if this server launched it; otherwise just disconnects and leaves the user\'s Helm running.',
  annotations: { destructiveHint: true },
  schema: {},
  async handler(_a, ctx) {
    const h = ctx.helm
    if (!h.conn || h.conn.closed) return 'Not connected.'
    if (h.launched) {
      const pid = h.launched.pid
      await h.privileged.closeAll()
      await h.conn.send('Browser.close').catch(() => {})
      h.conn.close()
      h.conn = undefined
      // Give Helm time to save and quit; then stop the process we started.
      for (let i = 0; i < 40 && isAlive(pid); i++) await sleep(200)
      if (isAlive(pid)) { try { process.kill(pid, 'SIGTERM') } catch {} }
      return `Quit Helm (pid ${pid}). The next tool call launches it again.`
    }
    h.conn.close()
    h.conn = undefined
    return 'Disconnected; your Helm keeps running.'
  },
})
