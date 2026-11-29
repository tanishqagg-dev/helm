---
title: Tabs along the bottom
kind: setting
synonyms: tabs at the bottom, bottom tab bar, tab bar at the bottom, tab scroll buttons, scroll buttons when tabs overflow
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs along the bottom
default: Off
pref: helium.helm.look.tab_bar_bottom | boolean | false | true puts the tab row along the bottom of the window
pref: tab_scroll_buttons.pinned_to_tabstrip | boolean | true | Scroll buttons when tabs overflow
related: classic-layout, browser-layouts, sidebar-and-tab-width
order: 4
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
---

With tabs on top, move the tab row to the bottom of the window instead.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, turn on **Tabs along the bottom**.

## Good to know

- These rows only show when tabs aren't in the sidebar. See [[browser-layouts]].
- **Scroll buttons when tabs overflow**, in the same section, adds arrows to scroll a crowded tab row.
