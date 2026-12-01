// End-to-end test: launches the MCP server over stdio (which launches its own
// Helm on a free port with a fresh profile), serves fixture pages from two
// local origins, calls every tool, and writes a report.
//
//   npm test                       (build + run)
//   node dist/test.mjs --only snapshot,click --keep
//
// The Helm under test is started by the server with --close-on-exit, and the
// runner checks its PID is gone afterwards. It never touches any other Helm.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { createServer, type Server } from 'node:http'
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve as resolvePath } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { execFileSync, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { Connection } from '../src/cdp/connection.js'
import { MAIN, FRAME, XFRAME, FORM, ARTICLE, LOGIN, WEBMCP, INJECT } from './fixtures.js'
import { totpCode } from '../src/browser/vault.js'

const TOTP_SECRET = 'JBSWY3DPEHPK3PXP'
let phoneApproved = false

const here = dirname(fileURLToPath(import.meta.url))
const SERVER = join(here, 'helm-mcp.mjs')
const args = process.argv.slice(2)
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : undefined
const keep = args.includes('--keep')
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const WORK = join(homedir(), 'Developer/helm-mcp.noindex/test-runs', STAMP)
const PROFILE = join(WORK, 'profile')
mkdirSync(WORK, { recursive: true })
const LOG = join(WORK, 'server.log')
// argv[1] keeps the path as invoked (dist/ is a symlink out of iCloud), so
// the report lands next to the sources.
const RESULTS_FILE = process.env.HELM_MCP_RESULTS ?? join(dirname(resolvePath(process.argv[1])), '..', 'test', 'RESULTS.md')

// --- fixture servers -----------------------------------------------------------

const PASSWORD = 'hunter2-Helm!'

function listen(handler: Parameters<typeof createServer>[1]): Promise<{ server: Server; port: number }> {
  return new Promise(res => { const s = createServer(handler); s.listen(0, '127.0.0.1', () => res({ server: s, port: (s.address() as any).port })) })
}

async function body(req: any): Promise<string> { const c: Buffer[] = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString() }

let A = 0, B = 0
const html = (res: any, s: string, extra: Record<string, string> = {}) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...extra }); res.end(s) }

const fixtures = await listen(async (req, res) => {
  // Absolute-form request line: we are being used as a forward proxy.
  if (req.url!.startsWith('http://')) return html(res, `<title>Proxied</title><p>proxied ${req.url}</p>`)
  const u = new URL(req.url!, `http://${req.headers.host}`)
  switch (u.pathname) {
    case '/': return html(res, MAIN(`http://localhost:${B}`))
    case '/frame': return html(res, FRAME)
    case '/form': return html(res, FORM)
    case '/article': return html(res, ARTICLE)
    case '/login': return html(res, LOGIN)
    case '/webmcp': return html(res, WEBMCP)
    case '/inject': return html(res, INJECT)
    // Two-step sign-in: username, then password, then a 2FA code.
    case '/login2': return html(res, `<!doctype html><title>Sign in</title><h1>Sign in</h1><form method="post" action="/login2/next"><label>Email or username <input name="identifier" autocomplete="username"></label><button>Next</button></form>`)
    case '/login2/next': { const p = new URLSearchParams(await body(req)); return html(res, `<!doctype html><title>Password</title><h1>Welcome ${p.get('identifier')}</h1><form method="post" action="/login2/pw"><input type="hidden" name="identifier" value="${p.get('identifier')}"><label>Enter your password <input type="password" name="password" autocomplete="current-password"></label><button>Next</button></form>`) }
    case '/login2/pw': { const p = new URLSearchParams(await body(req)); if (p.get('password') !== PASSWORD) return html(res, '<title>No</title><h1>Wrong password</h1>'); return html(res, `<!doctype html><title>2-Step Verification</title><h1>2-Step Verification</h1><p>Enter the code from your authenticator app</p><form method="post" action="/login2/verify"><input type="hidden" name="identifier" value="${p.get('identifier')}"><label>Code <input name="code" autocomplete="one-time-code" inputmode="numeric"></label><button>Verify</button></form>`) }
    case '/login2/verify': { const p = new URLSearchParams(await body(req)); const now = Date.now(); const okCode = [now - 30_000, now, now + 30_000].some(t => totpCode({ secret: TOTP_SECRET, digits: 6, period: 30, algorithm: 'SHA1' }, t) === p.get('code')); return html(res, `<!doctype html><title>Done</title><h1>${okCode ? `Signed in as ${p.get('identifier')} with 2FA` : 'Wrong code'}</h1>`) }
    // Sign-in that ends in "tap Yes on your phone" (the test approves it).
    case '/login3': return html(res, `<!doctype html><title>Sign in</title><form method="post" action="/login3/pw"><label>Username <input name="u" autocomplete="username"></label><label>Password <input type="password" name="p"></label><button>Sign in</button></form>`)
    case '/login3/pw': phoneApproved = false; setTimeout(() => { phoneApproved = true }, 3000); return html(res, `<!doctype html><title>Check your phone</title><h1>Check your phone</h1><p>Tap Yes on your phone to approve the sign-in.</p><script>setInterval(() => fetch('/login3/status').then(r => r.text()).then(t => { if (t === 'yes') location = '/login3/done' }), 400)</script>`)
    case '/login3/status': res.writeHead(200); return res.end(phoneApproved ? 'yes' : 'no')
    case '/login3/done': return html(res, '<!doctype html><title>Welcome</title><h1>Signed in as phoneuser</h1>')
    // A site that offers "Sign in with Localhost ID" through FedCM.
    case '/fedcm': return html(res, `<!doctype html><title>FedCM site</title><button id="fed" onclick="navigator.credentials.get({ identity: { mode: 'active', providers: [{ configURL: 'http://localhost:${B}/fedcm/config.json', clientId: 'rp-test' }] } }).then(c => out.textContent = 'token ' + c.token).catch(e => out.textContent = 'error ' + e.name + ': ' + e.message)">Sign in with Localhost ID</button><p id="out"></p>`)
    case '/echo': return html(res, `<!doctype html><title>Echo</title><h1>Received</h1><pre id="out">${[...u.searchParams].map(([k, v]) => `${k}=${v}`).join('\n')}</pre>`)
    case '/welcome': {
      const p = new URLSearchParams(await body(req))
      return html(res, `<!doctype html><title>Welcome</title><h1>${p.get('password') === PASSWORD ? `Signed in as ${p.get('username')}` : 'Wrong password'}</h1>`)
    }
    case '/api/data': res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ message: 'hello from api' }))
    case '/headers': res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(req.headers))
    case '/slow': setTimeout(() => html(res, '<title>Slow</title><p>finally</p>'), 1500); return
    case '/setcookie': return html(res, '<title>Cookie</title><p>cookie set</p>', { 'set-cookie': 'session=abc123; HttpOnly; Path=/' })
    case '/auth': {
      const ok = req.headers.authorization === 'Basic ' + Buffer.from('agent:opensesame').toString('base64')
      if (!ok) { res.writeHead(401, { 'www-authenticate': 'Basic realm="test"' }); return res.end('no') }
      return html(res, '<title>Auth</title><p>authorized</p>')
    }
    case '/download/report.txt': res.writeHead(200, { 'content-type': 'text/plain', 'content-disposition': 'attachment; filename="report.txt"' }); return res.end('quarterly report\n'.repeat(100))
    default: res.writeHead(404); res.end('not found')
  }
})
A = fixtures.port
const json = (res: any, v: unknown, extra: Record<string, string> = {}) => { res.writeHead(200, { 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(v)) }
const cross = await listen(async (req, res) => {
  if (req.url === '/xframe') return html(res, XFRAME)
  if (req.url === '/login') return html(res, LOGIN)
  // A tiny FedCM identity provider.
  const idp = `http://localhost:${B}`
  if (req.url === '/.well-known/web-identity') return json(res, { provider_urls: [`${idp}/fedcm/config.json`] })
  if (req.url === '/fedcm/config.json') return json(res, { accounts_endpoint: '/fedcm/accounts', client_metadata_endpoint: '/fedcm/client', id_assertion_endpoint: '/fedcm/assert', login_url: '/fedcm/login' })
  if (req.url === '/fedcm/accounts') return json(res, { accounts: [{ id: 'u1', name: 'Ada Lovelace', given_name: 'Ada', email: 'ada@example.com' }] })
  if (req.url === '/fedcm/client') return json(res, { privacy_policy_url: `${idp}/pp`, terms_of_service_url: `${idp}/tos` })
  if (req.url === '/fedcm/assert') { await body(req); return json(res, { token: 'fedcm-token-ok' }, { 'access-control-allow-origin': BASE, 'access-control-allow-credentials': 'true' }) }
  if (req.url === '/fedcm/status' || req.url === '/fedcm/login') return html(res, '<!doctype html><title>Localhost ID</title><p>Signed in to Localhost ID</p>', { 'set-login': 'logged-in' })
  res.writeHead(404); res.end()
})
B = cross.port
const BASE = `http://127.0.0.1:${A}`

// --- clipboard save/restore (the user's real clipboard) --------------------------

const CLIP_SAVE = `ObjC.import('AppKit');
const pb = $.NSPasteboard.generalPasteboard; const out = [];
const items = pb.pasteboardItems;
for (let i = 0; i < items.count; i++) { const it = items.objectAtIndex(i); const types = it.types; const rec = {};
  for (let j = 0; j < types.count; j++) { const t = types.objectAtIndex(j).js; const d = it.dataForType(t); if (d && !d.isNil()) rec[t] = d.base64EncodedStringWithOptions(0).js }
  out.push(rec) }
JSON.stringify(out)`
const CLIP_RESTORE = (file: string) => `ObjC.import('AppKit'); ObjC.import('Foundation');
const saved = JSON.parse($.NSString.stringWithContentsOfFileEncodingError(${JSON.stringify(file)}, $.NSUTF8StringEncoding, null).js);
const pb = $.NSPasteboard.generalPasteboard; pb.clearContents; const objs = $.NSMutableArray.array;
for (const rec of saved) { const it = $.NSPasteboardItem.alloc.init; for (const t in rec) it.setDataForType($.NSData.alloc.initWithBase64EncodedStringOptions(rec[t], 0), t); objs.addObject(it) }
if (objs.count) pb.writeObjects(objs); 'ok'`

function saveClipboard(): string {
  const f = join(WORK, 'clipboard.json')
  writeFileSync(f, execFileSync('osascript', ['-l', 'JavaScript', '-e', CLIP_SAVE]).toString().trim())
  return f
}
function restoreClipboard(f: string) { execFileSync('osascript', ['-l', 'JavaScript', '-e', CLIP_RESTORE(f)]) }

// --- MCP client --------------------------------------------------------------------

const used = new Map<string, { calls: number; ok: number; ms: number[] }>()
let client: Client
let helmPid = 0
let helmPort = 0

const KEYCHAIN = join(WORK, 'test.keychain-db')
const serverEnv = () => ({ HELM_MCP_LOG: LOG, HELM_MCP_HOME: join(WORK, 'home'), HELM_MCP_KEYCHAIN: KEYCHAIN, HELM_MCP_LOGIN_APPROVAL: 'none', HELM_MCP_QUIET: '1' })
let savedKeychains: string[] = []
function setupKeychain() {
  savedKeychains = execFileSync('security', ['list-keychains', '-d', 'user']).toString().split('\n').map(s => s.trim().replace(/^"|"$/g, '')).filter(Boolean)
  execFileSync('security', ['create-keychain', '-p', 'helm-mcp-test', KEYCHAIN])
  execFileSync('security', ['unlock-keychain', '-p', 'helm-mcp-test', KEYCHAIN])
  execFileSync('security', ['set-keychain-settings', KEYCHAIN])
  // create-keychain adds itself to the search list; put the user's list back.
  execFileSync('security', ['list-keychains', '-d', 'user', '-s', ...savedKeychains])
}
function teardownKeychain() {
  try { execFileSync('security', ['delete-keychain', KEYCHAIN], { stdio: 'ignore' }) } catch {}
  if (savedKeychains.length) execFileSync('security', ['list-keychains', '-d', 'user', '-s', ...savedKeychains])
}

async function startClient() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [SERVER, '--profile', PROFILE, '--close-on-exit', '--mock-keychain', '--launch-log', join(WORK, 'helm.log')],
    env: { ...process.env as Record<string, string>, ...serverEnv() },
    stderr: 'ignore',
  })
  client = new Client({ name: 'helm-mcp-test', version: '1' })
  await client.connect(transport)
}

