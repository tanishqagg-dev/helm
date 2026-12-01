---
title: Address field in the active tab
kind: setting
synonyms: address in tab, url in the tab, safari compact tab bar, compact tab bar, address bar inside tab, one row tabs and address
origin: helm
status: coming-soon
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field > Address field in the active tab
default: Off
pref: helium.helm.look.address_in_tab | boolean | false | true shows the address inside the current tab, with the Compact layout
related: compact-layout, address-field-display, presets
order: 22
source: patches/helm/look/address-in-tab-setting.patch
---

Like Safari's compact tab bar: with the **Compact** layout, the tab you're on shows the site, and the tab itself is where you edit the address. The switch is in Settings, but the tab doesn't draw the address yet.

## What's planned

- In **Toolbar & address** > **Address field**, **Address field in the active tab** shows with the **Compact** layout.
- At rest, the current tab shows the site (`accounts.google.com`, without `www.`), whatever **Address field** is set to. Click it, or press <kbd>⌘L</kbd>, to edit the full address.
- **Always show full addresses** and pages with a certificate error still show the full address. Helm's own pages show their names.
- The **Safari** card turns it on. See [[presets]].
