---
title: For AI agents and power users
kind: reference
synonyms: ai agents, mcp, mcp server, change settings by name, pref names, preferences file, automate helm, script settings, prefs.json, local state, settingsPrivate, agent change setting
origin: helm
status: shipped
related: connect-your-ai, agent-panel, open-settings
order: 2
source: docs-site/build.py
source: onboarding/CONTRACT.md
source: chrome/browser/extensions/api/settings_private/prefs_util.cc
---

Every setting in Helm is stored as a pref: a named value such as `helium.browser.layout = 2`. Each page in these docs lists the pref behind its setting, so an agent or a script can find and change it by name.

## Where to look

- The **For AI agents and power users** table at the bottom of each setting page: the pref name, its type, Helm's default, what each value means, and where it's stored.
- [The pref reference](pref-reference.html): every documented pref on one page.
- `docs-site/prefs.json` in the Helm repo: the same list as JSON, with each pref's settings address and whether the Settings pages may change it.

## How pref names work

| Prefix | Who added it | Example |
|---|---|---|
| `helium.helm.` | Helm | `helium.helm.look.app_icon` |
| `helium.` | Helium | `helium.browser.layout` |
| anything else | Chromium | `search.suggest_enabled` |

Helm's own prefs start with `helium.helm.` because the setup screens Helm inherits from Helium put `helium.` in front of every name they save.

## Changing a pref

- **In Settings.** Each page's steps change the pref for you. This is always safe.
- **Through Helm's MCP server.** A tool that reads and sets prefs by name, for agents connected through Hitch, is <span class="tag soon">Coming soon</span>. Today the MCP server drives web pages over the DevTools protocol. See [[connect-your-ai]].
- **By editing files.** Profile prefs are in `~/Library/Application Support/company.overboard.helm/Default/Preferences`, and browser-wide ones in `Local State` next to it. Quit Helm first: it rewrites both files while it runs.

## Rules that keep a change safe

1. Keep the type. An `integer` pref takes `2`, not `"2"`.
2. Use only the values the docs list. For example, `helium.browser.layout` takes 0, 1, 2 or 3.
3. Prefer prefs the Settings pages can change (`settings_page_can_set` in `prefs.json`). Others may only be read when Helm starts.
4. Some prefs are saved but not read yet. Their pages say so.

## Example

To give Helm vertical tabs, set `helium.browser.layout` (integer, profile) to `2`. The matching entry in `prefs.json`:

```
{"name": "helium.browser.layout", "type": "integer", "default": "2",
 "values": "0 = Classic, 1 = Compact, 2 = Vertical, 3 = Dynamic",
 "scope": "profile", "settings_path": "helm://settings/appearance"}
```