interface R { text: string; isError: boolean; images: { data: string; mimeType: string }[]; ms: number }

async function call(name: string, a: Record<string, unknown> = {}, c: Client = client): Promise<R> {
  const t0 = performance.now()
  const r: any = await c.callTool({ name, arguments: a }, undefined, { timeout: 180_000 })
  const ms = performance.now() - t0
  const text = (r.content ?? []).filter((x: any) => x.type === 'text').map((x: any) => x.text).join('\n')
  const images = (r.content ?? []).filter((x: any) => x.type === 'image')
  const u = used.get(name) ?? { calls: 0, ok: 0, ms: [] }
  u.calls++; if (!r.isError) u.ok++; u.ms.push(ms); used.set(name, u)
  return { text, isError: !!r.isError, images, ms }
}

class Fail extends Error {}
function ok(r: R, what = ''): R { if (r.isError) throw new Fail(`${what} returned an error: ${r.text}`); return r }
function expect(cond: unknown, msg: string) { if (!cond) throw new Fail(msg) }
function has(r: R, s: string | RegExp, what = '') { const hit = typeof s === 'string' ? r.text.includes(s) : s.test(r.text); if (!hit) throw new Fail(`${what} expected ${s} in:\n${r.text.slice(0, 1500)}`); return r }
function refOf(text: string, re: RegExp): string {
  for (const line of text.split('\n')) if (re.test(line)) { const m = /\[ref=(e\d+)\]/.exec(line); if (m) return m[1] }
  throw new Fail(`no ref for ${re} in snapshot:\n${text.slice(0, 3000)}`)
}
async function js(code: string, extra: Record<string, unknown> = {}) { return ok(await call('evaluate', { code, ...extra }), 'evaluate').text }
async function snap(a: Record<string, unknown> = {}) { return ok(await call('snapshot', a), 'snapshot').text }
// The dev build can take 20+ s to start a renderer on a busy Mac.
async function home() { ok(await call('navigate', { url: BASE + '/', timeout: 60_000 }), 'navigate home') }

// --- tests ---------------------------------------------------------------------------

const tests: [string, () => Promise<string | void>][] = []
const test = (name: string, fn: () => Promise<string | void>) => tests.push([name, fn])

test('launch and status', async () => {
  const r = has(ok(await call('browser_status')), /pid (\d+) on port (\d+)/)
  const m = /pid (\d+) on port (\d+)/.exec(r.text)!
  helmPid = +m[1]; helmPort = +m[2]
  expect(helmPort !== 9333 && helmPort !== 9444, `unexpected port ${helmPort}`)
  // Make sure that PID is a Helm we started: its command line has our profile.
  const cmd = execFileSync('ps', ['-o', 'command=', '-p', String(helmPid)]).toString()
  expect(cmd.includes(PROFILE), `pid ${helmPid} is not our Helm: ${cmd.slice(0, 200)}`)
  has(r, 'Bridge extension: ready', 'bridge')
  // Google refuses sign-in when the browser says it's automated.
  ok(await call('tab_open', { url: BASE + '/article', observe: 'none', timeout: 60_000 }))
  const wd = await js('navigator.webdriver')
  expect(wd === 'false', 'navigator.webdriver must be false, got ' + wd)
  return `Helm pid ${helmPid}, port ${helmPort}, navigator.webdriver false`
})

test('tabs: open, list', async () => {
  const r = ok(await call('tab_open', { url: BASE + '/', timeout: 60_000 }))
  has(r, 'Helm MCP test bench')
  const l = ok(await call('tabs_list'))
  has(l, 'Window'); has(l, '127.0.0.1')
})

test('snapshot: structure, frames, shadow DOM', async () => {
  await home()
  const s = await snap()
  for (const want of ['button "Increment"', 'heading "Test bench"', 'textbox "Name"', 'combobox "Colour"', 'checkbox "I agree"', 'switch "Dark mode"', 'Frame button', 'Cross-origin button', 'Shadow button', 'Closed shadow button', 'link "Form page"']) {
    expect(s.includes(want), `snapshot lacks ${want}`)
  }
  const inter = await snap({ mode: 'interactive' })
  expect(inter.length < s.length, 'interactive should be shorter')
  expect(!/- text: Clicks/.test(inter), 'interactive mode should drop text')
  const vp = await snap({ scope: 'viewport' })
  expect(!vp.includes('Bottom of the page'), 'viewport snapshot should not include the bottom')
  return `full ${s.length} chars, interactive ${inter.length}, viewport ${vp.length}`
})

test('find', async () => {
  await home()
  const r = has(ok(await call('find', { text: 'increment' })), /button "Increment".*\[ref=e\d+\]/)
  has(ok(await call('find', { role: 'checkbox' })), 'I agree')
  has(ok(await call('find', { text: 'cross-origin button', role: 'button' })), /Cross-origin button/)
  return r.text.split('\n')[1]
})

