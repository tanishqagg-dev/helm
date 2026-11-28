// "Regular jobs" benchmark: the same everyday tasks done two ways.
//
//   step by step: look (snapshot), act by ref, look again. One tool call per
//                 step, which is how browser agents usually work.
//   fast:         plain-words targets, change reports and batch.
//
// Each tool call is one model turn, and turns are what make agents slow, so
// the report counts calls, server time and output size, and estimates total
// time with a stated cost per turn. Writes bench/JOBS.md.
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { homedir, loadavg } from 'node:os'
import { fileURLToPath } from 'node:url'
import { FORM, LOGIN, ARTICLE } from '../test/fixtures.js'

const here = dirname(fileURLToPath(import.meta.url))
const TURN_S = Number(process.env.HELM_MCP_TURN_SECONDS ?? 4)
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const WORK = join(homedir(), 'Developer/helm-mcp.noindex/bench-runs', 'jobs-' + STAMP)
mkdirSync(WORK, { recursive: true })
const OUT = process.env.HELM_MCP_JOBS ?? join(dirname(resolve(process.argv[1])), '..', 'bench', 'JOBS.md')

const SHOP = `<!doctype html><title>Harbor Shop</title><nav aria-label="Main"><a href="/">Home</a> <a href="/cart" id="cart">Cart (0)</a></nav>
<main><h1>Braided rope</h1><p>12 mm nylon, ships tomorrow.</p>
<label>Length <select><option>10 m</option><option>25 m</option></select></label>
<button onclick="document.getElementById('cart').textContent='Cart (1)'; this.textContent='Added to cart'">Add to cart</button>
<table><tr><th>Length</th><th>Price</th><th>Stock</th></tr><tr><td>10 m</td><td>$18</td><td>12</td></tr><tr><td>25 m</td><td>$40</td><td>3</td></tr><tr><td>50 m</td><td>$75</td><td>0</td></tr></table></main>`

const srv = createServer(async (req, res) => {
  const u = new URL(req.url!, 'http://x')
  const html = (s: string) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(s) }
  if (u.pathname === '/form') return html(FORM)
  if (u.pathname === '/login') return html(LOGIN)
  if (u.pathname === '/article') return html(ARTICLE)
  if (u.pathname === '/echo') return html(`<title>Echo</title><h1>Account created</h1><pre>${[...u.searchParams].map(([k, v]) => `${k}=${v}`).join('\n')}</pre>`)
  if (u.pathname === '/welcome') { const b: Buffer[] = []; for await (const c of req) b.push(c as Buffer); const p = new URLSearchParams(Buffer.concat(b).toString()); return html(`<title>Welcome</title><h1>Signed in as ${p.get('username')}</h1>`) }
  return html(SHOP)
}).listen(0, '127.0.0.1')
await new Promise(r => srv.on('listening', r))
const BASE = `http://127.0.0.1:${(srv.address() as any).port}`

const client = new Client({ name: 'helm-mcp-jobs', version: '1' })
await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(here, 'helm-mcp.mjs'), '--profile', join(WORK, 'profile'), '--close-on-exit', '--mock-keychain'], env: { ...process.env as Record<string, string>, HELM_MCP_HOME: join(WORK, 'home') }, stderr: 'ignore' }))

