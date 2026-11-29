---
title: Tabs along the bottom
kind: setting
synonyms: tabs at the bottom, bottom tab bar, tab bar at the bottom, tab scroll buttons, scroll buttons when tabs overflow
origin: helm
status: coming-soon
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

Putting the tab row along the bottom of the window, with tabs on top, is planned. Its switch doesn't move the tabs yet.

## Good to know

- **Scroll buttons when tabs overflow**, under **Sidebar & tabs** > **Layout**, adds arrows to scroll a crowded tab row. It shows when tabs are on top. See [[browser-layouts]].
