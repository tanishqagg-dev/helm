---
title: Address bar options
synonyms: fluid ring, glowing address bar, rainbow border, address bar glow, center the address bar, centered url bar, centre address bar, address bar in the middle, loading bar, progress bar, page loading indicator, loading line, hide loading progress, omnibox options, url bar settings, make the address bar smaller
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Centered address bar
default: Centered address bar off, loading progress on
pref: helium.browser.centered_location_bar | boolean | false | true makes the address bar narrower and puts it in the middle of the toolbar
pref: helium.browser.show_progress_bar | boolean | true | true shows page loading progress in the address bar
related: address-bar-url, compact-sidebar, compact-layout, page-zoom, address-bar-style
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

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, turn on **Centered address bar**.

The address bar gets narrower and sits in the middle of the toolbar.

## Hide the loading progress

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, turn off **Show loading progress in the address bar**.

## Good to know

- The thin coloured line around the address bar is Helm's fluid ring. It stays still until you hover, turns slowly while you point at it, and blooms when you click in and type. It has no setting.
- **Centered address bar** is hidden in the [[compact-layout|Compact]] layout, which already uses a short address bar.
- To show only the site name in the address bar, or always the whole address, see [[address-bar-url]].
- To put the address bar inside the tab sidebar, see [[compact-sidebar]].
