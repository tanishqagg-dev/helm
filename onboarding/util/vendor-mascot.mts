// Vendors the Paper Boat mascot from brand/mascot-svg into the onboarding.
//
//   node util/vendor-mascot.mts [path/to/brand/mascot-svg]
//
// WebUI pages enforce Trusted Types, and mascot.js turns SVG strings into
// DOM with DOMParser, which Trusted Types blocks. So this script parses the
// SVGs here, at build time, into small element trees
// (src/lib/mascot/vendor/states.json), and copies mascot.js with a two-line
// patch that lets it take those trees. The page then builds each SVG with
// createElementNS and never parses markup at runtime.
//
// Only the states the onboarding uses are copied, to keep resources.pak small.

import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { XMLParser } from 'fast-xml-parser';

export const STATES = [
    'idle', 'still', 'sailing', 'working', 'thinking', 'listening', 'shy',
    'hello', 'celebrate', 'error', 'connected', 'done', 'overboard', 'downloading',
];

const SRC = resolve(process.argv[2] ?? join(import.meta.dirname, '../../../brand/mascot-svg'));
const OUT = join(import.meta.dirname, '../src/lib/mascot/vendor');

// [tag, attrs | 0, ...children]; text children are strings.
type Tree = [string, Record<string, string> | 0, ...(Tree | string)[]];
type XmlNode = { ':@'?: Record<string, string>; '#text'?: string; [tag: string]: unknown };

const toTree = (node: XmlNode): Tree | string | null => {
    if (typeof node['#text'] === 'string' || typeof node['#text'] === 'number') {
        const text = String(node['#text']);
        return text.trim() ? text : null;
    }
    const tag = Object.keys(node).find(k => k !== ':@')!;
    const attrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(node[':@'] ?? {})) {
        if (k === 'xmlns' || k.startsWith('xmlns:')) continue;
        attrs[k] = String(v);
    }
    const children = ((node[tag] as XmlNode[]) ?? [])
        .map(toTree)
        .filter((c): c is Tree | string => c !== null);
    return [tag, Object.keys(attrs).length ? attrs : 0, ...children];
};

const parser = new XMLParser({
    preserveOrder: true,
    ignoreAttributes: false,
    attributeNamePrefix: '',
    trimValues: false,
    parseTagValue: false,
    parseAttributeValue: false,
});

await mkdir(OUT, { recursive: true });

const bundle: Record<string, Tree> = {};
for (const state of STATES) {
    const xml = await readFile(join(SRC, `${state}.svg`), 'utf8');
    const doc = parser.parse(xml) as XmlNode[];
    const root = doc.find(n => 'svg' in n);
    if (!root) throw new Error(`${state}.svg has no <svg> root`);
    bundle[state] = toTree(root) as Tree;
}
await writeFile(join(OUT, 'states.json'), JSON.stringify(bundle));

let js = await readFile(join(SRC, 'mascot.js'), 'utf8');
const hook = '  function instantiate(text) {\n';
if (!js.includes(hook)) throw new Error('mascot.js changed: instantiate() not found');
js = js.replace(hook, hook +
    '    // Helm onboarding: prebuilt element trees, no runtime parsing (Trusted Types).\n' +
    "    if (typeof text !== 'string' && root.HelmMascotBuild) return root.HelmMascotBuild(text);\n");
await writeFile(join(OUT, 'mascot.js'),
    '// @ts-nocheck\n' +
    `// Vendored from brand/mascot-svg/mascot.js by util/${basename(import.meta.filename)}.\n` +
    '// Do not edit; re-run the script instead.\n' + js);

await copyFile(join(SRC, 'src/icons/LICENSE-phosphor.txt'), join(OUT, 'LICENSE-phosphor.txt'));

const size = JSON.stringify(bundle).length;
console.log(`vendored ${STATES.length} states (${(size / 1024).toFixed(1)} KB) and mascot.js into ${OUT}`);
