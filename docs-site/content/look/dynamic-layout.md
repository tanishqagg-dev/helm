---
title: Top when needed (Dynamic layout)
synonyms: top when needed, dynamic layout, dynamic, hide tab bar with one tab, tabs below address bar, tabs under toolbar, auto hide tabs, single tab no tab bar, firefox tabs below, toolbar on top
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Tabs > Top when needed
default: Not selected. Helm starts with tabs in the sidebar.
pref: helium.browser.layout | integer | 2 | 0 = On top (Classic), 1 = Compact, 2 = In the sidebar (Vertical), 3 = Top when needed (Dynamic)
pref: helium.browser.show_dynamic_new_tab_button | boolean | true | true shows a new tab button in the toolbar in the Top when needed layout
related: browser-layouts, classic-layout, toolbar-buttons
order: 3
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.css
source: chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc:842
source: chrome/browser/ui/views/toolbar/toolbar_view.cc
source: chrome/browser/ui/browser_ui_prefs.cc:189
source: patches/helm/settings/one-control-per-setting.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

The toolbar and address bar sit at the top of the window, with tabs in a row under them. When only one tab is open, the tab row goes away and the page gets that space.

[[figure:layout-dynamic]]

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **Top when needed**.

## Good to know

- The tab row comes back as soon as you open a second tab.
- To switch without Settings, right-click an empty part of the top of the window and choose **Browser Layout** > **Top when needed**, or choose **Tabs on top when needed** in the command bar (<kbd>⌘E</kbd>).
- Helm used to call this layout **Dynamic**.
- The toolbar gets a new tab button in this layout, since the tab row isn't always there. Hide it in the toolbar editor. See [[toolbar-buttons]].