interface Run { calls: number; ms: number; chars: number; ok: boolean }
let run: Run
async function call(name: string, args: Record<string, unknown> = {}) {
  const t0 = performance.now()
  const r: any = await client.callTool({ name, arguments: args }, undefined, { timeout: 120_000 })
  run.ms += performance.now() - t0
  run.calls++
  const text = (r.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n')
  run.chars += text.length
  if (r.isError) throw new Error(`${name}: ${text}`)
  return text
}
const ref = (snap: string, re: RegExp) => { for (const l of snap.split('\n')) if (re.test(l)) { const m = /\[ref=(e\d+)\]/.exec(l); if (m) return m[1] } throw new Error('no ref for ' + re) }

async function job(fn: () => Promise<boolean>): Promise<Run> {
  run = { calls: 0, ms: 0, chars: 0, ok: false }
  try { run.ok = await fn() } catch (e: any) { console.error('  failed:', e.message.slice(0, 200)) }
  return run
}

const jobs: { name: string; step: () => Promise<boolean>; fast: () => Promise<boolean> }[] = [
  {
    name: 'Fill and submit a sign-up form (5 fields)',
    step: async () => {
      await call('navigate', { url: BASE + '/form', observe: 'none' })
      const s = await call('snapshot')
      await call('fill', { ref: ref(s, /textbox "Email"/), value: 'ada@example.com', observe: 'none' })
      await call('select_option', { ref: ref(s, /combobox "Country"/), values: ['Japan'], observe: 'none' })
      await call('check', { ref: ref(s, /checkbox "Send me the newsletter"/), observe: 'none' })
      await call('check', { ref: ref(s, /radio "Pro"/), observe: 'none' })
      await call('fill', { ref: ref(s, /textbox "Comments"/), value: 'Hello', observe: 'none' })
      await call('click', { ref: ref(s, /button "Create account"/), observe: 'none' })
      return (await call('snapshot')).includes('Account created')
    },
    fast: async () => {
      const r = await call('batch', { steps: [
        { tool: 'navigate', args: { url: BASE + '/form' } },
        { tool: 'fill', args: { target: 'Email', value: 'ada@example.com' } },
        { tool: 'select_option', args: { target: 'Country', values: ['Japan'] } },
        { tool: 'check', args: { target: 'newsletter' } },
        { tool: 'check', args: { target: 'Pro' } },
        { tool: 'fill', args: { target: 'Comments', value: 'Hello' } },
        { tool: 'click', args: { target: 'Create account' } },
      ] })
      return r.includes('Account created')
    },
  },
  {
    name: 'Sign in (username, password, button)',
    step: async () => {
      await call('navigate', { url: BASE + '/login', observe: 'none' })
      const s = await call('snapshot')
      await call('fill', { ref: ref(s, /textbox "Username"/), value: 'ada', observe: 'none' })
      await call('fill', { ref: ref(s, /textbox "Password"/), value: 'hunter2', observe: 'none' })
      await call('click', { ref: ref(s, /button "Sign in"/), observe: 'none' })
      return (await call('snapshot')).includes('Signed in as ada')
    },
    fast: async () => {
      const r = await call('batch', { steps: [
        { tool: 'navigate', args: { url: BASE + '/login' } },
        { tool: 'fill', args: { target: 'Username', value: 'ada' } },
        { tool: 'fill', args: { target: 'Password', value: 'hunter2' } },
        { tool: 'click', args: { target: 'Sign in button' } },
      ] })
      return r.includes('Signed in as ada')
    },
  },
  {
    name: 'Add to cart and check the cart count',
    step: async () => {
      await call('navigate', { url: BASE + '/', observe: 'none' })
      const s = await call('snapshot')
      await call('click', { ref: ref(s, /button "Add to cart"/), observe: 'none' })
      return (await call('snapshot')).includes('Cart (1)')
    },
    fast: async () => {
      await call('navigate', { url: BASE + '/', observe: 'none' })
      return (await call('click', { target: 'Add to cart' })).includes('Cart (1)')
    },
  },
  {
    name: 'Read a price table into data',
    step: async () => {
      await call('navigate', { url: BASE + '/', observe: 'none' })
      return (await call('snapshot', { mode: 'full' })).includes('$75')
    },
    fast: async () => {
      const r = await call('batch', { steps: [{ tool: 'navigate', args: { url: BASE + '/', observe: 'none' } }, { tool: 'extract', args: { kinds: ['tables'] } }] })
      return r.includes('"Price":"$75"')
    },
  },
  {
    name: 'Open an article and read it',
    step: async () => {
      await call('navigate', { url: BASE + '/article', observe: 'none' })
      await call('snapshot')
      return (await call('page_markdown')).includes('Points of sail')
    },
    fast: async () => {
      const r = await call('batch', { steps: [{ tool: 'navigate', args: { url: BASE + '/article', observe: 'none' } }, { tool: 'page_markdown', args: {} }] })
      return r.includes('Points of sail')
    },
  },
]

await call.bind(null)('browser_status').catch(() => {})
run = { calls: 0, ms: 0, chars: 0, ok: false }
await client.callTool({ name: 'tab_open', arguments: { url: BASE + '/', observe: 'none' } })

const rows: string[] = []
let tStep = 0, tFast = 0, cStep = 0, cFast = 0
for (const j of jobs) {
  // Warm both paths once so page caches don't favour either.
  await job(j.step); await job(j.fast)
  const a = await job(j.step)
  const b = await job(j.fast)
  const estA = a.calls * TURN_S + a.ms / 1000
  const estB = b.calls * TURN_S + b.ms / 1000
  tStep += estA; tFast += estB; cStep += a.calls; cFast += b.calls
  rows.push(`| ${j.name} | ${a.calls} → **${b.calls}** | ${(a.ms / 1000).toFixed(2)} s → ${(b.ms / 1000).toFixed(2)} s | ${Math.round(a.chars / 4)} → ${Math.round(b.chars / 4)} | ${estA.toFixed(0)} s → **${estB.toFixed(0)} s** (${(estA / estB).toFixed(1)}×) | ${a.ok && b.ok ? 'yes' : `step ${a.ok}, fast ${b.ok}`} |`)
  console.error(`${j.name}: ${a.calls} calls → ${b.calls}; est ${estA.toFixed(0)} s → ${estB.toFixed(0)} s; ok ${a.ok}/${b.ok}`)
}

await client.callTool({ name: 'browser_close', arguments: {} }).catch(() => {})
await client.close().catch(() => {})
srv.close()
rmSync(join(WORK, 'profile'), { recursive: true, force: true })

writeFileSync(OUT, [
  '# Regular jobs: step by step vs fast',
  '',
  `Run ${STAMP} on the dev Helm. "Step by step" is how browser agents usually work: look at the page, act by ref, look again, one tool call each. "Fast" uses plain-words targets, the change report every action returns, and batch.`,
  '',
  `Mac load average at the end: ${loadavg().map(n => n.toFixed(0)).join(' / ')} (1/5/15 min).`,
  '',
  `Every tool call is one model turn. The estimate adds ${TURN_S} s per turn (a typical Claude Code turn for short outputs; set HELM_MCP_TURN_SECONDS to change it) to the measured server time.`,
  '',
  '| Job | Tool calls | Server time | Tokens returned (≈) | Estimated total | Done right |',
  '|---|---|---|---|---|---|',
  ...rows,
  '',
  `All jobs: ${cStep} → ${cFast} tool calls, about ${tStep.toFixed(0)} s → ${tFast.toFixed(0)} s (${(tStep / tFast).toFixed(1)}× faster).`,
  '',
].join('\n'))
console.error(`\nwrote ${OUT}`)
process.exit(0)
