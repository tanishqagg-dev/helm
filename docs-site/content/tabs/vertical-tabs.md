---
title: Vertical tabs
synonyms: swipe to close, newest tabs on top, arc sidebar, new tab button in sidebar, new tab row, sidebar tabs, tabs on the side, side tabs, tab sidebar, arc style, arc tabs, edge vertical tabs, tabs on the left, tab list, turn off vertical tabs, tabs on top, horizontal tabs, move tabs back to the top
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs > In the sidebar
default: In the sidebar
helm: Helm starts with vertical tabs. Helium and Chrome put tabs on top.
pref: helium.browser.layout | integer | 2 | 0 = On top (Classic), 1 = Compact, 2 = In the sidebar (Vertical), 3 = Top when needed (Dynamic)
related: rename-tabs, spaces, clear-todays-tabs, compact-sidebar, browser-layouts, compact-sidebar, vertical-tabs-on-right, collapse-sidebar, expand-tabs-on-hover
order: 1
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:14
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
source: chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc:722
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:186
source: patches/helm/core/helm-prefs-and-sidebar-default.patch
source: patches/helm/ui/new-tab-row.patch
source: patches/helm/ui/swipe-to-close.patch
source: patches/helm/command/card-flies-in-and-arc-order.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Your tabs sit in a sidebar on the left of the window instead of in a row along the top. By default the toolbar and address bar sit at the top of the sidebar too, so the page gets the full height.

[[figure:layout-vertical]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **In the sidebar**.

## Good to know

- Helm used to call these layouts Vertical, Classic, Compact and Dynamic. Settings, the **Browser Layout** menu and the command bar all use the new names now; the old ones only survive in the pref values.
- The sidebar runs, top to bottom: the toolbar, the **New Tab** pill, your pinned tabs, then today's tabs, newest first. A new tab goes to the top of today's tabs, unless you change **New tabs open**; a tab opened from a link goes next to the page it came from. See [[new-tab-position]].
- Swipe left on a tab's row with two fingers to close it, or to archive or pin it. See [[swipe-a-tab]].
- Double-click a tab's title to give it your own name. See [[rename-tabs]].
- Right-click a tab and choose **Sleep tab** to unload it now; it loads again when you click it. See [[memory-saver]].
- **Close 5 other unpinned tabs**, above your open tabs, closes them all at once and keeps your pins, folders and the tab you're on. See [[clear-todays-tabs]].
- The **New Tab** row in the sidebar opens a new tab, like <kbd>⌘T</kbd>. When the sidebar is wide, the row shows the shortcut.
- Drag the sidebar's edge to change its width. It goes from 160 to 400 pixels. Drag it narrower than about 100 pixels and it collapses to a strip of icons. See [[collapse-sidebar]].
- Each window remembers its own sidebar width and whether it's collapsed.
- While a page loads, its row shows the site's name (for example `github.com`) and a dimmed icon until the page's title arrives, and a reload keeps the old title. A page that failed to load says **Can't reach** and the site.
- A site with no icon of its own gets a coloured letter tile instead of a globe. A dark icon that would vanish on the sidebar sits on a light plate.
- The sidebar also holds pinned tabs and tab groups.
- With tabs **In the sidebar**, more rows appear in **Sidebar & tabs**: **Sidebar** (left or right), **Toolbar in the sidebar** and **Peek at the sidebar from the edge**. See [[vertical-tabs-on-right]], [[compact-sidebar]] and [[edge-peek]].
- You can also switch layouts without Settings. Right-click an empty part of the top of the window and choose **Browser Layout** > **In the sidebar**. In the command bar (<kbd>⌘E</kbd>), choose **Tabs in the sidebar** or **Tabs on top**.
