---
title: Compact sidebar
synonyms: toolbar in the sidebar, address bar in sidebar, toolbar in sidebar, arc style sidebar, hide toolbar row, full height pages, no top bar, url bar in the sidebar, make the address bar smaller, more room for pages, normal sidebar, turn off compact sidebar
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Toolbar in the sidebar
default: On
helm: Only in Helm, and on by default, like Arc. Helium and Chrome always keep the toolbar in a row across the top.
pref: helium.helm.look.compact | boolean | true | true moves the toolbar and address bar into the top of the tab sidebar
related: vertical-tabs, collapse-sidebar, frameless-mode, bookmarks-bar, address-bar-options
order: 5
source: patches/helm/look/compact-sidebar.patch
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:44
source: chrome/browser/ui/browser_ui_prefs.cc:158
source: chrome/browser/ui/helium/helium_layout_state_controller.cc
source: chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc
source: chrome/browser/ui/views/omnibox/omnibox_popup_view_views.cc
source: patches/helm/command/card-flies-in-and-arc-order.patch
source: patches/helm/look/council-look-prefs.patch
source: patches/helm/omnibox/compact-pill-shows-site.patch
---

The address bar and toolbar buttons sit at the top of the tab sidebar, so pages use the full height of the window. It's on by default and works with vertical tabs only.

[[figure:layout-compact-sidebar]]

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Make Helm yours**, turn **Toolbar in the sidebar** on or off. It only applies with the **Vertical** layout.

The same switch is under **Layout** as **Compact sidebar**.

## What changes

- The top of the sidebar gets two rows. The first holds the toolbar buttons, after the window's close, minimise and zoom buttons when the sidebar is on the left. The second holds the address bar, as wide as the sidebar.
- The page starts at the top of the window, with the same small gap above it as beside it.
- Address suggestions open at least 560 pixels wide, so they stay readable in a narrow sidebar.

## Good to know

- It only applies with the sidebar on the left. With the sidebar on the right, the toolbar stays across the top. See [[vertical-tabs-on-right]].
- At rest, the address bar shows only the site, such as `en.wikipedia.org`, because the sidebar is narrow. Click it to see the full address. With **Always Show Full URLs** on, or on a page with a certificate error, it shows the full address.
- Collapse the sidebar and the toolbar goes back to a normal row across the top. Expand it and the toolbar moves back in. See [[collapse-sidebar]].
- The bookmarks bar is hidden while the compact sidebar is showing. See [[bookmarks-bar]].
- While [[frameless-mode|Frameless mode]] is on, the compact sidebar is off. It comes back when you turn Frameless mode off.
- You can also switch it from the command bar (<kbd>⌘E</kbd>): type "compact sidebar", or "normal sidebar" to turn it off. The new tab page's **Customize** panel has the same switch.
