---
title: Auto expand tabs on hover
synonyms: expand sidebar on hover, peek sidebar, hover to show tabs, sidebar opens on mouse over, floating sidebar, arc hover sidebar, stop sidebar expanding, turn off hover expand
origin: chromium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Peek at the sidebar from the edge
default: Off
pref: vertical_tabs.expand_on_hover | boolean | false | true expands a collapsed sidebar while the pointer is over it
related: edge-peek, collapse-sidebar, vertical-tabs, frameless-mode
order: 4
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:57
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:30
source: chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc:1050
---

When the tab sidebar is collapsed to icons, moving the pointer over it opens the full sidebar. It shrinks back when the pointer leaves.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, turn on **Peek at the sidebar from the edge**. It shows with tabs in the sidebar.

## Good to know

- It only matters while the sidebar is collapsed. See [[collapse-sidebar]].
- In Settings this switch is called **Peek at the sidebar from the edge**. See [[edge-peek]].
- In [[frameless-mode]] with **Always show the sidebar** off, the switch shows as on and greyed out. The floating sidebar always opens in full there.
