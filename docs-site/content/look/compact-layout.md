---
title: Tabs and address in one row
synonyms: compact layout, compact, one row, single row toolbar, tabs and address bar in one line, safari compact tabs, small toolbar, thin toolbar, smaller address bar, save vertical space, slim browser, make the address bar smaller
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs > Tabs and address in one row
default: Not selected. Helm starts with tabs in the sidebar.
pref: helium.browser.layout | integer | 2 | 0 = On top (Classic), 1 = Tabs and address in one row (Compact), 2 = In the sidebar (Vertical), 3 = Top when needed (Dynamic)
related: browser-layouts, compact-sidebar, address-bar-options, classic-layout
order: 4
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.ts
source: chrome/browser/ui/views/frame/browser_view.cc:1643
source: chrome/browser/ui/views/toolbar/toolbar_view.cc
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Tabs and the toolbar share one row at the top of the window. The toolbar and a shorter address bar are on the left, and your tabs fill the rest of the row.

[[figure:layout-compact]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **Tabs and address in one row**.

## Good to know

- The address bar is at most 350 pixels wide in this layout, so long addresses are cut short.
- Helm called this layout **Compact** before. **Compact** now only means the tightest tab rows (**Density**). See [[tab-density]].
- **Centered address bar** is hidden while this layout is picked.
- With many tabs open, each tab gets narrow. For room without narrow tabs, try [[vertical-tabs]] with the [[compact-sidebar]].
