import { homedir, platform } from 'node:os'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

/** Helm MCP's own data folder (bridge copy, sessions, login index). HELM_MCP_HOME overrides it. */
export function dataDir(...sub: string[]): string {
  const base = process.env.HELM_MCP_HOME ?? (platform() === 'darwin' ? join(homedir(), 'Library/Application Support/Helm MCP') : join(homedir(), '.config/helm-mcp'))
  const d = join(base, ...sub)
  mkdirSync(d, { recursive: true })
  return d
}
