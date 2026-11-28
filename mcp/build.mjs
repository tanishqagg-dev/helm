// Bundles the server, the test runner and the benchmark into single files in
// dist/, so running them needs only Node (no node_modules at runtime).
//
// When the repo sits in an iCloud-synced folder (~/Documents), esbuild's
// directory scans can stall on iCloud, so the sources are mirrored to a
// local work folder first (HELM_MCP_WORKDIR, default
// ~/Developer/helm-mcp.noindex/work) and bundled from there.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { readdirSync, readFileSync, mkdirSync, existsSync, symlinkSync, realpathSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const root = dirname(fileURLToPath(import.meta.url))
let src = root
const inICloud = root.startsWith(join(homedir(), 'Documents') + '/')
if (inICloud || process.env.HELM_MCP_WORKDIR) {
  src = process.env.HELM_MCP_WORKDIR ?? join(homedir(), 'Developer/helm-mcp.noindex/work')
  mkdirSync(src, { recursive: true })
  execFileSync('rsync', ['-a', '--delete', '--exclude', 'node_modules', '--exclude', 'dist', ...['src', 'test', 'bench', 'bridge', 'package.json', 'tsconfig.json'].map(f => join(root, f)), src + '/'])
  const nm = join(src, 'node_modules')
  if (!existsSync(nm)) symlinkSync(realpathSync(join(root, 'node_modules')), nm)
}

// The bridge extension ships inside the bundle and is written out at run time.
const bridgeDir = join(src, 'bridge')
const bridgeFiles = Object.fromEntries(readdirSync(bridgeDir).filter(f => !f.startsWith('.')).map(f => [f, readFileSync(join(bridgeDir, f), 'utf8')]))
const common = {
  absWorkingDir: src,
  define: { __BRIDGE_FILES__: JSON.stringify(bridgeFiles) },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: 'linked',
  logLevel: 'warning',
  // Some CJS deps call require(); give the ESM bundle one.
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
}
const out = join(root, 'dist')
await Promise.all([
  build({ ...common, entryPoints: [join(src, 'src/index.ts')], outfile: join(out, 'helm-mcp.mjs'), banner: { js: '#!/usr/bin/env node\n' + common.banner.js } }),
  build({ ...common, entryPoints: [join(src, 'test/run.ts')], outfile: join(out, 'test.mjs') }),
  build({ ...common, entryPoints: [join(src, 'bench/bench.ts')], outfile: join(out, 'bench.mjs') }),
  build({ ...common, entryPoints: [join(src, 'bench/jobs.ts')], outfile: join(out, 'jobs.mjs') }),
])
console.error(`built dist/helm-mcp.mjs, dist/test.mjs, dist/bench.mjs, dist/jobs.mjs${src !== root ? ` (from ${src})` : ''}`)
