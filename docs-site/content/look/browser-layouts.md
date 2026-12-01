---
title: Browser layouts
kind: feature
synonyms: layout, window layout, change layout, tabs position, where tabs go, tab bar position, browser layout, classic, dynamic, compact, vertical, one row toolbar, single toolbar, safari compact, arc layout, make the toolbar smaller
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs
default: Vertical
helm: Helm starts in the Vertical layout. Helium and Chrome start with tabs on top.
pref: helium.browser.layout | integer | 2 | 0 = Classic, 1 = Compact, 2 = Vertical, 3 = Top when needed (Dynamic)
related: classic-layout, dynamic-layout, compact-layout, vertical-tabs, compact-sidebar, frameless-mode
order: 1
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:14
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/ui/helium/helium_layout_state_controller.h
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:186
source: patches/helm/settings/one-control-per-setting.patch
---

Helm has four ways to arrange the tabs and the toolbar. Pick one in Settings and the window changes at once.

[[figure:layouts]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **In the sidebar**, **On top**, **Compact** or **Top when needed**.

## What each layout looks like

| Layout | Tabs | Toolbar and address bar | Page |
|---|---|---|---|
| Classic | A row along the top | A second row under the tabs | Below both rows |
| Top when needed (Dynamic) | A row under the toolbar, shown only once a second tab is open | The top row | Below |
| Compact | On the right of the one top row | On the left of the same row, with a shorter address bar | Below the single row |
| Vertical | A sidebar on the left (or right) | A row across the top | Beside the sidebar |

Each layout has its own page: [[classic-layout]], [[dynamic-layout]], [[compact-layout]] and [[vertical-tabs]].

## Good to know

- Settings calls the layouts **In the sidebar** (Vertical), **On top** (Classic), **Compact** and **Top when needed** (Dynamic).
- Right-click an empty part of the top of the window and use **Browser Layout** to switch without opening Settings. That menu still calls **Top when needed** **Dynamic**.
- Some switches under **Layout** only show for one layout. The sidebar switches need **Vertical**. **Centered address bar** is hidden in **Compact**.
- To give pages even more room, see [[compact-sidebar]] (Vertical only) and [[frameless-mode]] (any layout).
