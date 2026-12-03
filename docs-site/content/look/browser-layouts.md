---
title: Browser layouts
kind: feature
synonyms: layout, window layout, change layout, tabs position, where tabs go, tab bar position, browser layout, classic, dynamic, compact, vertical, one row toolbar, single toolbar, safari compact, arc layout, make the toolbar smaller
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs
default: In the sidebar
helm: Helm starts with tabs in the sidebar. Helium and Chrome start with tabs on top.
pref: helium.browser.layout | integer | 2 | 0 = On top (Classic), 1 = Tabs and address in one row (Compact), 2 = In the sidebar (Vertical), 3 = Top when needed (Dynamic)
related: classic-layout, dynamic-layout, compact-layout, vertical-tabs, compact-sidebar, frameless-mode
order: 1
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:14
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/ui/helium/helium_layout_state_controller.h
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:186
source: patches/helm/settings/one-control-per-setting.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Helm has four ways to arrange the tabs and the toolbar. Pick one in Settings and the window changes at once.

[[figure:layouts]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **In the sidebar**, **On top**, **Tabs and address in one row** or **Top when needed**.

## What each layout looks like

| Layout | Tabs | Toolbar and address bar | Page |
|---|---|---|---|
| On top | A row along the top | A second row under the tabs | Below both rows |
| Top when needed | A row under the toolbar, shown only once a second tab is open | The top row | Below |
| Tabs and address in one row | On the right of the one top row | On the left of the same row, with a shorter address bar | Below the single row |
| In the sidebar | A sidebar on the left (or right) | A row across the top | Beside the sidebar |

Each layout has its own page: [[classic-layout]], [[dynamic-layout]], [[compact-layout]] and [[vertical-tabs]].

## Good to know

- Helm used to call these layouts Vertical, Classic, Compact and Dynamic. Settings, the **Browser Layout** menu and the command bar all use the new names now; the old ones only survive in the pref values. **Compact** is now only a tab row density. See [[tab-density]].
- To switch without opening Settings, right-click an empty part of the top of the window and use **Browser Layout**, which lists the same four names. Or choose **Tabs in the sidebar**, **Tabs on top**, **Tabs and address in one row** or **Tabs on top when needed** in the command bar (<kbd>⌘E</kbd>).
- Some switches under **Layout** only show for one layout. The sidebar switches need **In the sidebar**. **Centered address bar** is hidden in **Tabs and address in one row**.
- To give pages even more room, see [[compact-sidebar]] (tabs in the sidebar only) and [[frameless-mode]] (any layout).
