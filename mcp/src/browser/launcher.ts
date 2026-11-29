// Finds, launches and discovers Helm instances.
import { spawn, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync, mkdirSync, readFileSync, rmSync, openSync, readlinkSync } from 'node:fs'
import { homedir, platform } from 'node:os'
import { join } from 'node:path'
import { sleep } from '../util/async.js'
import { ToolError } from '../util/errors.js'
import { log } from '../util/log.js'

const HOME = homedir()

/** Where Helm builds usually live, most preferred first. */
export function helmCandidates(): string[] {
  const list: string[] = []
  if (process.env.HELM_PATH) list.push(process.env.HELM_PATH)
  if (platform() === 'darwin') {
    list.push('/Applications/Helm.app/Contents/MacOS/Helm')
    list.push(join(HOME, 'Applications/Helm.app/Contents/MacOS/Helm'))
    list.push(join(HOME, 'Developer/helm/build/src/out/Default/Helm.app/Contents/MacOS/Helm'))
    list.push(join(HOME, 'Developer/helm-build.noindex/src/out/Default/Helm.app/Contents/MacOS/Helm'))
  } else if (platform() === 'linux') {
    list.push('/usr/bin/helm-browser', '/opt/helm/helm')
  }
  return list
}

export function findHelm(explicit?: string): string {
  if (explicit) {
    const p = explicit.endsWith('.app') ? join(explicit, 'Contents/MacOS/Helm') : explicit
    if (!existsSync(p)) throw new ToolError(`No Helm executable at ${p}`, 'Pass the path to Helm.app or its Contents/MacOS/Helm binary.')
    return p
  }
  for (const c of helmCandidates()) if (existsSync(c)) return c
  throw new ToolError('Could not find Helm.', `Install Helm to /Applications, or set HELM_PATH. Looked in:\n${helmCandidates().join('\n')}`)
}

/** True for the local component (dev) build, which wants a mock keychain. */
export function isDevBuild(exe: string) {
  return exe.includes('/out/Default/') || exe.includes('/out/Release/')
}

export function defaultProfileDir(): string {
  if (process.env.HELM_MCP_PROFILE) return process.env.HELM_MCP_PROFILE
  if (platform() === 'darwin') return join(HOME, 'Library/Application Support/Helm MCP/Profile')
  return join(HOME, '.config/helm-mcp/profile')
}

/** Helm's own (everyday) profile folders, for approval-mode attach. */
export function userHelmDataDirs(): string[] {
  if (process.env.HELM_MCP_USER_PROFILE) return [process.env.HELM_MCP_USER_PROFILE]
  if (platform() !== 'darwin') return [join(HOME, '.config/helm')]
  const base = join(HOME, 'Library/Application Support')
  return [join(base, 'company.overboard.helm'), join(base, 'company.overboard.helm.dev')]
}

export interface ActivePort { port: number; wsPath: string; url: string }

/** Reads the DevToolsActivePort file Chromium writes into the profile folder. */
export function readActivePort(userDataDir: string): ActivePort | null {
  const f = join(userDataDir, 'DevToolsActivePort')
  if (!existsSync(f)) return null
  try {
    const [portLine, path] = readFileSync(f, 'utf8').split('\n').map(s => s.trim())
    const port = Number(portLine)
    if (!port || !path) return null
    return { port, wsPath: path, url: `ws://127.0.0.1:${port}${path}` }
  } catch { return null }
}

/** Browser WebSocket URL for a plain --remote-debugging-port endpoint. */
export async function wsFromPort(port: number, host = '127.0.0.1', timeoutMs = 3000): Promise<string> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(`http://${host}:${port}/json/version`, { signal: ctrl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const v: any = await r.json()
    if (!v.webSocketDebuggerUrl) throw new Error('no webSocketDebuggerUrl')
    return v.webSocketDebuggerUrl
  } finally { clearTimeout(t) }
}

export interface LaunchOptions {
  executable?: string
  userDataDir: string
  port?: number // omitted or 0: we pick a free one (never pass 0 to Helm)
  headless?: boolean
  mockKeychain?: boolean
  webmcp?: boolean
  extraArgs?: string[]
  url?: string
  logFile?: string
}

export interface Launched {
  proc: ChildProcess
  pid: number
  executable: string
  userDataDir: string
  wsUrl: string
  port: number
}

/**
 * A free loopback port, chosen by us. Never pass --remote-debugging-port=0:
 * Chromium reads port 0 as ChromeDriver-style automation and sets
 * navigator.webdriver = true, which makes Google sign-in refuse the browser
 * ("This browser or app may not be secure"). A specific port is treated as a
 * debugger attached, and the browser behaves normally
 * (content/child/runtime_features.cc).
 */