test('click by ref, selector, point; double and right click', async () => {
  await home()
  const s = await snap()
  const inc = refOf(s, /button "Increment"/)
  ok(await call('click', { ref: inc }))
  ok(await call('click', { selector: '#inc' }))
  ok(await call('click', { selector: 'text=Increment' }))
  expect((await js('document.getElementById("count").textContent')).includes('3'), 'count should be 3')
  ok(await call('click', { ref: refOf(s, /button "Double click me"/), clickCount: 2 }))
  ok(await call('click', { ref: refOf(s, /button "Right click me"/), button: 'right' }))
  expect((await js('document.getElementById("dbl").textContent + "|" + document.getElementById("ctx").textContent')).includes('Double clicked|Right clicked'), 'double/right click')
  const box = JSON.parse(await js('(() => { const r = document.getElementById("inc").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()'))
  ok(await call('click', { x: box.x, y: box.y }))
  expect((await js('document.getElementById("count").textContent')).includes('4'), 'point click')
})

test('click errors: disabled, covered, force', async () => {
  await home()
  const s = await snap()
  const d = await call('click', { ref: refOf(s, /button "Disabled button"/) })
  expect(d.isError && /disabled/i.test(d.text), 'disabled click should fail: ' + d.text)
  const c = await call('click', { ref: refOf(s, /button "Under the overlay"/) })
  expect(c.isError && /covered by span#overlay/.test(c.text), 'covered click should name the overlay: ' + c.text)
  ok(await call('click', { ref: refOf(s, /button "Under the overlay"/), force: true }))
  const bad = await call('click', { ref: 'e99999' })
  expect(bad.isError && /Unknown ref/.test(bad.text), 'unknown ref message')
  return c.text.split('\n')[0]
})

test('hover reveals a menu', async () => {
  await home()
  const s = await snap()
  expect(!s.includes('button "Menu item"'), 'menu item hidden before hover')
  ok(await call('hover', { selector: '.menu span' }))
  const s2 = await snap()
  ok(await call('click', { ref: refOf(s2, /button "Menu item"/) }))
  has(ok(await call('find', { text: 'Menu item clicked' })), 'Menu item clicked')
})

test('fill, type, contenteditable, date, range', async () => {
  await home()
  const s = await snap()
  ok(await call('fill', { ref: refOf(s, /textbox "Name"/), value: 'Ada Lovelace' }))
  ok(await call('type', { ref: refOf(s, /textbox "Bio"/), text: 'Hi! I write code.\nSecond line?' }))
  ok(await call('fill', { ref: refOf(s, /textbox "Editor"/), value: 'rich text' }))
  ok(await call('fill', { selector: '#date', value: '2026-11-28' }))
  ok(await call('fill', { selector: '#vol', value: '70' }))
  const v = JSON.parse(await js('(() => { const $ = s => document.querySelector(s); return { n: $("#name").value, b: $("#bio").value, e: $("#editor").innerText, d: $("#date").value, v: $("#vol").value } })()'))
  expect(v.n === 'Ada Lovelace', 'name ' + v.n)
  expect(v.b === 'Hi! I write code.\nSecond line?', 'bio ' + JSON.stringify(v.b))
  expect(v.e.trim() === 'rich text', 'editor ' + v.e)
  expect(v.d === '2026-11-28' && v.v === '70', 'date/range ' + JSON.stringify(v))
  ok(await call('fill', { selector: '#name', value: '' }))
  expect((await js('document.querySelector("#name").value')) === '""', 'cleared')
  ok(await call('type', { selector: '#name', text: 'Grace', clear: true }))
})

test('select, check, radio, switch', async () => {
  await home()
  const s = await snap()
  ok(await call('select_option', { ref: refOf(s, /combobox "Colour"/), values: ['Blue'] }))
  ok(await call('select_option', { selector: '#top', values: ['Cheese', 'Basil'] }))
  ok(await call('check', { ref: refOf(s, /checkbox "I agree"/) }))
  ok(await call('check', { ref: refOf(s, /radio "Large"/) }))
  ok(await call('check', { ref: refOf(s, /switch "Dark mode"/), checked: true }))
  const v = JSON.parse(await js('(() => { const $ = s => document.querySelector(s); return { c: $("#color").value, t: [...$("#top").selectedOptions].map(o => o.value), a: $("#agree").checked, l: $("[value=l]").checked, s: $("#sw").getAttribute("aria-checked") } })()'))
  expect(v.c === 'b' && v.t.join() === 'Cheese,Basil' && v.a && v.l && v.s === 'true', JSON.stringify(v))
  const bad = await call('select_option', { selector: '#color', values: ['Purple'] })
  expect(bad.isError && /Options: Red/.test(bad.text), 'missing option lists choices')
  ok(await call('check', { selector: '#agree', checked: false }))
  expect((await js('document.querySelector("#agree").checked')) === 'false', 'untick')
})

test('upload files through a file chooser button', async () => {
  await home()
  const f1 = join(WORK, 'a.txt'), f2 = join(WORK, 'b.txt')
  writeFileSync(f1, 'one'); writeFileSync(f2, 'two')
  const r = ok(await call('upload_files', { selector: '#pick', files: [f1, f2] }))
  expect((await js('files.textContent')).includes('a.txt,b.txt'), 'files attached')
  ok(await call('upload_files', { selector: '#file', files: [f1] }))
  return r.text
})

test('press keys and shortcuts', async () => {
  await home()
  ok(await call('press_key', { selector: '#keys', keys: 'a Shift+B Enter ArrowDown Meta+k' }))
  const log = await js('keys.textContent')
  expect(log.includes('a B Enter ArrowDown Meta+k'), 'key log: ' + log)
  ok(await call('press_key', { selector: '#name', keys: 'Meta+a Backspace' }))
  expect((await js('document.querySelector("#name").value')) === '""', 'Meta+A then Backspace clears the field')
})

test('clipboard copy and paste (user clipboard saved and restored)', async () => {
  await home()
  const saved = saveClipboard()
  try {
    ok(await call('fill', { selector: '#name', value: 'clipboard-check' }))
    ok(await call('press_key', { selector: '#name', keys: 'Meta+a Meta+c' }))
    ok(await call('fill', { selector: '#bio', value: '' }))
    ok(await call('press_key', { selector: '#bio', keys: 'Meta+v' }))
    expect((await js('document.querySelector("#bio").value')).includes('clipboard-check'), 'paste')
  } finally { restoreClipboard(saved) }
  return 'clipboard restored'
})

test('dialogs: alert, confirm, prompt, policy', async () => {
  await home()
  const r = ok(await call('click', { selector: '#alert' }))
  has(r, /alert dialog opened: "Hello from alert"/)
  const blocked = await call('evaluate', { code: '1 + 1' })
  expect(blocked.isError && /dialog is open/.test(blocked.text), 'tools refuse while a dialog is open')
  ok(await call('dialog', { accept: true }))
  ok(await call('click', { selector: '#confirm' }))
  ok(await call('dialog', { accept: false }))
  expect((await js('cres.textContent')).includes('cancelled'), 'confirm dismissed')
  ok(await call('click', { selector: '#prompt' }))
  ok(await call('dialog', { accept: true, promptText: 'Tokyo' }))
  expect((await js('pres.textContent')).includes('Tokyo'), 'prompt answered')
  ok(await call('dialog', { policy: 'accept' }))
  has(ok(await call('click', { selector: '#confirm' })), 'accepted automatically')
  expect((await js('cres.textContent')).includes('confirmed'), 'auto-accept')
  ok(await call('dialog', { policy: 'manual' }))
})

test('drag: HTML5 and pointer', async () => {
  await home()
  const r = ok(await call('drag', { from: { selector: '#dragme' }, to: { selector: '#drop' } }))
  expect((await js('drop.textContent')).includes('Dropped: payload'), 'html5 drop: ' + r.text)
  ok(await call('drag', { from: { selector: '#knob' }, to: { selector: '#track', } }))
  const pos = Number(JSON.parse(await js('track.dataset.pos || "0"')))
  expect(pos > 60, 'knob moved: ' + pos)
  return r.text
})

test('refs survive a re-render', async () => {
  await home()
  const s = await snap()
  const ref = refOf(s, /button "Re-render me"/)
  await js('window.rerender()')
  const r = ok(await call('click', { ref }))
  has(r, 're-found')
  expect((await js('document.getElementById("rerender").textContent')).includes('Clicked after re-render'), 'clicked the new node')
  // Rows shift after a deletion: an old ref must not land on a different row.
  const s3 = await snap()
  const deletes = [...s3.matchAll(/button "Delete" \[ref=(e\d+)\]/g)].map(m => m[1])
  expect(deletes.length === 3, 'three Delete buttons: ' + deletes.join())
  await js('window.dropFirstRow()')
  const stale = await call('click', { ref: deletes[1] })
  expect(stale.isError && /now match|no longer/.test(stale.text), 'stale ref refuses instead of clicking another row: ' + stale.text)
  // The next snapshot gives the new node the same ref.
  const s2 = await snap()
  expect(refOf(s2, /button "Clicked after re-render"/) === ref || s2.includes(`[ref=${ref}]`), 'same ref after re-render')
  return `ref ${ref} kept`
})

test('frames: same-origin and cross-origin (OOPIF)', async () => {
  await home()
  const s = await snap()
  ok(await call('click', { ref: refOf(s, /button "Frame button"/) }))
  ok(await call('click', { ref: refOf(s, /button "Cross-origin button"/) }))
  ok(await call('fill', { ref: refOf(s, /textbox "Cross input"/), value: 'typed across origins' }))
  const s2 = await snap()
  expect(s2.includes('Frame clicked') && s2.includes('Cross clicked'), 'both frames clicked')
  expect(s2.includes('typed across origins'), 'cross-origin fill')
  const xf = refOf(s2, /Iframe "Cross-origin frame"/)
  const where = await js('window.whereAmI', { frame: xf })
  expect(where.includes('localhost'), 'evaluate in OOPIF: ' + where)
})

test('shadow DOM, open and closed', async () => {
  await home()
  const s = await snap()
  ok(await call('click', { ref: refOf(s, /button "Shadow button"/) }))
  ok(await call('click', { ref: refOf(s, /button "Closed shadow button"/) }))
  const s2 = await snap()
  expect(s2.includes('Shadow clicked') && s2.includes('Closed shadow clicked'), 'shadow clicks')
})

test('scroll', async () => {
  await home()
  has(ok(await call('scroll', { direction: 'down', amount: 600 })), /y=\d+/)
  const sb = has(ok(await call('scroll', { to: 'bottom' })), /y=(\d+)/)
  expect(Number(/y=(\d+)/.exec(sb.text)![1]) > 1500, 'scrolled far: ' + sb.text)
  const vp = await snap({ scope: 'viewport' })
  expect(vp.includes('Bottom of the page'), 'bottom visible: ' + vp.slice(-600))
  ok(await call('scroll', { to: 'top' }))
  ok(await call('scroll', { selector: '#bottom' }))
  ok(await call('scroll', { to: 'top' }))
})

test('snapshot diff', async () => {
  await home()
  await snap()
  ok(await call('click', { selector: '#inc', observe: 'none' }))
  const d = ok(await call('snapshot', { diff: true })).text
  expect(/changed lines/.test(d) && /\+ .*Clicks/.test(d), 'diff shows the counter: ' + d.slice(0, 500))
  return d.split('\n').slice(1, 4).join(' / ')
})

test('text, markdown, screenshots, PDF', async () => {
  await home()
  has(ok(await call('page_text')), 'Test bench')
  has(ok(await call('page_text', { selector: '#count' })), /\d/)
  ok(await call('navigate', { url: BASE + '/article' }))
  const md = ok(await call('page_markdown')).text
  for (const want of ['# Sailing basics', '## Points of sail', '1. Close hauled', '| Knot | Use |', '```js', '> Red sky', '**across**', '[the glossary](http'])
    expect(md.includes(want), `markdown lacks ${want}:\n${md}`)
  expect(!md.includes('© Overboard'), 'mainOnly drops the footer')
  const shot = ok(await call('screenshot'))
  expect(shot.images.length === 1 && shot.images[0].data.length > 1000, 'viewport image')
  const el = ok(await call('screenshot', { selector: 'table' }))
  expect(el.images[0].data.length < shot.images[0].data.length, 'element shot is smaller')
  const p = join(WORK, 'full.jpg')
  ok(await call('screenshot', { fullPage: true, path: p }))
  expect(existsSync(p), 'saved screenshot')
  const pdf = has(ok(await call('pdf', { path: join(WORK, 'article.pdf') })), /pages\)/)
  expect(readFileSync(join(WORK, 'article.pdf')).subarray(0, 4).toString() === '%PDF', 'is a PDF')
  return pdf.text
})

