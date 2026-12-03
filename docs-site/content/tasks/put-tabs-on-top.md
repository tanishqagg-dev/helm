---
title: Put tabs on top, like Chrome
kind: task
synonyms: tabs on top, horizontal tabs, look like chrome, classic layout, move tabs back to the top, turn off vertical tabs, no sidebar, normal tabs
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs > On top
default: In the sidebar
pref: helium.browser.layout | integer | 2 | 0 = On top (Classic)
related: vertical-tabs, browser-layouts, compact-sidebar
order: 1
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Helm starts with tabs in a sidebar. To get Chrome's row of tabs along the top, switch the layout to **On top**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **On top**.

## Good to know

- **Tabs and address in one row** also puts tabs on top, sharing one row with the address field. See [[browser-layouts]].
- To go back, pick **In the sidebar**. See [[vertical-tabs]].
- Without Settings, choose **Tabs on top** in the command bar (<kbd>⌘E</kbd>).
