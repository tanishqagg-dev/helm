---
title: Sidebar width and tab width
kind: setting
synonyms: sidebar width, wider sidebar, narrower sidebar, tab width, narrowest tab, widest tab, minimum tab width, maximum tab width
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout
default: Auto
pref: helium.helm.look.tab_min_width | integer | 0 | Narrowest tab on top, in points; 0 is Chromium's width
pref: helium.helm.look.tab_max_width | integer | 0 | Widest tab on top, in points; 0 is Chromium's width
related: tabs-along-the-bottom, collapse-sidebar, browser-layouts
order: 5
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
source: patches/helm/look/council-look-settings.patch
---

Set an exact width for the sidebar, or the narrowest and widest a tab on top can be.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, type a width in **Sidebar width** (with tabs in the sidebar), or in **Narrowest tab** and **Widest tab** (with tabs **On top**). Leave a box empty for **Auto**, Helm's own width. With a sidebar width set, the **Auto** button beside the box puts Helm's back.

## Good to know

- **Widest tab** caps how wide a top tab grows. **Narrowest tab** is the least a tab shrinks to before the tab row starts to scroll. Pinned tabs keep their own width.
- You can also drag the sidebar's edge. **View** > **Reset Sidebar Width** puts it back. See [[collapse-sidebar]].