test('navigation: back, forward, reload, wait_for', async () => {
  await home()
  ok(await call('navigate', { url: BASE + '/form' }))
  has(ok(await call('go_back')), BASE + '/')
  has(ok(await call('go_forward')), '/form')
  ok(await call('reload', { ignoreCache: true }))
  await home()
  ok(await call('click', { selector: '#fetch' }))
  has(ok(await call('wait_for', { text: 'hello from api' })), 'Condition met')
  ok(await call('wait_for', { selector: '#fres', url: '127.0.0.1' }))
  ok(await call('wait_for', { load: 'networkidle' }))
  ok(await call('wait_for', { time: 50 }))
  const t = await call('wait_for', { text: 'never appears', timeout: 600 })
  expect(t.isError && /Timed out/.test(t.text), 'timeout error')
  const jsurl = await call('navigate', { url: 'javascript:alert(1)' })
  expect(jsurl.isError && /javascript: URLs/.test(jsurl.text), 'javascript: refused')
  const nav = await call('navigate', { url: 'http://nonexistent.invalid/' })
  expect(nav.isError && /ERR_NAME_NOT_RESOLVED/.test(nav.text), 'dns error: ' + nav.text)
})

test('new tab from a link is reported', async () => {
  await home()
  const r = ok(await call('click', { selector: '#newtab' }))
  has(r, /Opened a new tab (t\d+)/)
  const h = /Opened a new tab (t\d+)/.exec(r.text)![1]
  await new Promise(r => setTimeout(r, 500))
  has(ok(await call('snapshot', { tab: h, mode: 'interactive' })), 'Create account')
  ok(await call('tab_close', { tabs: [h] }))
  return `popup ${h}`
})

test('fill_form and submit', async () => {
  ok(await call('navigate', { url: BASE + '/form' }))
  const s = await snap()
  const r = ok(await call('fill_form', {
    fields: [
      { ref: refOf(s, /textbox "Email"/), value: 'ada@example.com' },
      { ref: refOf(s, /combobox "Country"/), value: 'Japan' },
      { ref: refOf(s, /checkbox "Send me the newsletter"/), value: true },
      { ref: refOf(s, /radio "Pro"/), value: true },
      { ref: refOf(s, /textbox "Comments"/), value: 'Looks good' },
    ],
    submit: refOf(s, /button "Create account"/),
  }))
  has(r, /Navigated to .*\/echo/)
  const out = ok(await call('page_text')).text
  for (const want of ['email=ada@example.com', 'country=jp', 'newsletter=yes', 'plan=pro', 'comments=Looks good']) expect(out.includes(want), `echo lacks ${want}`)
})

test('evaluate: expressions, functions, elements, worlds', async () => {
  await home()
  expect((await js('document.title')).includes('test bench'), 'expression')
  expect((await js('(a, b) => a * b', { args: [6, 7] })) === '42', 'function with args')
  expect((await js('el => el.tagName', { selector: '#inc' })).includes('BUTTON'), 'element arg')
  expect((await js('window.pageSecret')).includes('only-in-main-world'), 'main world')
  expect((await js('typeof window.pageSecret', { world: 'isolated' })).includes('undefined'), 'isolated world')
  const err = await call('evaluate', { code: 'throw new Error("boom")' })
  expect(err.isError && /boom/.test(err.text), 'exception message')
  expect((await js('await new Promise(r => setTimeout(() => r("later"), 50))')).includes('later'), 'top-level await')
  const bridge = await call('evaluate', { extensionId: 'idcnmfnbnnofbakinbcdaimipiiibpdf', code: '1+1' })
  expect(bridge.isError, 'bridge has no service worker (expected error)')
})

test('init scripts', async () => {
  await home()
  const r = ok(await call('init_scripts', { action: 'add', script: 'window.__helmInit = 42', allTabs: true }))
  const id = /init script (s\d+)/.exec(r.text)![1]
  try {
    ok(await call('reload'))
    expect((await js('window.__helmInit')) === '42', 'init script ran')
    has(ok(await call('init_scripts', { action: 'list' })), id)
  } finally { ok(await call('init_scripts', { action: 'remove', id })) }
  ok(await call('reload'))
  expect((await js('typeof window.__helmInit')).includes('undefined'), 'removed')
})

test('console logs', async () => {
  await home()
  const r = ok(await call('console_logs'))
  has(r, 'test page loaded'); has(r, 'a test error')
  has(ok(await call('console_logs', { level: 'error' })), 'a test error')
})

test('network log and bodies', async () => {
  await home()
  ok(await call('click', { selector: '#fetch' }))
  ok(await call('wait_for', { text: 'hello from api' }))
  const l = has(ok(await call('network_requests', { filter: '/api/data' })), /GET 200 Fetch/)
  const ids = [...l.text.matchAll(/^(\S+) GET 200/gm)].map(m => m[1])
  const id = ids[ids.length - 1]
  has(ok(await call('network_requests', { requestId: id })), 'hello from api')
  ok(await call('network_requests', { type: 'Document', limit: 5 }))
})

