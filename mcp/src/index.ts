// helm-mcp: an MCP server that gives AI agents full control of Helm.
import { createServer as createHttpServer, type IncomingMessage } from 'node:http'
import { randomUUID } from 'node:crypto'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { Helm, type HelmConfig } from './browser/helm.js'
import { createServer, VERSION, allTools } from './server.js'
import { userHelmDataDirs } from './browser/launcher.js'
import { TOOLSETS, type Toolset } from './tools/registry.js'
import { log } from './util/log.js'
import { vaultAdd, vaultAddTotp, vaultRemove, vaultList } from './browser/vault.js'

const HELP = `helm-mcp ${VERSION}: MCP server for the Helm browser.

Usage: helm-mcp [options]

Which Helm:
  (default)            Launch Helm with its own agent profile, or reuse the one launched before.
  --port <n>           Attach to a Helm started with --remote-debugging-port=<n>.
  --ws <url>           Attach to a browser DevTools WebSocket URL.
  --attach-user        Attach to your running everyday Helm (Settings > System > "Let AI agents control Helm",
                       or chrome://inspect/#remote-debugging). Helm asks once; "Always allow" remembers this Mac.
  --use-my-profile     When Helm isn't open, start it with your own profile (tabs, logins) and agent access.
  --profile <dir>      Profile folder for the launched Helm (default ~/Library/Application Support/Helm MCP/Profile).
  --executable <path>  Helm.app or its binary (default: /Applications/Helm.app, then the dev build).
  --headless           Launch without windows.
  --close-on-exit      Quit the launched Helm when this server exits.

Behaviour:
  --isolated           Keep this server's tabs in their own browser context (own cookies). One per agent.
  --toolsets <list>    Comma-separated: ${TOOLSETS.join(', ')} (default all).
  --no-bridge          Don't install the Helm MCP Bridge extension (no tab groups, pinning, incognito, history API).
  --no-webmcp          Don't enable WebMCP in a launched Helm.
  --http <port>        Serve streamable HTTP on 127.0.0.1:<port>/mcp instead of stdio.
  --list-tools         Print the tools and exit.

Logins (run by a person, in a terminal; the agent never sees passwords):
  helm-mcp logins add <site> <username> [--password-stdin]
  helm-mcp logins add-totp <site> <username> [--secret-stdin]   (authenticator secret or otpauth:// link)
  helm-mcp logins remove <site> <username>
  helm-mcp logins list

Environment: HELM_PATH, HELM_MCP_PROFILE, HELM_MCP_PORT, HELM_MCP_TOOLSETS, HELM_MCP_LOG (log file), HELM_MCP_DEBUG=1.`

function parseArgs(argv: string[]) {
  const cfg: HelmConfig = { bridge: true, webmcp: true }
  let toolsets = new Set<Toolset>(TOOLSETS)
  let http: number | undefined
  let listTools = false
  const envSets = process.env.HELM_MCP_TOOLSETS
  const setToolsets = (v: string) => {
    const want = v.split(',').map(s => s.trim()).filter(Boolean)
    for (const w of want) if (!(TOOLSETS as readonly string[]).includes(w) && w !== 'all') throw new Error(`Unknown toolset "${w}". Known: ${TOOLSETS.join(', ')}`)
    toolsets = want.includes('all') ? new Set(TOOLSETS) : new Set(['core', ...want] as Toolset[])
  }
  if (envSets) setToolsets(envSets)
  if (process.env.HELM_MCP_PORT) cfg.port = Number(process.env.HELM_MCP_PORT)
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v }
    switch (a) {
      case '--port': cfg.port = Number(val()); break
      case '--ws': cfg.wsUrl = val(); break
      case '--attach-user': cfg.attachUser = true; break
      case '--use-my-profile': cfg.useMyProfile = true; break
      case '--profile': cfg.profile = val(); break
      case '--executable': cfg.executable = val(); break
      case '--headless': cfg.headless = true; break
      case '--close-on-exit': cfg.closeOnExit = true; break
      case '--isolated': cfg.isolated = true; break
      case '--no-bridge': cfg.bridge = false; break
      case '--no-webmcp': cfg.webmcp = false; break
      case '--mock-keychain': cfg.mockKeychain = true; break
      case '--launch-log': cfg.launchLog = val(); break
      case '--toolsets': setToolsets(val()); break
      case '--http': http = Number(val()); break
      case '--list-tools': listTools = true; break
      case '--help': case '-h': process.stdout.write(HELP + '\n'); process.exit(0)
      case '--version': process.stdout.write(VERSION + '\n'); process.exit(0)
      default: throw new Error(`Unknown option ${a}. Try --help.`)
    }
  }
  if (cfg.port === 9333) throw new Error('Port 9333 is reserved for another browser on this Mac; pick another port.')
  if (cfg.useMyProfile) {
    // Your real profile: real Keychain (a mock one would scramble saved
    // cookies and passwords), and Helm stays open when the server exits.
    cfg.profile = userHelmDataDirs()[0]
    cfg.mockKeychain = false
    cfg.closeOnExit = false
  }
  return { cfg, toolsets, http, listTools }
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  const s = Buffer.concat(chunks).toString('utf8')
  return s ? JSON.parse(s) : undefined
}

