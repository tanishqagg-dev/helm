---
title: Peek at the sidebar from the edge
kind: setting
synonyms: edge peek, show hidden sidebar, sidebar on hover, reveal sidebar, hover left edge, auto show sidebar, hidden sidebar comes back, sidebar slides out
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Peek at the sidebar from the edge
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

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, turn on **Peek at the sidebar from the edge**. It shows with tabs in the sidebar.

## Good to know

- It's Chromium's "expand tabs on hover" under a plainer name. See [[expand-tabs-on-hover]].
- It only works with vertical tabs, while the sidebar is collapsed. See [[collapse-sidebar]].