export function freePort(avoid: number[] = []): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer()
    s.unref()
    s.on('error', reject)
    s.listen(0, '127.0.0.1', () => {
      const p = (s.address() as any).port as number
      s.close(() => avoid.includes(p) ? freePort(avoid).then(resolve, reject) : resolve(p))
    })
  })
}

export function launchArgs(o: LaunchOptions, exe: string): string[] {
  if (!o.port) throw new Error('launchArgs needs a concrete port')
  const args = [
    `--user-data-dir=${o.userDataDir}`,
    `--remote-debugging-port=${o.port}`,
    '--no-first-run',
    '--no-default-browser-check',
    // Agents work in background tabs; keep those running at full speed.
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ]
  // A mock keychain on a real profile would make its saved cookies and
  // passwords unreadable, so only agent and test profiles get one.
  const ownProfile = userHelmDataDirs().some(d => o.userDataDir.replace(/\/+$/, '') === d)
  if (!ownProfile && (o.mockKeychain ?? isDevBuild(exe))) args.push('--use-mock-keychain')
  if (o.webmcp !== false) args.push('--enable-blink-features=WebMCP,DeclarativeWebMCP')
  // Headless also sets navigator.webdriver; Google sign-in won't work there.
  if (o.headless) args.push('--headless=new')
  args.push(...(o.extraArgs ?? []))
  args.push(o.url ?? 'about:blank')
  return args
}

export async function launchHelm(o: LaunchOptions): Promise<Launched> {
  const exe = findHelm(o.executable)
  mkdirSync(o.userDataDir, { recursive: true })
  // Never launch into (or disturb) a profile another browser is using.
  const owner = profileOwner(o.userDataDir)
  if (owner) throw new ToolError(`The profile ${o.userDataDir} is in use by another browser (pid ${owner}).`, 'Pick another profile folder, or attach to that browser instead (--port or --attach-user).')
  // A stale file from a crashed run would point at a dead port.
  rmSync(join(o.userDataDir, 'DevToolsActivePort'), { force: true })
  const port = o.port && o.port > 0 ? o.port : await freePort([9333, 9444, 9222, 9229])
  const args = launchArgs({ ...o, port }, exe)
  log.info(`launching ${exe} ${args.join(' ')}`)
  const out = o.logFile ? openSync(o.logFile, 'a') : 'ignore'
  const proc = spawn(exe, args, { stdio: ['ignore', out, out], detached: true })
  proc.unref()
  let exited: number | null = null
  proc.on('exit', code => { exited = code ?? -1 })
  const started = Date.now()
  // The component dev build can take ~2 minutes on its first launch while
  // macOS checks every dylib, so wait patiently.
  const deadline = started + Number(process.env.HELM_MCP_LAUNCH_TIMEOUT ?? 180_000)
  while (Date.now() < deadline) {
    // Chromium writes DevToolsActivePort only for port 0, so poll our port.
    // (helm.ts then checks the browser's pid before using the socket.)
    try {
      const wsUrl = await wsFromPort(port, '127.0.0.1', 1500)
      log.info(`Helm is up (pid ${proc.pid}, port ${port}) after ${Date.now() - started} ms`)
      return { proc, pid: proc.pid!, executable: exe, userDataDir: o.userDataDir, wsUrl, port }
    } catch { /* not listening yet */ }
    if (exited !== null) {
      throw new ToolError(
        `Helm exited (code ${exited}) before opening its DevTools port.`,
        `This usually means another Helm is already running with the profile ${o.userDataDir} without remote debugging. Quit that Helm, pick another profile (--profile), or turn on chrome://inspect/#remote-debugging there and use --attach-user.`,
      )
    }
    await sleep(250)
  }
  // Stop the Helm we started, so it doesn't keep the profile locked.
  try { process.kill(proc.pid!, 'SIGTERM') } catch {}
  for (let i = 0; i < 25 && isAlive(proc.pid!); i++) await sleep(200)
  if (isAlive(proc.pid!)) { try { process.kill(proc.pid!, 'SIGKILL') } catch {} }
  throw new ToolError('Helm did not open its DevTools port in time.', 'Check that the Helm build runs (try launching it by hand), or raise HELM_MCP_LAUNCH_TIMEOUT.')
}

/** PID of a live browser holding the profile's SingletonLock, if any. */
export function profileOwner(dir: string): number | null {
  try {
    const target = readlinkSync(join(dir, 'SingletonLock')) // "hostname-pid"
    const pid = Number(target.split('-').pop())
    return pid && isAlive(pid) ? pid : null
  } catch { return null }
}

export function isAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true } catch { return false }
}
