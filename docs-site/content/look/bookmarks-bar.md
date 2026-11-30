---
title: Bookmarks bar
synonyms: bookmark icons only, hide bookmark names, show bookmarks bar, hide bookmarks bar, favorites bar, favourites bar, bookmark toolbar, always show bookmarks, bookmarks bar disappeared, bookmarks bar only on new tab, cmd shift b
origin: chromium
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Bookmarks bar
default: Only show on New Tab page
pref: bookmark_bar.visibility_state | integer | 1 | 0 = Always, 1 = New tab page, 2 = Never
related: tab-groups, compact-sidebar, new-tab-page
order: 14
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:124
source: chrome/browser/resources/settings/appearance_page/appearance_page.ts
source: components/bookmarks/browser/bookmark_utils.cc:458
source: components/bookmarks/common/bookmark_bar_visibility_state.h:15
source: components/search/ntp_features.cc:333
source: chrome/browser/ui/cocoa/main_menu_builder.mm:298
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:54
source: patches/helm/ui/council-ntp-bookmark-bar.patch
pref: helium.helm.bookmarks.icons_only | boolean | false | true shows bookmarks as icons without names
source: patches/helm/settings/home-button-and-frameless-pins.patch
source: patches/helm/look/experience-preset-format.patch
---

The bookmarks bar is a row of your bookmarks under the toolbar. You choose whether it shows on every page, only on the new tab page, or never.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Bookmarks bar**, next to **Bookmarks bar**, pick **Always**, **New tab page** or **Never**.
3. **Tab groups in the bookmarks bar** shows your groups there too, and **Icons only** drops the bookmarks' names. Both hide while the bar is set to **Never**.

## Good to know

- With **Icons only**, a bookmark's name still shows when you point at it, and folders keep their names.
- With vertical tabs, the bar shows only if you turn it on. It doesn't appear on its own above the new tab page, because the sidebar already holds your favourites.
- <kbd>⌘⇧B</kbd>, or **View** > **Always Show Bookmarks Bar** in the menu bar, turns "always show" on and off.
- The bar is hidden while the [[compact-sidebar]] is showing.
- Saved tab groups can show in the bar too. See [[tab-groups]].
