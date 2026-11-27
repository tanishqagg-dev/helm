// Refreshes the third-party and brand files that Helm Core ships as-is.
// Not a build step: the outputs are checked in, and the extension runs
// straight from helm-core/. Run it only when a source below changes.
//
//   node tools/vendor.mjs          mascot + glow
//   node tools/vendor.mjs fonts    also re-subset Geist (needs uv: fonttools + brotli)
import { execFileSync } from 'node:child_process'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const core = path.resolve(here, '../helm-core')
const helm = path.resolve(here, '../..')
const brand = path.resolve(helm, '../brand/mascot-svg')
const prototype = path.resolve(helm, 'design/prototype')

// Only the states Helm Core shows. Each is 8-26 KB, so the full set of 30
// (447 KB) would not fit the 400 KB budget.
//   sailing    new tab page
//   still      command bar Ask row, stopped runs
//   listening  panel, ready for a task
//   thinking   panel, waiting for the model
//   working    panel, agent acting on a page
//   permission panel, "Needs you"
//   done       panel, task finished
//   celebrate  panel, a moment after done
//   shy        panel, you denied a request
//   sleeping   panel, Hitch not installed
const STATES = ['sailing', 'still', 'listening', 'thinking', 'working', 'permission', 'done', 'celebrate', 'shy', 'sleeping']

copyFileSync(path.join(brand, 'mascot.js'), path.join(core, 'vendor/mascot.js'))
const bundle = Object.fromEntries(STATES.map(name => [name, readFileSync(path.join(brand, `${name}.svg`), 'utf8').trim()]))
// Template literals instead of JSON strings: SVG is full of double quotes, and
// escaping each one costs about 5 KB here.
const literal = svg => {
  if (/[`\\]|\$\{/.test(svg)) throw new Error('SVG needs escaping; use JSON.stringify for it')
  return `\`${svg}\``
}
writeFileSync(path.join(core, 'vendor/mascot-states.js'),
  '/* Paper Boat states used by Helm Core, from brand/mascot-svg (tools/vendor.mjs). */\n' +
  `window.HelmMascotStates={\n${STATES.map(name => `${name}:${literal(bundle[name])}`).join(',\n')}};\n` +
  `window.HelmMascotOrder=${JSON.stringify(STATES)};\n`)

copyFileSync(path.join(helm, 'resources/helm/glow.json'), path.join(core, 'glow.json'))

// Lucide icons (ISC), taken from the prototype's set so the art matches.
const ICONS = ['search', 'camera', 'eye-off', 'wand-sparkles', 'sparkles', 'x', 'lock', 'key-round', 'check',
  'circle-dashed', 'hand', 'send', 'circle-stop', 'corner-down-left', 'globe', 'scan', 'rotate-cw', 'columns-2']
const lucide = readFileSync(path.join(prototype, 'icons.js'), 'utf8')
const bodies = ICONS.map(name => {
  const match = lucide.match(new RegExp(`^"${name}": (".*"),$`, 'm'))
  if (!match) throw new Error(`icon ${name} is not in the prototype set`)
  return `  '${name}': ${match[1]}`
})
writeFileSync(path.join(core, 'icons.js'), `// Lucide icons (ISC license, lucide.dev; see LICENSES.txt), from the prototype set
// by tools/vendor.mjs. Only the ones Helm Core draws.
const ICONS = {
${bodies.join(',\n')}
}

export function icon(name, size = 16, stroke = 1.75) {
  return \`<svg class="i i-\${name}" width="\${size}" height="\${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" \` +
    \`stroke-width="\${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[name]}</svg>\`
}
`)

if (process.argv.includes('fonts')) {
  execFileSync('uv', ['run', '--no-project', '--with', 'fonttools', '--with', 'brotli', 'python',
    path.join(here, 'subset-fonts.py'), path.join(prototype, 'assets/fonts'), path.join(core, 'fonts')], { stdio: 'inherit' })
  copyFileSync(path.join(prototype, 'assets/fonts/OFL.txt'), path.join(core, 'fonts/OFL.txt'))
}

const sizes = Object.entries(bundle).map(([name, svg]) => `${name} ${(svg.length / 1024).toFixed(1)} KB`)
console.log(`mascot-states.js: ${sizes.join(', ')}`)