async function readSecret(prompt: string, fromStdin: boolean): Promise<string> {
  if (fromStdin || !process.stdin.isTTY) {
    const chunks: Buffer[] = []
    for await (const c of process.stdin) chunks.push(c as Buffer)
    return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '')
  }
  process.stderr.write(prompt)
  return new Promise(resolve => {
    let s = ''
    process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdin.on('data', (d: Buffer) => {
      for (const ch of d.toString('utf8')) {
        if (ch === '\r' || ch === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stderr.write('\n'); resolve(s); return }
        if (ch === '\u0003') { process.stderr.write('\n'); process.exit(130) }
        if (ch === '\u007f') s = s.slice(0, -1); else s += ch
      }
    })
  })
}

async function loginsCli(argv: string[]) {
  const [cmd, site, user] = argv
  if (cmd === 'list') { for (const e of vaultList()) process.stdout.write(`${e.site}\t${e.username}${e.totp ? '\t2FA' : ''}\t(added ${e.added.slice(0, 10)})\n`); return }
  if (!site || !user) { process.stderr.write('Usage: helm-mcp logins add|add-totp|remove <site> <username>\n'); process.exit(2) }
  if (cmd === 'add') {
    const pw = await readSecret(`Password for ${user} on ${site} (not shown): `, argv.includes('--password-stdin'))
    if (!pw) { process.stderr.write('Empty password; nothing saved.\n'); process.exit(1) }
    await vaultAdd(site, user, pw)
    process.stderr.write(`Saved ${user} on ${site} to the Keychain. Agents can now ask Helm to sign in; you approve each time.\n`)
    return
  }
  if (cmd === 'add-totp') {
    const secret = await readSecret(`Authenticator secret or otpauth:// link for ${user} on ${site} (not shown): `, argv.includes('--secret-stdin'))
    await vaultAddTotp(site, user, secret)
    process.stderr.write(`Saved the 2FA secret for ${user} on ${site}. Helm can now type its codes when the site asks, after you approve the sign-in.\n`)
    return
  }
  if (cmd === 'remove') { vaultRemove(site, user); process.stderr.write(`Removed ${user} on ${site}.\n`); return }
  process.stderr.write(`Unknown logins command ${cmd}.\n`); process.exit(2)
}

async function main() {
  if (process.argv[2] === 'logins') return loginsCli(process.argv.slice(3))
  let parsed
  try { parsed = parseArgs(process.argv.slice(2)) } catch (e: any) { process.stderr.write(e.message + '\n'); process.exit(2) }
  const { cfg, toolsets, http, listTools } = parsed
  if (listTools) {
    for (const t of allTools()) if (toolsets.has(t.toolset)) process.stdout.write(`${t.name.padEnd(22)} [${t.toolset}] ${t.description.split('. ')[0]}.\n`)
    return
  }
  const helm = new Helm(cfg)
  let shuttingDown = false
  const shutdown = async (why: string) => {
    if (shuttingDown) return
    shuttingDown = true
    log.info(`shutting down (${why})`)
    await Promise.race([helm.shutdown(), new Promise(r => setTimeout(r, 4000))])
    process.exit(0)
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('unhandledRejection', (e) => log.error('unhandled rejection', e))

  if (http) {
    const transports = new Map<string, StreamableHTTPServerTransport>()
    const srv = createHttpServer(async (req, res) => {
      try {
        if (!req.url?.startsWith('/mcp')) { res.writeHead(404).end('Helm MCP lives at /mcp'); return }
        const sid = req.headers['mcp-session-id'] as string | undefined
        let transport = sid ? transports.get(sid) : undefined
        const body = req.method === 'POST' ? await readBody(req) : undefined
        if (!transport) {
          if (sid) { res.writeHead(404, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message: 'Unknown session' }, id: null })); return }
          const t = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: id => { transports.set(id, t) },
            enableDnsRebindingProtection: true,
            allowedHosts: [`127.0.0.1:${http}`, `localhost:${http}`],
          })
          t.onclose = () => { if (t.sessionId) transports.delete(t.sessionId) }
          await createServer(helm, toolsets).connect(t)
          transport = t
        }
        await transport.handleRequest(req, res, body)
      } catch (e: any) {
        log.error('http request failed', e)
        if (!res.headersSent) res.writeHead(500).end(e.message)
      }
    })
    srv.listen(http, '127.0.0.1', () => log.info(`Helm MCP on http://127.0.0.1:${http}/mcp`))
    return
  }

  const server = createServer(helm, toolsets)
  const transport = new StdioServerTransport()
  transport.onclose = () => shutdown('client closed')
  process.stdin.on('end', () => shutdown('stdin closed'))
  await server.connect(transport)
  log.info(`helm-mcp ${VERSION} ready on stdio (${[...toolsets].join(', ')})`)
}

main().catch(e => { log.error(e); process.exit(1) })
