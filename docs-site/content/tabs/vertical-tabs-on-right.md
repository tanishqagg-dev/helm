---
title: Tabs on the right side
synonyms: sidebar on the right, right sidebar, move sidebar right, vertical tabs right, tabs right side, flip sidebar, left handed, sidebar on the left
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Sidebar > Right
default: Off. The sidebar is on the left.
pref: helium.browser.vertical_right_aligned | boolean | false | true puts the tab sidebar on the right
related: vertical-tabs, side-panel-position, collapse-sidebar
order: 2
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:39
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:42
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:201
source: patches/helm/look/council-round4-prefs.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Moves the tab sidebar from the left edge of the window to the right edge. It only applies with tabs in the sidebar.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Sidebar**, pick **Right**. It shows with tabs in the sidebar.

## Good to know

- With the sidebar on the right, the toolbar stays in a row across the top: the toolbar only moves into the sidebar on the left, beside the window buttons. See [[compact-sidebar]].
- The switch only shows while **Tabs** is set to **In the sidebar**. See [[vertical-tabs]].
- You can also right-click an empty part of the top of the window and choose **Browser Layout** > **Sidebar on the right**. That item only shows with tabs in the sidebar.
- The side panel (reading list, bookmarks and so on) has its own left or right setting. See [[side-panel-position]].
