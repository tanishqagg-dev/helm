---
title: Classic layout (tabs on top)
synonyms: tabs on top, chrome layout, normal tabs, horizontal tabs, tab strip, tab bar, turn off vertical tabs, go back to chrome tabs, top tabs, default chrome look
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs > On top
default: Not selected. Helm starts in Vertical.
pref: helium.browser.layout | integer | 2 | 0 = Classic, 1 = Compact, 2 = Vertical, 3 = Top when needed (Dynamic)
related: command-bar, browser-layouts, vertical-tabs, dynamic-layout, compact-layout
order: 2
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
---

Tabs sit in a row along the top of the window, with the toolbar and address bar in a second row under them. This is how Chrome looks.

[[figure:layout-classic]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **On top**.

## Good to know

- Settings calls the layouts **In the sidebar** (Vertical), **On top** (Classic), **Compact** and **Top when needed** (Dynamic).
- To save a row of height, try [[compact-layout|Compact]], which puts tabs and the toolbar in one row.
