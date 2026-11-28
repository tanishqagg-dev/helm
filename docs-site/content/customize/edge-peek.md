---
title: Peek at the sidebar from the edge
kind: setting
synonyms: edge peek, show hidden sidebar, sidebar on hover, reveal sidebar, hover left edge, auto show sidebar, hidden sidebar comes back
origin: helm
status: coming-soon
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Peek at the sidebar from the edge
default: Off
pref: helium.helm.look.edge_peek | boolean | false | true shows a hidden sidebar when the pointer rests at the window's left edge
related: collapse-sidebar, frameless-mode, expand-tabs-on-hover, customize-helm
order: 10
source: patches/helm/look/council-look-prefs.patch
---

When the sidebar is hidden, rest the pointer at the window's left edge and the sidebar slides out.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, turn on **Peek at the sidebar from the edge**.

## Good to know

- Helm saves your choice now. The sidebar starts using it in a coming update.
- **Frameless mode** already shows the hidden browser bars when you point at the window's edge. See [[frameless-mode]].
