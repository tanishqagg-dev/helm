---
title: Address field in the active tab
kind: setting
synonyms: address in tab, url in the tab, safari compact tab bar, compact tab bar, address bar inside tab, one row tabs and address
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field > Address field in the active tab
default: Off
pref: helium.helm.look.address_in_tab | boolean | false | true shows the address inside the current tab, with tabs and address in one row
related: compact-layout, address-field-display, presets
order: 22
source: patches/helm/look/address-in-tab-setting.patch
source: patches/helm/ui/track6-address-in-tab.patch
source: patches/helm/omnibox/full-address-while-editing.patch
---

Like Safari's compact tab bar: with **Tabs and address in one row**, the tab you're on holds the address field. At rest it shows the site; click it to edit the full address.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, turn on **Address field in the active tab**. It shows when **Tabs** is set to **Tabs and address in one row** in **Sidebar & tabs**. See [[compact-layout]].

## How it works

- At rest, the current tab shows the site (`accounts.google.com`, without `www.`), with the lock or "Not secure" and any permission icons, in place of the tab's title. This holds whatever **Address field** is set to.
- Click the tab, or press <kbd>⌘L</kbd>, and the field widens over its neighbours with the full address selected, ready to edit. It narrows back when you leave it.
- Dragging the tab, its right-click menu, middle-click and its close button work as on any tab.
- The tab you're on stays wide enough for the site to fit; the other tabs shrink.

## Good to know

- **Full address** in [[address-field-display|Address field]], and pages with a certificate error, show the full address. Helm's own pages show their names.
- The **Safari** card turns this on. See [[presets]].
