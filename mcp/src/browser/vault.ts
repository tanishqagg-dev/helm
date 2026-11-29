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
import { randomBytes, createHmac } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDir } from '../util/paths.js'
import { ToolError } from '../util/errors.js'

const SERVICE = 'Helm MCP'

export interface VaultEntry { site: string; username: string; added: string; totp?: boolean }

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
  const kc = keychainArgs().map(q).join(' ')
  await securityStdin(`add-generic-password -U -s ${q(SERVICE)} -a ${q(account(s, username))} -l ${q(`Helm MCP: ${s} (${username})`)} -w ${q(password)} ${kc}\n`)
  const list = vaultList().filter(e => !(e.site === s && e.username === username))
  list.push({ site: s, username, added: new Date().toISOString() })
  saveIndex(list)
}

const q = (x: string) => '"' + x.replace(/(["\\])/g, '\\$1') + '"'

/** Runs a `security` command read from stdin, so secrets never appear in argv. */
function securityStdin(cmd: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const p = spawn('security', ['-i'], { stdio: ['pipe', 'ignore', 'pipe'] })
    let err = ''
    p.stderr.on('data', d => { err += d })
    p.on('close', code => code === 0 && !/error/i.test(err) ? resolve() : reject(new Error(err.trim() || `security exited ${code}`)))
    p.stdin.end(cmd)
  })
}

/**
 * This Mac's token for Helm's "Always allow" approval: 32 random bytes as
 * hex, made once and kept in the Keychain. Never logged.
 */
export async function agentToken(): Promise<string | null> {
  if (process.platform !== 'darwin') return null
  const kc = keychainArgs()
  const read = () => new Promise<string>((resolve, reject) => execFile('security', ['find-generic-password', '-s', SERVICE, '-a', 'agent-token', '-w', ...kc], { timeout: 30_000 }, (e, out) => e ? reject(e) : resolve(out.trim())))
  try { const t = await read(); if (t.length >= 32) return t } catch {}
  const token = randomBytes(32).toString('hex')
  await securityStdin(`add-generic-password -U -s ${q(SERVICE)} -a agent-token -l ${q('Helm MCP agent token')} -w ${token} ${kc.map(q).join(' ')}\n`)
  return token
}

// --- 2FA codes (TOTP) -----------------------------------------------------------

interface TotpSpec { secret: string; digits: number; period: number; algorithm: 'SHA1' | 'SHA256' | 'SHA512' }

/** Accepts a base32 secret or an otpauth://totp/… URI (what QR codes hold). */
export function parseTotp(input: string): TotpSpec {
  const t = input.trim()
  if (/^otpauth:\/\//i.test(t)) {
    const u = new URL(t)
    if (u.host.toLowerCase() !== 'totp') throw new Error('Only time-based codes (otpauth://totp/…) are supported.')
    const secret = u.searchParams.get('secret') ?? ''
    const alg = (u.searchParams.get('algorithm') ?? 'SHA1').toUpperCase() as TotpSpec['algorithm']
    return { secret: cleanB32(secret), digits: Number(u.searchParams.get('digits') ?? 6), period: Number(u.searchParams.get('period') ?? 30), algorithm: ['SHA1', 'SHA256', 'SHA512'].includes(alg) ? alg : 'SHA1' }
  }
  return { secret: cleanB32(t), digits: 6, period: 30, algorithm: 'SHA1' }
}

const cleanB32 = (s: string) => {
  const c = s.replace(/[\s-]/g, '').toUpperCase().replace(/=+$/, '')
  if (!c || /[^A-Z2-7]/.test(c)) throw new Error('That does not look like an authenticator secret (base32, letters A-Z and digits 2-7).')
  return c
}

function base32(s: string): Buffer {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = 0, value = 0
  const out: number[] = []
  for (const ch of s) { value = (value << 5) | abc.indexOf(ch); bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8 } }
  return Buffer.from(out)
}

/** RFC 6238 time-based one-time password. */
export function totpCode(spec: TotpSpec, time = Date.now()): string {
  const counter = Math.floor(time / 1000 / spec.period)
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(counter))
  const h = createHmac(spec.algorithm.toLowerCase(), base32(spec.secret)).update(msg).digest()
  const o = h[h.length - 1] & 15
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]
  return String(n % 10 ** spec.digits).padStart(spec.digits, '0')
}

/** Stores an authenticator secret next to a login. */
export async function vaultAddTotp(site: string, username: string, secretOrUri: string) {
  const spec = parseTotp(secretOrUri)
  const s = normSite(site)
  await securityStdin(`add-generic-password -U -s ${q(SERVICE)} -a ${q(account(s, username) + '|totp')} -l ${q(`Helm MCP 2FA: ${s} (${username})`)} -w ${q(JSON.stringify(spec))} ${keychainArgs().map(q).join(' ')}\n`)
  const list = vaultList()
  const e = list.find(x => x.site === s && x.username === username)
  if (e) e.totp = true
  else list.push({ site: s, username, added: new Date().toISOString(), totp: true })
  saveIndex(list)
}

/** The current 2FA code for a login, or null if none is stored. Only the server sees the secret. */
export function vaultTotp(site: string, username: string): Promise<string | null> {
  return new Promise(resolve => {
    execFile('security', ['find-generic-password', '-s', SERVICE, '-a', account(site, username) + '|totp', '-w', ...keychainArgs()], { timeout: 60_000 }, (err, stdout) => {
      if (err) return resolve(null)
      try { resolve(totpCode(JSON.parse(stdout.trim()))) } catch { resolve(null) }
    })
  })
}

export function vaultRemove(site: string, username: string) {
  const s = normSite(site)
  for (const acct of [account(s, username), account(s, username) + '|totp']) {
    try { execFileSync('security', ['delete-generic-password', '-s', SERVICE, '-a', acct, ...keychainArgs()], { stdio: 'ignore' }) } catch {}
  }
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
