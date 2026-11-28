---
title: Classic layout (tabs on top)
synonyms: tabs on top, chrome layout, normal tabs, horizontal tabs, tab strip, tab bar, turn off vertical tabs, go back to chrome tabs, top tabs, default chrome look
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Browser layout > Classic
default: Not selected. Helm starts in Vertical.
pref: helium.browser.layout | integer | 2 | 0 = Classic, 1 = Compact, 2 = Vertical, 3 = Dynamic
related: command-bar, browser-layouts, vertical-tabs, dynamic-layout, compact-layout
order: 2
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
---

Tabs sit in a row along the top of the window, with the toolbar and address bar in a second row under them. This is how Chrome looks.

[[figure:layout-classic]]

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, pick **Classic**.

## Good to know

- To save a row of height, try [[compact-layout|Compact]], which puts tabs and the toolbar in one row.
