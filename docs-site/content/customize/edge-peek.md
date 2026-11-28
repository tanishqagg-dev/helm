---
title: Peek at the sidebar from the edge
kind: setting
synonyms: edge peek, show hidden sidebar, sidebar on hover, reveal sidebar, hover left edge, auto show sidebar, hidden sidebar comes back, sidebar slides out
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Peek at the sidebar from the edge
default: Off
helm: This is Chromium's expand-on-hover for the collapsed sidebar, with Helm's own timing, under a plainer name.
pref: vertical_tabs.expand_on_hover | boolean | false | true slides a collapsed sidebar out when the pointer rests at the window's left edge
related: expand-tabs-on-hover, collapse-sidebar, frameless-mode, customize-helm
order: 10
source: patches/helm/look/council-look-prefs.patch
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:30
---

When the sidebar is collapsed, rest the pointer at the window's left edge and the sidebar slides out over the page. The page doesn't move or resize. Move the pointer away and the sidebar tucks back in.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, turn on **Peek at the sidebar from the edge**.
3. Collapse the sidebar (<kbd>⌘S</kbd> in the Vertical layout), then rest the pointer at the left edge.

## Good to know

- It's the same switch as **Auto expand tabs on hover** under **Layout**. Turning one on turns on the other. See [[expand-tabs-on-hover]].
- It only works with vertical tabs, while the sidebar is collapsed. See [[collapse-sidebar]].
