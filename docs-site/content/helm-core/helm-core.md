---
title: Helm Core
kind: reference
synonyms: helm core extension, built-in extension, component extension, where is the helm extension, ienkocggofondbjhechjajhknlmkibgg
origin: helm
status: shipped
related: agent-panel, command-bar
order: 20
source: extension/helm-core/manifest.json
source: patches/helm/core/helm-core-component.patch
---

Helm Core is a built-in part of Helm that runs the agent panel. Its side panel header says "Helm". There's nothing to install or update.

## Good to know

- It doesn't appear in helm://extensions and can't be removed or turned off. It updates with Helm.
- It talks to your agent only through Hitch, on your Mac.
- Its extension ID is `ienkocggofondbjhechjajhknlmkibgg`.
- Because it's hidden, its key (<kbd>⌘J</kbd>) doesn't show up at helm://extensions/shortcuts and can't be changed yet.
- The command bar used to live here. It's now part of the browser. See [[command-bar]].