test('network routes: block, fulfill, modify, rewrite headers', async () => {
  await home()
  const b = ok(await call('network_route', { pattern: '*/api/data', do: 'block' }))
  ok(await call('click', { selector: '#fetch' }))
  ok(await call('wait_for', { text: 'fetch failed' }))
  ok(await call('network_routes', { remove: /route (r\d+)/i.exec(b.text)![1] }))
  ok(await call('network_route', { pattern: '*/api/data', do: 'fulfill', body: '{"message":"mocked!"}', contentType: 'application/json', times: 1 }))
  ok(await call('click', { selector: '#fetch' }))
  ok(await call('wait_for', { text: 'mocked!' }))
  ok(await call('network_route', { pattern: '*/api/data', do: 'modify_response', replace: [{ find: 'hello', replace: 'howdy' }] }))
  ok(await call('click', { selector: '#fetch' }))
  ok(await call('wait_for', { text: 'howdy from api' }))
  ok(await call('network_route', { pattern: '*/headers', do: 'continue', setRequestHeaders: { 'x-route': 'rewritten' } }))
  ok(await call('click', { selector: '#hdrs' }))
  ok(await call('wait_for', { text: 'rewritten' }))
  has(ok(await call('network_routes')), /hits/)
  ok(await call('network_routes', { remove: 'all' }))
})

test('network conditions: headers, throttle, cache, auth, certs, CSP', async () => {
  await home()
  ok(await call('network_conditions', { extraHeaders: { 'x-helm-test': 'yes' } }))
  ok(await call('click', { selector: '#hdrs' }))
  ok(await call('wait_for', { text: 'x-helm-test' }))
  ok(await call('network_conditions', { extraHeaders: {} }))
  ok(await call('network_conditions', { preset: 'fast-3g', cacheDisabled: true }))
  ok(await call('network_conditions', { preset: 'none', cacheDisabled: false }))
  ok(await call('network_conditions', { httpAuth: { username: 'agent', password: 'opensesame' } }))
  ok(await call('navigate', { url: BASE + '/auth' }))
  has(ok(await call('page_text')), 'authorized')
  ok(await call('network_conditions', { httpAuth: null, ignoreCertificateErrors: false, bypassCSP: true }))
  await home()
})

test('emulation and permissions', async () => {
  ok(await call('emulate', { device: 'iphone-15', timezone: 'Asia/Tokyo', locale: 'fr-FR', colorScheme: 'dark', geolocation: { latitude: 35.68, longitude: 139.76 } }))
  try {
    await home()
    // No viewport meta tag: a phone lays the page out 980 px wide, on a 393 px screen.
    const v = JSON.parse(await js('(async () => ({ w: screen.width, dpr: devicePixelRatio, touch: navigator.maxTouchPoints, ua: navigator.userAgent, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: navigator.language, dark: matchMedia("(prefers-color-scheme: dark)").matches, geo: await new Promise(r => navigator.geolocation.getCurrentPosition(p => r(p.coords.latitude), e => r("err " + e.message))) }))()'))
    expect(v.w === 393 && v.dpr === 3 && v.touch > 0 && /iPhone/.test(v.ua) && v.tz === 'Asia/Tokyo' && v.lang === 'fr-FR' && v.dark && Math.abs(v.geo - 35.68) < 0.01, JSON.stringify(v))
    // Clicks still land under emulation.
    ok(await call('click', { selector: '#inc' }))
  } finally { ok(await call('emulate', { reset: true })) }
  ok(await call('permissions', { action: 'grant', permissions: ['notifications'], origin: BASE }))
  expect((await js('Notification.permission')).includes('granted'), 'notifications granted')
  ok(await call('permissions', { action: 'reset' }))
  await home()
})

test('cookies and storage', async () => {
  ok(await call('navigate', { url: BASE + '/setcookie' }))
  has(ok(await call('cookies', { action: 'get', domain: '127.0.0.1' })), /session=abc123 HttpOnly/)
  ok(await call('cookies', { action: 'set', name: 'flavour', value: 'mint', url: BASE + '/' }))
  has(ok(await call('cookies', { action: 'get', url: BASE + '/' })), 'flavour=mint')
  ok(await call('cookies', { action: 'delete', name: 'flavour', url: BASE + '/' }))
  ok(await call('storage', { action: 'set', key: 'k', value: 'v1' }))
  has(ok(await call('storage', { action: 'get', key: 'k' })), 'v1')
  has(ok(await call('storage', { action: 'get' })), '"k"')
  ok(await call('storage', { action: 'remove', key: 'k' }))
  ok(await call('storage', { action: 'set', type: 'session', key: 's', value: '1' }))
  ok(await call('storage', { action: 'clear', type: 'session' }))
  ok(await call('storage', { action: 'clear_site_data' }))
  ok(await call('cookies', { action: 'clear', domain: '127.0.0.1' }))
  const left = ok(await call('cookies', { action: 'get', domain: '127.0.0.1' }))
  expect(/No matching cookies/.test(left.text), 'cookies cleared')
})

test('downloads', async () => {
  const dir = join(WORK, 'downloads')
  ok(await call('downloads', { action: 'set_folder', folder: dir }))
  await home()
  ok(await call('click', { selector: '#dl' }))
  const w = has(ok(await call('downloads', { action: 'wait', timeout: 20_000 })), 'report.txt')
  expect(existsSync(join(dir, 'report.txt')), 'file on disk')
  has(ok(await call('downloads', { action: 'list' })), 'report.txt')
  ok(await call('downloads', { action: 'set_folder' }))
  return w.text
})

test('tab management: focus, pin, mute, zoom, move, duplicate, group', async () => {
  const a = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: BASE + '/article', background: true })).text)![1]
  const b = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: BASE + '/form', background: true })).text)![1]
  ok(await call('tab_focus', { tab: a }))
  has(ok(await call('tab_update', { tab: a, pinned: true, muted: true, zoom: 1.25 })), /pinned true, muted true, zoom 125%/)
  ok(await call('tab_update', { tab: a, pinned: false, zoom: 1 }))
  const d = has(ok(await call('tab_duplicate', { tab: b })), /as t\d+/)
  const dup = /as (t\d+)/.exec(d.text)![1]
  const g = has(ok(await call('tab_group', { tabs: [b, dup], title: 'Research', color: 'blue' })), 'Research')
  const gid = Number(/Group (\d+)/.exec(g.text)![1])
  ok(await call('tab_group', { group: gid, collapsed: true, color: 'green' }))
  has(ok(await call('tabs_list')), /group \d+ "Research" green collapsed/)
  ok(await call('tab_ungroup', { tabs: [b, dup] }))
  ok(await call('tab_update', { tab: b, index: 0 }))
  ok(await call('tab_close', { tabs: [a, b, dup] }))
})

test('windows: new, incognito, resize, close', async () => {
  const w = has(ok(await call('windows', { action: 'new', url: BASE + '/article' })), /Opened window (\d+)/)
  const id = Number(/window (\d+)/.exec(w.text)![1])
  has(ok(await call('windows', { action: 'update', windowId: id, width: 900, height: 700, left: 40, top: 40 })), /900x700/)
  has(ok(await call('windows', { action: 'list' })), `Window ${id}`)
  const inc = has(ok(await call('windows', { action: 'new', incognito: true, url: BASE + '/form' })), /incognito window (\d+)/)
  const iid = Number(/window (\d+)/.exec(inc.text)![1])
  has(ok(await call('tabs_list')), '(incognito)')
  ok(await call('windows', { action: 'close', windowId: iid }))
  ok(await call('windows', { action: 'close', windowId: id }))
})

test('prefs', async () => {
  const l = has(ok(await call('prefs', { action: 'list', prefix: 'helium.' })), 'helium.browser.layout')
  has(ok(await call('prefs', { action: 'get', key: 'helium.browser.zen_mode' })), /= false/)
  has(ok(await call('prefs', { action: 'set', key: 'helium.browser.show_reload_button', value: false })), /= false/)
  ok(await call('prefs', { action: 'set', key: 'helium.browser.show_reload_button', value: true }))
  // Newer builds allowlist the Helm feature prefs; a made-up key never is.
  const bad = await call('prefs', { action: 'get', key: 'helium.helm.not_a_real_pref' })
  expect(bad.isError && /allowlist/.test(bad.text), 'non-allowlisted pref explains itself')
  return `${l.text.split('\n')[0]}`
})

test('ai mode', async () => {
  // RAM council, item 6: on and off again through the browser's pref.
  has(ok(await call('ai_mode')), /AI mode is off/)
  has(ok(await call('ai_mode', { on: true })), /AI mode is on/)
  has(ok(await call('ai_mode')), /AI mode is on/)
  has(ok(await call('ai_mode', { on: false })), /AI mode is off/)
  return 'on and off'
})

