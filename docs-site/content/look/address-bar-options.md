---
title: Address bar options
synonyms: fluid ring, address bar ring, address bar glow, center the address bar, centered url bar, centre address bar, address bar in the middle, loading bar, progress bar, page loading indicator, loading line, hide loading progress, omnibox options, url bar settings, make the address bar smaller
origin: helium
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field > Centre the address field
default: Centered address bar off, loading progress on
pref: helium.browser.centered_location_bar | boolean | false | true makes the address bar narrower and puts it in the middle of the toolbar
pref: helium.browser.show_progress_bar | boolean | true | true shows page loading progress in the address bar
related: address-bar-url, compact-sidebar, compact-layout, page-zoom
order: 7
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:62
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:70
source: chrome/browser/ui/browser_ui_prefs.cc:145
source: chrome/browser/ui/browser_ui_prefs.cc:149
source: chrome/browser/ui/views/toolbar/toolbar_view.cc
source: chrome/browser/ui/views/location_bar/location_bar_progress_view.cc:112
source: patches/helm/ui/fluid-ring.patch
---

Two switches change how the address bar looks. One puts it in the middle of the toolbar. The other shows loading progress in it while a page loads.

## Center the address bar

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, turn on **Centre the address field**. It shows when tabs aren't in the sidebar.

The address bar gets narrower and sits in the middle of the toolbar.

## Hide the loading progress

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Toolbar**, turn off **Loading bar**.

## Good to know

- When you click in the address bar, a ring in your accent colour appears around it. Choose how it looks with **Address ring**. See [[address-ring]].
- **Centered address bar** is hidden in the [[compact-layout|Compact]] layout, which already uses a short address bar.
- To show only the site name in the address bar, or always the whole address, see [[address-bar-url]].
- To put the address bar inside the tab sidebar, see [[compact-sidebar]].
