---
title: Helm's built-in pages
kind: reference
synonyms: helm urls, chrome urls, helm:// pages, chrome://, internal pages, about pages, chrome flags, helm flags, version page, experiments
origin: chromium
status: shipped
path: helm://chrome-urls
related: open-settings, what-helm-changes
order: 3
source: patches/helm/core/rebrand-helium-to-helm.patch
source: chrome/common/webui_url_constants.h
source: patches/helm/omnibox/calmer-results.patch
---

Helm's own pages start with `helm://`. Type one into the address bar to open it. The `chrome://` form of each address still works and opens the same page.

## The ones you'll use

| Address | What it is |
|---|---|
| helm://settings | Settings. See [[open-settings]]. |
| helm://newtab | The new tab page |
| helm://extensions | Installed extensions. See [[manage-extensions]]. |
| helm://extensions/shortcuts | Keys for extensions. See [[extension-shortcuts]]. |
| helm://downloads | Your downloads |
| helm://history | Your history |
| helm://bookmarks | Your bookmarks |
| helm://version | Helm's version, and the Chromium version it's built on |
| helm://flags | Experiments. Changing these can break things. |
| helm://discards | Which tabs are asleep. See [[memory-saver]]. |
| helm://chrome-urls | The full list of built-in pages |

## Good to know

- The address bar suggests these pages only once you type `helm:`. Typing a word like "hel" shows your own tabs and history first.