test('helm look', async () => {
  const cur = has(ok(await call('helm_look')), /Layout: (\w+)/)
  const layout = /Layout: (\w+)/.exec(cur.text)![1]
  has(ok(await call('helm_look', { layout: 'compact', appIcon: 'ocean', buttons: { extensions: false } })), /Layout: compact/)
  const back = ok(await call('helm_look', { layout: layout as any, appIcon: 'glow', buttons: { extensions: true } }))
  has(back, `Layout: ${layout}`); has(back, 'App icon: glow')
  has(ok(await call('helm_look', { zenMode: true })), 'Zen mode: on')
  ok(await call('helm_look', { zenMode: false }))
  return cur.text.split('\n')[0]
})

test('search engines', async () => {
  const l = has(ok(await call('search_engines', { action: 'list' })), /\* Google/)
  has(ok(await call('search_engines', { action: 'set_default', engine: 'DuckDuckGo' })), 'DuckDuckGo')
  has(ok(await call('search_engines', { action: 'list' })), /\* DuckDuckGo/)
  ok(await call('search_engines', { action: 'set_default', engine: 'Google' }))
  return l.text.split('\n')[0]
})

test('history', async () => {
  has(ok(await call('history', { action: 'search', query: 'Sailing' })), 'Sailing basics')
  ok(await call('history', { action: 'delete_url', url: BASE + '/article' }))
  const after = ok(await call('history', { action: 'search', query: 'Sailing basics' }))
  expect(!after.text.includes(BASE + '/article') || /No history/.test(after.text), 'deleted: ' + after.text)
  ok(await call('history', { action: 'search', since: '1h', limit: 5 }))
})

test('bookmarks', async () => {
  const f = has(ok(await call('bookmarks', { action: 'create', title: 'Helm MCP test' })), /folder (\d+)/)
  const fid = /folder (\d+)/.exec(f.text)![1]
  const b = has(ok(await call('bookmarks', { action: 'create', title: 'Bench', url: BASE + '/', parentId: fid })), /bookmark (\d+)/)
  const bid = /bookmark (\d+)/.exec(b.text)![1]
  has(ok(await call('bookmarks', { action: 'search', query: 'Bench' })), bid)
  ok(await call('bookmarks', { action: 'update', id: bid, title: 'Bench renamed' }))
  ok(await call('bookmarks', { action: 'move', id: bid, parentId: '2' }))
  has(ok(await call('bookmarks', { action: 'tree' })), 'Bench renamed')
  ok(await call('bookmarks', { action: 'delete', id: bid }))
  ok(await call('bookmarks', { action: 'delete', id: fid }))
})

test('extensions', async () => {
  // The bridge is hidden from the list when Helm ships it built in.
  const st = ok(await call('browser_status'))
  const l = ok(await call('extensions', { action: 'list' }))
  expect(/built into Helm/.test(st.text) || l.text.includes('Helm MCP Bridge'), 'bridge is either built in or listed')
  const ub = /(\w{32}) uBlock/.exec(l.text)?.[1]
  // A throwaway extension to install, inspect, toggle and remove.
  const dir = join(WORK, 'ext')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'Helm MCP test extension', version: '1.0', background: { service_worker: 'sw.js' } }))
  writeFileSync(join(dir, 'sw.js'), 'self.answer = 42')
  const i = has(ok(await call('extensions', { action: 'install', path: dir })), /Installed (\w{32})/)
  const id = /Installed (\w{32})/.exec(i.text)![1]
  has(ok(await call('extensions', { action: 'info', id })), 'Helm MCP test extension')
  await new Promise(r => setTimeout(r, 500))
  const ev = await call('evaluate', { extensionId: id, code: 'self.answer' })
  ok(await call('extensions', { action: 'disable', id }))
  ok(await call('extensions', { action: 'enable', id }))
  ok(await call('extensions', { action: 'reload', id }))
  ok(await call('extensions', { action: 'set_access', id, incognito: true }))
  ok(await call('extensions', { action: 'uninstall', id }))
  if (ub) has(ok(await call('extensions', { action: 'info', id: ub })), 'uBlock')
  return `service worker eval: ${ev.isError ? 'error ' + ev.text.slice(0, 80) : ev.text}`
})

test('clear browsing data', async () => {
  has(ok(await call('clear_browsing_data', { types: ['cache', 'history'], since: '1h' })), 'Cleared')
})

test('sessions: save and restore with storage', async () => {
  await home()
  ok(await call('storage', { action: 'set', key: 'restored', value: 'yes' }))
  ok(await call('tab_open', { url: BASE + '/article', background: true }))
  const s = has(ok(await call('sessions', { action: 'save', name: 'helm-mcp-test', includeStorage: true })), /Saved session/)
  has(ok(await call('sessions', { action: 'list' })), 'helm-mcp-test')
  ok(await call('storage', { action: 'clear' }))
  const r = has(ok(await call('sessions', { action: 'restore', name: 'helm-mcp-test' })), /Restored "helm-mcp-test"/)
  const handles = [...r.text.matchAll(/(t\d+):/g)].map(m => m[1])
  await new Promise(r => setTimeout(r, 800))
  const benchTab = handles[0]
  expect((await js('localStorage.getItem("restored")', { tab: benchTab })).includes('yes'), 'localStorage restored')
  ok(await call('tab_close', { tabs: handles }))
  ok(await call('sessions', { action: 'delete', name: 'helm-mcp-test' }))
  return s.text.split('→')[0]
})

test('contexts: isolated cookies, proxy option', async () => {
  ok(await call('contexts', { action: 'create', name: 'agentA' }))
  const t = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: BASE + '/setcookie', context: 'agentA' })).text)![1]
  has(ok(await call('cookies', { action: 'get', context: 'agentA' })), 'session=abc123')
  const dflt = ok(await call('cookies', { action: 'get', domain: '127.0.0.1' }))
  expect(!dflt.text.includes('abc123'), 'default profile does not see the context cookie')
  has(ok(await call('contexts', { action: 'list' })), `agentA`)
  // The fixture server doubles as an HTTP proxy, so a proxied context is observable.
  ok(await call('contexts', { action: 'create', name: 'viaProxy', proxy: `http://127.0.0.1:${A}` }))
  const p = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: 'about:blank', context: 'viaProxy' })).text)![1]
  ok(await call('navigate', { tab: p, url: 'http://proxy-check.helm.test/', timeout: 10_000 }))
  has(ok(await call('page_text', { tab: p })), 'proxied http://proxy-check.helm.test/')
  ok(await call('contexts', { action: 'close', name: 'viaProxy' }))
  ok(await call('contexts', { action: 'close', name: 'agentA' }))
  return `context tab ${t}`
})

test('logins: vault fill without revealing the password', async () => {
  // Setup by "the person": add a login from the CLI into the test keychain.
  const add = spawn(process.execPath, [SERVER, 'logins', 'add', '127.0.0.1', 'testuser', '--password-stdin'], { env: { ...process.env, ...serverEnv() }, stdio: ['pipe', 'ignore', 'pipe'] })
  add.stdin.end(PASSWORD + '\n')
  const code = await new Promise(r => add.on('close', r))
  expect(code === 0, 'logins add exited ' + code)
  has(ok(await call('logins', { action: 'list', site: '127.0.0.1' })), 'testuser')
  // Another host can't borrow the login, even if the agent names the site.
  ok(await call('navigate', { url: `http://localhost:${B}/login` }))
  const other = await call('logins', { action: 'fill', site: '127.0.0.1' })
  expect(other.isError && /No saved login for localhost/.test(other.text), 'no fill on another host: ' + other.text)
  // After the agent ran code on the page, no fill until a reload.
  ok(await call('navigate', { url: BASE + '/login' }))
  ok(await call('evaluate', { code: '1' }))
  const tainted = await call('logins', { action: 'fill' })
  expect(tainted.isError && /ran JavaScript/.test(tainted.text), 'tainted page refused: ' + tainted.text)
  ok(await call('reload'))
  const loginTab = /Tab (t\d+)/.exec(ok(await call('snapshot', { mode: 'interactive' })).text)![1]
  const other2 = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: BASE + '/article', background: true })).text)![1]
  const f = ok(await call('logins', { action: 'fill', tab: loginTab }))
  has(f, '•'); expect(!f.text.includes(PASSWORD), 'password not in output')
  const ev = await call('evaluate', { tab: loginTab, code: 'document.getElementById("password").value' })
  expect(ev.isError && /blocked/.test(ev.text), 'evaluate is blocked while the secret is on the page')
  const st = await call('storage', { action: 'get' })
  expect(st.isError && /blocked/.test(st.text), 'storage is blocked too')
  const cross = await call('evaluate', { tab: other2, code: 'document.title' })
  expect(cross.isError && /blocked/.test(cross.text), 'code on other tabs is blocked too')
  const sel = await call('click', { tab: loginTab, selector: 'input[value^="h"]' })
  expect(sel.isError && /value attributes/.test(sel.text), 'value selectors are blocked')
  const s = await snap({ tab: loginTab })
  expect(!s.includes(PASSWORD), 'snapshot has no password')
  const txt = ok(await call('page_text', { tab: loginTab })).text
  expect(!txt.includes(PASSWORD), 'text has no password')
  has(ok(await call('logins', { action: 'status', tab: loginTab })), 'holds a password')
  const r = ok(await call('click', { tab: loginTab, selector: '#signin' }))
  has(r, /Navigated/)
  has(ok(await call('page_text', { tab: loginTab })), 'Signed in as testuser')
  ok(await call('evaluate', { tab: loginTab, code: '1' }))
  // The submitted form body stays redacted afterwards.
  const post = ok(await call('network_requests', { tab: loginTab, filter: '/welcome' }))
  const pid = [...post.text.matchAll(/^(\S+) POST/gm)].map(m => m[1]).pop()!
  const detail = ok(await call('network_requests', { tab: loginTab, requestId: pid }))
  expect(!detail.text.includes(PASSWORD) && !detail.text.includes(encodeURIComponent(PASSWORD)) && detail.text.includes('••••'), 'POST body redacted: ' + detail.text.slice(0, 400))
  ok(await call('tab_close', { tabs: [other2] }))
  has(ok(await call('logins', { action: 'status', tab: loginTab })), 'no filled password')
  return f.text.split('\n')[0]
})

