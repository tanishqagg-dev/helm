---
title: For AI agents and power users
kind: reference
synonyms: ai agents, mcp, mcp server, change settings by name, pref names, preferences file, automate helm, script settings, prefs.json, local state, settingsPrivate, agent change setting, prefs tool, helm_look
origin: helm
status: shipped
related: helm-mcp, let-ai-agents-control-helm, connect-your-ai, open-settings
order: 2
source: docs-site/build.py
source: mcp/src/tools/data.ts
source: chrome/browser/extensions/api/settings_private/prefs_util.cc
---

Every setting in Helm is stored as a pref: a named value such as `helium.browser.layout = 2`. Each page in these docs lists the pref behind its setting, so an agent or a script can find it and change it by name.

## Where to look

- The **For AI agents and power users** table at the bottom of each setting page: the pref name, its type, Helm's default, what each value means, where it's stored, and whether agents can change it.
- [The pref reference](pref-reference.html): every documented pref on one page.
- `docs-site/prefs.json` in the Helm repo: the same list as JSON, with each pref's settings address and `agents_can_set`.

## How pref names work

| Prefix | Who added it | Example |
|---|---|---|
| `helium.helm.` or `helm.` | Helm | `helium.helm.look.app_icon`, `helm.ui.corner_style` |
| `helium.` | Helium | `helium.browser.layout` |
| anything else | Chromium | `search.suggest_enabled` |

Most of Helm's own prefs start with `helium.helm.` because the setup screens Helm inherits from Helium put `helium.` in front of every name they save.

## Changing a pref

- **In Settings.** Each page's steps change the pref for you.
- **Through Helm's MCP server.** Its `prefs` tool reads and sets any pref that Settings can change, including Helm's own `helium.helm.*` prefs: `prefs {action: "set", key: "helium.browser.layout", value: 2}`. Use `action: "list"` with a `prefix` to browse. The `helm_look` tool takes friendlier names for the common look settings: `helm_look {layout: "vertical", compactSidebar: true}`. See [[helm-mcp]].
- **By editing files.** Profile prefs are in `~/Library/Application Support/company.overboard.helm/Default/Preferences`, and browser-wide ones in `Local State` next to it. Quit Helm first: it rewrites both files while it runs.

## Rules that keep a change safe

1. Keep the type. An `integer` pref takes `2`, not `"2"`.
2. Use only the values the docs list. For example, `helium.browser.layout` takes 0, 1, 2 or 3.
3. Prefs that agents can't set (`agents_can_set: false`) aren't reachable from Settings. The `prefs` tool refuses them; change them in Settings by hand, or not at all.
4. Some prefs only take effect after a restart, such as `helm.ui.corner_style`. Their pages say so.
5. Some prefs are saved but not read yet. Their pages say so too.

## Example

To give Helm vertical tabs, set `helium.browser.layout` (integer, profile) to `2`. The matching entry in `prefs.json`:

```
{"name": "helium.browser.layout", "type": "integer", "default": "2",
 "values": "0 = On top (Classic), 1 = Compact, 2 = In the sidebar (Vertical), 3 = Top when needed (Dynamic)",
 "scope": "profile", "settings_path": "helm://settings/appearance",
 "agents_can_set": true}
```
