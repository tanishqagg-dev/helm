# Helm docs

A searchable guide to changing anything in Helm: every setting, where it
lives, the steps, the default, and the pref behind it. It's a static site that
opens straight from disk. Nothing here is published.

## Open it

Double-click `index.html`, or:

```bash
open "docs-site/index.html"
```

To preview over HTTP instead (same result):

```bash
python3 -m http.server 8765 -d docs-site   # then open http://localhost:8765
```

Press `/` or `⌘K` on any page to search.

## Edit it

- Pages are Markdown in `content/<section>/<id>.md`. The format and the
  writing rules are in [CONTRIBUTING.md](CONTRIBUTING.md).
- `content/sections.txt` orders the sections, `content/popular.txt` holds the
  example searches on the home page, and `content/thesaurus.txt` adds words
  search should treat as the same (dark → night, theme).
- Rebuild after any change. The build checks every page:

```bash
python3 docs-site/build.py --check
```

`--check` fails on links to missing pages, prefs that aren't registered in the
Chromium tree (or have a different type), `helm://settings/...` paths that
aren't real settings routes, missing source files, and em dashes.

Everything outside `content/` and `assets/site.*` is generated: `index.html`,
`pages/`, `sections/`, `assets/search-index.js` and `prefs.json`. Commit them
with the content so the site opens without a build step.

## Tools

Both read the patched Chromium tree at `~/Developer/helm/build/src` (set
`HELM_SRC` to change it) and never write to it.

- `tools/settings_strings.py` resolves settings labels: `--file <template>`
  lists each `$i18n{key}` with its English text and pref keys; `--grep` searches
  the English strings.
- `tools/tree_prefs.py` looks up any registered pref: type, default, file and
  line, and whether the Settings pages may set it. `--scan` rebuilds
  `tools/tree-prefs.json` (about 3 seconds) after the tree changes.

## For agents

`prefs.json` lists every documented pref with its type, default, values,
scope, settings address, page and `agents_can_set` (whether the Helm MCP
server's `prefs` tool can change it: the Settings allowlist). See
`pages/for-ai-agents.html` and `pages/helm-mcp.html`.

## Keeping up with Helm

Before editing, run `git log` and check new commits against the pages they
touch. Pages that follow work in progress:

- `helm-core/command-bar.md` follows the native command bar
  (`patches/helm/command/native-command-bar.patch`, `webui/pages/command.js`).
  Update its actions table when actions change.
- UI council track 5 will split Settings into sub-pages (Look; Sidebar & tabs;
  Toolbar & address; Motion; New tab page; Keyboard & commands; Website
  content; Accessibility). When it lands, every `path:` and `menu:` under
  `customize/`, `look/`, `tabs/` and `shortcuts/` needs re-checking; `build.py
  --check` will flag paths that stop being routes.
- `customize/` follows **Make Helm yours** (`patches/helm/look/make-helm-yours.patch`).
  `tab-style` and `address-bar-style` are `coming-soon` placeholders; flip
  `status:` and fill in the path and pref when they ship.