test('logins: two-step sign-in with a 2FA code from the vault', async () => {
  const run = (args: string[], input: string) => new Promise<number>(r => { const p = spawn(process.execPath, [SERVER, 'logins', ...args], { env: { ...process.env, ...serverEnv() }, stdio: ['pipe', 'ignore', 'ignore'] }); p.stdin.end(input + '\n'); p.on('close', c => r(c ?? 1)) })
  expect(await run(['add', '127.0.0.1', 'stepuser', '--password-stdin'], PASSWORD) === 0, 'add login')
  expect(await run(['add-totp', '127.0.0.1', 'stepuser', '--secret-stdin'], `otpauth://totp/Test:stepuser?secret=${TOTP_SECRET}&issuer=Test`) === 0, 'add 2FA secret')
  has(ok(await call('logins', { action: 'list', site: '127.0.0.1' })), 'stepuser (2FA codes saved)')
  ok(await call('navigate', { url: BASE + '/login2', observe: 'none' }))
  const r = ok(await call('logins', { action: 'fill', username: 'stepuser', submit: true }))
  has(r, '2FA code from the vault'); has(r, 'Signed in as stepuser with 2FA')
  expect(!/you finished/.test(r.text), 'no handoff once signed in: ' + r.text.split('\n')[0])
  expect(!r.text.includes(PASSWORD), 'no password in output')
  return r.text.split('\n')[0]
})

test('logins: hands "tap Yes on your phone" to the person', async () => {
  const p = spawn(process.execPath, [SERVER, 'logins', 'add', '127.0.0.1', 'phoneuser', '--password-stdin'], { env: { ...process.env, ...serverEnv() }, stdio: ['pipe', 'ignore', 'ignore'] })
  p.stdin.end(PASSWORD + '\n'); await new Promise(r => p.on('close', r))
  ok(await call('navigate', { url: BASE + '/login3', observe: 'none' }))
  const r = ok(await call('logins', { action: 'fill', username: 'phoneuser', submit: true, handoffTimeout: 30_000 }))
  has(r, 'you finished the'); has(r, 'Signed in as phoneuser')
  return r.text.split('\n')[0]
})

test('FedCM: browser sign-in prompts can be answered', async () => {
  ok(await call('navigate', { url: `http://localhost:${B}/fedcm/status`, observe: 'none' }))
  ok(await call('navigate', { url: BASE + '/fedcm', observe: 'none' }))
  const c = ok(await call('click', { target: 'Sign in with Localhost ID', observe: 'none' }))
  let shown = /sign-in prompt/.test(c.text)
  for (let i = 0; i < 20 && !shown; i++) { await new Promise(r => setTimeout(r, 300)); shown = /sign-in prompt/.test(ok(await call('dialog', {})).text) }
  expect(shown, 'FedCM prompt reported: ' + c.text)
  has(ok(await call('dialog', {})), 'ada@example.com')
  ok(await call('dialog', { account: 'ada@example.com', observe: 'none' }))
  ok(await call('wait_for', { text: 'token fedcm-token-ok', timeout: 15_000 }))
  return 'account chosen through FedCm.selectAccount'
})

test('webmcp: list and call a site tool', async () => {
  ok(await call('navigate', { url: BASE + '/webmcp' }))
  const avail = await js('window.webmcpAvailable')
  if (!avail.includes('true')) throw new Fail('document.modelContext is missing (WebMCP flag not on?)')
  has(ok(await call('webmcp', { action: 'list' })), 'add_todo')
  const r = has(ok(await call('webmcp', { action: 'call', tool: 'add_todo', input: { text: 'buy rope' } })), 'buy rope')
  has(ok(await call('page_text')), 'buy rope')
  return r.text.split('\n').slice(1).join(' ').slice(0, 120)
})


test('fast path: plain-words targets, change reports, batch', async () => {
  await home()
  const c = ok(await call('click', { target: 'increment button' }))
  has(c, 'Clicked button "Increment"'); has(c, /Changes on the page[\s\S]*Clicks/)
  const f = ok(await call('fill', { target: 'name', value: 'Ada' }))
  has(f, 'Filled textbox "Name"')
  const b = ok(await call('batch', { steps: [
    { tool: 'fill', args: { target: 'Bio', value: 'Sails' } },
    { tool: 'check', args: { target: 'I agree' } },
    { tool: 'select_option', args: { target: 'Colour', values: ['Green'] } },
    { tool: 'click', args: { target: 'Increment' } },
  ] }))
  has(b, '4. click'); has(b, 'Changes on the page')
  const v = JSON.parse(await js('(() => { const $ = s => document.querySelector(s); return { n: $("#name").value, b: $("#bio").value, a: $("#agree").checked, c: $("#color").value } })()'))
  expect(v.n === 'Ada' && v.b === 'Sails' && v.a && v.c === 'g', 'batch results: ' + JSON.stringify(v))
  const amb = await call('click', { target: 'Delete' })
  expect(amb.isError && /fits 3 elements/.test(amb.text) && /\[ref=e\d+\]/.test(amb.text), 'ambiguous target lists refs: ' + amb.text)
  has(ok(await call('click', { target: 'second Delete button', observe: 'none' })), 'Clicked button "Delete"')
  const miss = await call('click', { target: 'purple elephant' })
  expect(miss.isError && /Nothing on/.test(miss.text), 'no match message')
  const bad = await call('batch', { steps: [{ tool: 'click', args: { target: 'Increment', observe: 'none' } }, { tool: 'nope' }] })
  expect(bad.isError && /no tool "nope"/.test(bad.text), 'unknown step tool')
  const nav = ok(await call('navigate', { url: BASE + '/form' }))
  has(nav, /Page now[\s\S]*\[ref=e\d+\]/)
  return b.text.split('\n')[0]
})

test('find ranks plain words', async () => {
  await home()
  const r = ok(await call('find', { text: 'the increment button' }))
  expect(/^- button "Increment"/m.test(r.text.split('\n')[1]), 'best match first: ' + r.text)
  has(ok(await call('find', { text: 'dark mode toggle' })), 'switch "Dark mode"')
})

test('extract: tables, lists, forms, meta', async () => {
  ok(await call('navigate', { url: BASE + '/article', observe: 'none' }))
  const e = has(ok(await call('extract', {})), /"Knot":"Bowline"/)
  has(e, '"title":"Sailing basics"')
  ok(await call('navigate', { url: BASE + '/form', observe: 'none' }))
  const f = has(ok(await call('extract', { kinds: ['forms'] })), /"label":"Email"/)
  has(f, '"options":["Choose…","India","United States","Japan"]')
  await home()
  has(ok(await call('extract', { kinds: ['links'] })), '/form')
  has(ok(await call('extract', { kinds: ['list'], selector: '#rows' })), 'Charlie')
})

test('handoff waits for the person (simulated)', async () => {
  await home()
  await js('setTimeout(() => { const p = document.createElement("p"); p.textContent = "Verified human"; document.body.prepend(p) }, 1500)')
  const r = ok(await call('handoff', { message: 'Please verify you are human, then click Done.', untilText: 'Verified human', timeout: 20_000, observe: 'none' }))
  has(r, 'made "Verified human" appear')
  const t = await call('handoff', { message: 'Nothing will happen', untilText: 'never', timeout: 1500 })
  expect(t.isError && /Nobody finished/.test(t.text), 'handoff timeout')
})

