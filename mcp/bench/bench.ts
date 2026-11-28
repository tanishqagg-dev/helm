// Latency benchmark: snapshot and action timings through the real MCP stdio
// path (client -> server -> CDP -> Helm), on a fixture page and a few real
// sites. Writes bench/RESULTS.md.
//
//   npm run bench            (add --offline to skip real sites)
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { createServer } from 'node:http'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { homedir, loadavg } from 'node:os'
import { fileURLToPath } from 'node:url'
import { MAIN, FRAME, XFRAME } from '../test/fixtures.js'

const here = dirname(fileURLToPath(import.meta.url))
const offline = process.argv.includes('--offline')
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const WORK = join(homedir(), 'Developer/helm-mcp.noindex/bench-runs', STAMP)
mkdirSync(WORK, { recursive: true })
const OUT = process.env.HELM_MCP_BENCH ?? join(dirname(resolve(process.argv[1])), '..', 'bench', 'RESULTS.md')

const listen = (h: Parameters<typeof createServer>[1]) => new Promise<{ port: number; close: () => void }>(r => { const s = createServer(h); s.listen(0, '127.0.0.1', () => r({ port: (s.address() as any).port, close: () => s.close() })) })
let B = 0
const a = await listen((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(req.url === '/frame' ? FRAME : MAIN(`http://localhost:${B}`)) })
const b = await listen((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(XFRAME) })
B = b.port

const client = new Client({ name: 'helm-mcp-bench', version: '1' })
await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(here, 'helm-mcp.mjs'), '--profile', join(WORK, 'profile'), '--close-on-exit', '--mock-keychain'], stderr: 'ignore' }))

async function call(name: string, args: Record<string, unknown> = {}) {
  const t0 = performance.now()
  const r: any = await client.callTool({ name, arguments: args }, undefined, { timeout: 180_000 })
  const ms = performance.now() - t0
  const text = (r.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n')
  if (r.isError) throw new Error(`${name}: ${text}`)
  return { ms, text, r }
}

const stats = (xs: number[]) => { const s = [...xs].sort((x, y) => x - y); return { med: s[Math.floor(s.length / 2)], p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], min: s[0] } }
const rows: string[] = []
async function measure(label: string, n: number, fn: () => Promise<{ ms: number; text: string }>, size = false) {
  const ms: number[] = []
  let last = ''
  await fn() // warm-up
  for (let i = 0; i < n; i++) { const r = await fn(); ms.push(r.ms); last = r.text }
  const s = stats(ms)
  const sz = size ? ` | ${last.length.toLocaleString()} chars ≈ ${Math.round(last.length / 4).toLocaleString()} tokens` : ' | '
  rows.push(`| ${label} | ${n} | ${s.med.toFixed(0)} | ${s.p95.toFixed(0)} | ${s.min.toFixed(0)}${sz} |`)
  console.error(`${label}: median ${s.med.toFixed(0)} ms, p95 ${s.p95.toFixed(0)} ms${size ? `, ${last.length} chars` : ''}`)
}

const t0 = performance.now()
await call('browser_status')
const launchMs = performance.now() - t0
await call('tab_open', { url: `http://127.0.0.1:${a.port}/`, observe: 'none' })

rows.push('| Fixture page (frames, shadow DOM, ~60 controls) | runs | median ms | p95 ms | min ms | output |', '|---|---|---|---|---|---|')
await measure('snapshot (full)', 15, () => call('snapshot'), true)
await measure('snapshot (interactive)', 15, () => call('snapshot', { mode: 'interactive' }), true)
await measure('snapshot (viewport)', 15, () => call('snapshot', { scope: 'viewport' }), true)
await measure('snapshot diff', 15, () => call('snapshot', { diff: true }), true)
await measure('find text', 15, () => call('find', { text: 'button' }))
const incRef = /button "Increment"[^\n]*\[ref=(e\d+)\]/.exec((await call('snapshot', { mode: 'interactive' })).text)![1]
await measure('click (ref, no report)', 20, () => call('click', { ref: incRef, observe: 'none' }))
await measure('click (ref) + change report', 20, () => call('click', { ref: incRef }), true)
await measure('click (plain-words target) + change report', 20, () => call('click', { target: 'Increment button' }), true)
await measure('click (selector, no report)', 20, () => call('click', { selector: '#inc', observe: 'none' }))
await measure('fill (no report)', 20, () => call('fill', { selector: '#name', value: 'Ada Lovelace', observe: 'none' }))
await measure('type 20 chars (no report)', 10, () => call('type', { selector: '#bio', text: 'twenty characters!!!', clear: true, observe: 'none' }))
await measure('press_key (no report)', 20, () => call('press_key', { selector: '#keys', keys: 'ArrowDown', observe: 'none' }))
await measure('select_option (no report)', 20, () => call('select_option', { selector: '#color', values: ['Green'], observe: 'none' }))
await measure('batch: 3 fills + click', 10, () => call('batch', { steps: [{ tool: 'fill', args: { target: 'Name', value: 'Ada' } }, { tool: 'fill', args: { target: 'Bio', value: 'Sails' } }, { tool: 'fill', args: { selector: '#date', value: '2026-11-28' } }, { tool: 'click', args: { target: 'Increment' } }] }), true)
await measure('extract (auto)', 10, () => call('extract', {}), true)
await measure('evaluate', 20, () => call('evaluate', { code: 'document.title' }))
await measure('screenshot (viewport)', 10, () => call('screenshot'))
await measure('page_text', 10, () => call('page_text'))
await measure('tabs_list', 10, () => call('tabs_list'))

if (!offline) {
  rows.push('', '| Real sites | runs | median ms | p95 ms | min ms | output |', '|---|---|---|---|---|---|')
  for (const url of ['https://news.ycombinator.com/', 'https://en.wikipedia.org/wiki/Sailing', 'https://github.com/tanishqagg-dev/helm']) {
    try {
      const nav = await call('navigate', { url, timeout: 60_000, observe: 'none' })
      rows.push(`| navigate ${url} | 1 | ${nav.ms.toFixed(0)} | | | |`)
      await measure(`snapshot ${new URL(url).host}`, 5, () => call('snapshot'), true)
      await measure(`snapshot interactive ${new URL(url).host}`, 5, () => call('snapshot', { mode: 'interactive' }), true)
      await measure(`page_markdown ${new URL(url).host}`, 3, () => call('page_markdown'), true)
    } catch (e: any) { rows.push(`| ${url} | failed: ${e.message.slice(0, 80)} | | | | |`) }
  }
}

await call('browser_close').catch(() => {})
await client.close().catch(() => {})
a.close(); b.close()
rmSync(join(WORK, 'profile'), { recursive: true, force: true })

const md = [
  '# Helm MCP latency',
  '',
  `Run ${STAMP} on the local dev Helm (component build with DCHECKs, so a release build is faster). Times are end to end through the MCP stdio transport: client → server → CDP → Helm and back. First connect, including launching Helm: ${(launchMs / 1000).toFixed(1)} s. Mac load average at the end: ${loadavg().map(n => n.toFixed(0)).join(' / ')} (1/5/15 min); times grow with load.`,
  '',
  ...rows,
  '',
  'Token estimates use 4 characters per token.',
  '',
].join('\n')
writeFileSync(OUT, md)
console.error(`\nwrote ${OUT}`)
process.exit(0)
