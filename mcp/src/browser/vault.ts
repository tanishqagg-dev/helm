// The Helm MCP login vault: passwords live in the macOS Keychain (service
// "Helm MCP"), never in a file and never in tool output. A small index of
// sites and usernames (no secrets) sits in the data folder so the agent can
// list what exists. People add logins from a terminal:
//
//   helm-mcp logins add github.com tanishq      (asks for the password)
//
// Before each fill the server asks the person to approve with a macOS
// dialog (HELM_MCP_LOGIN_APPROVAL=dialog, the default; "none" for tests).
// HELM_MCP_KEYCHAIN points at another keychain file (tests use a throwaway one).
import { execFile, execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from '../util/paths.js'
import { ToolError } from '../util/errors.js'

const SERVICE = 'Helm MCP'

export interface VaultEntry { site: string; username: string; added: string }

const indexFile = () => join(dataDir(), 'logins.json')
const keychainArgs = () => (process.env.HELM_MCP_KEYCHAIN ? [process.env.HELM_MCP_KEYCHAIN] : [])
const account = (site: string, user: string) => `${site.toLowerCase()}|${user}`

export function vaultList(): VaultEntry[] {
  try { return JSON.parse(readFileSync(indexFile(), 'utf8')) } catch { return [] }
}

function saveIndex(list: VaultEntry[]) { writeFileSync(indexFile(), JSON.stringify(list, null, 1)) }

/** Adds or replaces a login. The password goes to `security` on stdin, not argv. */
export async function vaultAdd(site: string, username: string, password: string) {
  if (process.platform !== 'darwin') throw new Error('The Helm MCP vault uses the macOS Keychain.')
  const s = normSite(site)
  const q = (x: string) => '"' + x.replace(/(["\\])/g, '\\$1') + '"'
  const kc = keychainArgs().map(q).join(' ')
  const cmd = `add-generic-password -U -s ${q(SERVICE)} -a ${q(account(s, username))} -l ${q(`Helm MCP: ${s} (${username})`)} -w ${q(password)} ${kc}\n`
  await new Promise<void>((resolve, reject) => {
    const p = spawn('security', ['-i'], { stdio: ['pipe', 'ignore', 'pipe'] })
    let err = ''
    p.stderr.on('data', d => { err += d })
    p.on('close', code => code === 0 && !/error/i.test(err) ? resolve() : reject(new Error(err.trim() || `security exited ${code}`)))
    p.stdin.end(cmd)
  })
  const list = vaultList().filter(e => !(e.site === s && e.username === username))
  list.push({ site: s, username, added: new Date().toISOString() })
  saveIndex(list)
}

export function vaultRemove(site: string, username: string) {
  const s = normSite(site)
  try { execFileSync('security', ['delete-generic-password', '-s', SERVICE, '-a', account(s, username), ...keychainArgs()], { stdio: 'ignore' }) } catch {}
  saveIndex(vaultList().filter(e => !(e.site === s && e.username === username)))
}

/** Logins whose site matches a host (exact, or a parent domain). */
export function vaultFor(host: string): VaultEntry[] {
  const h = host.toLowerCase()
  return vaultList().filter(e => h === e.site || h.endsWith('.' + e.site))
}

/** Reads a password from the Keychain. Only the server ever holds it. */
export function vaultRead(site: string, username: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile('security', ['find-generic-password', '-s', SERVICE, '-a', account(site, username), '-w', ...keychainArgs()], { timeout: 60_000 }, (err, stdout) => {
      if (err) reject(new ToolError(`The Keychain did not release the password for ${username} on ${site}.`, 'The person may have denied access, or the login was removed. They can re-add it with: helm-mcp logins add ' + site + ' ' + username))
      else resolve(stdout.replace(/\n$/, ''))
    })
  })
}

/** Asks the person to approve a sign-in. Resolves true only on "Allow". */
export function approve(site: string, username: string, agent: string): Promise<boolean> {
  const mode = process.env.HELM_MCP_LOGIN_APPROVAL ?? 'dialog'
  if (mode === 'none') return Promise.resolve(true)
  if (process.platform !== 'darwin') return Promise.resolve(false)
  const msg = `${agent} wants to sign in to ${site} as ${username}.\n\nHelm will type the password into the page. The agent only sees dots.`
  const script = `display dialog ${JSON.stringify(msg)} with title "Helm" buttons {"Deny", "Allow"} default button "Allow" cancel button "Deny" giving up after 60 with icon caution`
  return new Promise(resolve => {
    execFile('osascript', ['-e', script], { timeout: 70_000 }, (err, stdout) => resolve(!err && /button returned:Allow/.test(stdout) && !/gave up:true/.test(stdout)))
  })
}

export function normSite(s: string): string {
  const t = s.trim().toLowerCase()
  try { return new URL(t.includes('://') ? t : 'https://' + t).hostname } catch { return t }
}

export function vaultAvailable() { return process.platform === 'darwin' && existsSync('/usr/bin/security') }