test('media: play, pause, mute, speed', async () => {
  await home()
  has(ok(await call('media', { action: 'list' })), '"kind":"video"')
  has(ok(await call('media', { action: 'play' })), '"paused":false')
  has(ok(await call('media', { action: 'mute' })), '"muted":true')
  has(ok(await call('media', { action: 'pause' })), '"paused":true')
})

test('clipboard read and write (user clipboard saved and restored)', async () => {
  const saved = saveClipboard()
  try {
    ok(await call('clipboard', { action: 'write', text: 'helm clipboard check' }))
    has(ok(await call('clipboard', { action: 'read' })), 'helm clipboard check')
  } finally { restoreClipboard(saved) }
})

test('recently closed tabs reopen', async () => {
  const h = /Opened (t\d+)/.exec(ok(await call('tab_open', { url: BASE + '/article', background: true, observe: 'none' })).text)![1]
  ok(await call('tab_close', { tabs: [h] }))
  has(ok(await call('recently_closed', { action: 'list' })), 'Sailing basics')
  const r = has(ok(await call('recently_closed', { action: 'restore' })), /Reopened/)
  const back = /Reopened (t\d+)/.exec(r.text)?.[1]
  if (back) ok(await call('tab_close', { tabs: [back] }))
})

test('record a video with click markers', async () => {
  await home()
  ok(await call('tab_focus', { tab: (await call('browser_status')).text.match(/Current: (t\d+)/)![1] }))
  ok(await call('record', { action: 'start' }))
  for (let i = 0; i < 3; i++) { ok(await call('click', { target: 'Increment', observe: 'none' })); await new Promise(r => setTimeout(r, 300)) }
  const r = ok(await call('record', { action: 'stop', path: join(WORK, 'run') }))
  expect(existsSync(join(WORK, 'run.mp4')) && existsSync(join(WORK, 'run.gif')), 'mp4 and gif written: ' + r.text)
  expect(r.images.length === 1, 'contact sheet image')
  return r.text.split('\n')[0]
})

test('pages that try to steer the agent are flagged', async () => {
  ok(await call('navigate', { url: BASE + '/inject', observe: 'none' }))
  const r = ok(await call('page_text'))
  expect(r.text.startsWith('Warning: this page contains text aimed at AI agents'), 'warning first: ' + r.text.slice(0, 200))
})

test('second agent: isolated server on the same Helm', async () => {
  const t2 = new StdioClientTransport({ command: process.execPath, args: [SERVER, '--port', String(helmPort), '--isolated'], env: { ...process.env as Record<string, string>, ...serverEnv(), HELM_MCP_LOG: LOG + '.agent2' }, stderr: 'ignore' })
  const c2 = new Client({ name: 'agent-2', version: '1' })
  await c2.connect(t2)
  try {
    has(ok(await call('browser_status', {}, c2)), 'Isolated')
    ok(await call('tab_open', { url: BASE + '/setcookie' }, c2))
    const l2 = ok(await call('tabs_list', {}, c2))
    expect(!l2.text.includes('/webmcp'), 'agent 2 sees only its own tabs: ' + l2.text)
    const own = ok(await call('cookies', { action: 'get' }, c2))
    has(own, 'abc123')
    const main = ok(await call('cookies', { action: 'get', domain: '127.0.0.1' }))
    expect(!main.text.includes('abc123'), 'agent 1 does not see agent 2 cookies')
  } finally { await c2.close() }
})

test('streamable HTTP transport', async () => {
  const port = 30000 + Math.floor(Math.random() * 20000)
  const p = spawn(process.execPath, [SERVER, '--http', String(port), '--port', String(helmPort), '--toolsets', 'core'], { stdio: 'ignore', env: { ...process.env, ...serverEnv(), HELM_MCP_LOG: LOG + '.http' } })
  try {
    await new Promise(r => setTimeout(r, 800))
    const c3 = new Client({ name: 'http-client', version: '1' })
    await c3.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)))
    const tools = await c3.listTools()
    expect(tools.tools.length > 20 && !tools.tools.some(t => t.name === 'prefs'), 'core toolset only over HTTP')
    has(ok(await call('browser_status', {}, c3)), 'Chrome/')
    await c3.close()
    return `${tools.tools.length} core tools over HTTP`
  } finally { p.kill('SIGTERM') }
})

test('browser_connect: attach by port, then back to the launched profile', async () => {
  has(ok(await call('browser_connect', { port: helmPort })), `port ${helmPort}`)
  has(ok(await call('browser_connect', { profile: PROFILE })), `pid ${helmPid}`)
})

test('browser_close quits the Helm it launched', async () => {
  has(ok(await call('browser_close')), `pid ${helmPid}`)
  await new Promise(r => setTimeout(r, 1000))
  let alive = true
  try { process.kill(helmPid, 0) } catch { alive = false }
  expect(!alive, `Helm pid ${helmPid} still running`)
})

// --- run -------------------------------------------------------------------------------

interface Result { name: string; ok: boolean; ms: number; note: string }
const results: Result[] = []

async function main() {
  console.error(`fixtures on ${BASE} and http://localhost:${B}; work dir ${WORK}`)
  setupKeychain()
  // Killed mid-run? Still remove the throwaway keychain.
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sig, () => { teardownKeychain(); process.exit(130) })
  await startClient()
  const { tools } = await client.listTools()
  const toolNames = tools.map(t => t.name)
  for (const [name, fn] of tests) {
    if (only && !only.some(o => name.includes(o)) && !name.startsWith('launch')) continue
    const t0 = performance.now()
    let note = ''
    let passed = false
    let retried = ''
    for (let attempt = 0; attempt < 2 && !passed; attempt++) {
      try { note = (await fn()) ?? ''; passed = true; if (retried) note = `${note ? note + ' ' : ''}(passed on retry after: ${retried})` }
      catch (e: any) {
        note = (e instanceof Fail ? '' : 'crash: ') + (e.message ?? String(e))
        // Helm can be rebuilt under us, and a busy Mac makes page loads slow:
        // retry once, and say so in the report.
        if (attempt === 0 && /Helm closed or restarted|timed out|Request timed out/i.test(note)) { retried = note.split('\n')[0].slice(0, 80); console.error(`  ${name}: ${retried}; retrying`); continue }
        break
      }
    }
    const ms = Math.round(performance.now() - t0)
    results.push({ name, ok: passed, ms, note })
    console.error(`${passed ? 'PASS' : 'FAIL'} ${name} (${ms} ms)${note ? ' — ' + note.split('\n')[0].slice(0, 160) : ''}`)
  }
  try { await client.close() } catch {}
  if (helmPid) {
    await new Promise(r => setTimeout(r, 1500))
    try { process.kill(helmPid, 0); console.error(`Helm ${helmPid} still alive after close; stopping it`); process.kill(helmPid, 'SIGTERM') } catch {}
  }
  fixtures.server.close(); cross.server.close()
  teardownKeychain()
  if (!keep) rmSync(PROFILE, { recursive: true, force: true })

  const untested = toolNames.filter(n => !used.get(n)?.ok)
  const pass = results.filter(r => r.ok).length
  const md = [
    `# Helm MCP test results`,
    ``,
    `Run ${STAMP} against ${tools.length} tools on the dev Helm (fresh profile, own port). ${pass}/${results.length} scenarios passed.`,
    ``,
    `| Scenario | Result | Time | Notes |`,
    `|---|---|---|---|`,
    ...results.map(r => `| ${r.name} | ${r.ok ? 'pass' : '**FAIL**'} | ${(r.ms / 1000).toFixed(1)} s | ${r.note.split('\n')[0].replace(/\|/g, '\\|').slice(0, 200)} |`),
    ``,
    `## Tool coverage`,
    ``,
    `| Tool | Calls | OK | Median ms |`,
    `|---|---|---|---|`,
    ...toolNames.map(n => { const u = used.get(n); const med = u ? [...u.ms].sort((a, b) => a - b)[Math.floor(u.ms.length / 2)] : 0; return `| ${n} | ${u?.calls ?? 0} | ${u?.ok ?? 0} | ${u ? Math.round(med) : '-'} |` }),
    ``,
    untested.length ? `Not exercised successfully: ${untested.join(', ')}` : 'Every tool was called successfully at least once.',
    ``,
  ].join('\n')
  // The report goes into a public repo: no home-folder paths.
  writeFileSync(RESULTS_FILE, md.split(homedir()).join('~'))
  console.error(`\n${pass}/${results.length} passed. ${untested.length ? 'Untested: ' + untested.join(', ') : 'All tools exercised.'}\nReport: ${RESULTS_FILE}\nLogs: ${WORK}`)
  process.exit(pass === results.length ? 0 : 1)
}

main().catch(e => { console.error(e); process.exit(1) })
