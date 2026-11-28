---
title: Vertical tabs
synonyms: new tab button in sidebar, new tab row, sidebar tabs, tabs on the side, side tabs, tab sidebar, arc style, arc tabs, edge vertical tabs, tabs on the left, tab list, turn off vertical tabs, tabs on top, horizontal tabs, move tabs back to the top
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Browser layout > Vertical
default: Vertical
helm: Helm starts with vertical tabs. Helium and Chrome put tabs on top.
pref: helium.browser.layout | integer | 2 | 0 = Classic, 1 = Compact, 2 = Vertical, 3 = Dynamic
related: browser-layouts, compact-sidebar, vertical-tabs-on-right, collapse-sidebar, expand-tabs-on-hover
order: 1
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:14
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
source: chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc:722
source: chrome/browser/ui/views/frame/system_menu_model_builder.cc:186
source: patches/helm/core/helm-prefs-and-sidebar-default.patch
source: patches/helm/ui/new-tab-row.patch
---

Your tabs sit in a sidebar on the left of the window instead of in a row along the top. The toolbar and address bar stay in a row across the top.

[[figure:layout-vertical]]

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, pick **Vertical**.

To put tabs back on top, pick **Classic** instead. See [[browser-layouts]] for the other choices.

## Good to know

- The **New Tab** row in the sidebar opens a new tab, like <kbd>⌘T</kbd>. When the sidebar is wide, the row shows the shortcut.
- Drag the sidebar's edge to change its width. It goes from 160 to 400 pixels. Drag it narrower than about 100 pixels and it collapses to a strip of icons. See [[collapse-sidebar]].
- Each window remembers its own sidebar width and whether it's collapsed.
- The sidebar also holds pinned tabs and tab groups.
- Once you pick **Vertical**, more switches appear under **Layout**: [[vertical-tabs-on-right|Show vertical tabs on right side]], [[compact-sidebar|Compact sidebar]] and [[expand-tabs-on-hover|Auto expand tabs on hover]].
- You can also switch layouts without Settings. Right-click an empty part of the top of the window and choose **Browser Layout** > **Vertical**. In the command bar (<kbd>⌘E</kbd>), type "vertical tabs" or "tabs on top".
