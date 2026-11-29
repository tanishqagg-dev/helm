---
title: Tabs on the right side
synonyms: sidebar on the right, right sidebar, move sidebar right, vertical tabs right, tabs right side, flip sidebar, left handed, sidebar on the left
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Sidebar > Right
default: Off. The sidebar is on the left.
pref: helium.browser.vertical_right_aligned | boolean | false | true puts the tab sidebar on the right
related: vertical-tabs, side-panel-position, collapse-sidebar
order: 2
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:39
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:42
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:201
source: patches/helm/look/council-round4-prefs.patch
---

Moves the tab sidebar from the left edge of the window to the right edge. It only applies to the Vertical layout.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, make sure **Vertical** is picked.
4. Turn on **Show vertical tabs on right side**.

## Good to know

- **Make Helm yours** has the same choice as **Sidebar**: **Left** or **Right**.
- With the sidebar on the right, the toolbar stays in a row across the top: the toolbar only moves into the sidebar on the left, beside the window buttons. See [[compact-sidebar]].
- The switch only shows while the layout is **Vertical**. See [[vertical-tabs]].
- You can also right-click an empty part of the top of the window and choose **Browser Layout** > **Tabs on Right Side**. That item only shows in the Vertical layout.
- The side panel (reading list, bookmarks and so on) has its own left or right setting. See [[side-panel-position]].
