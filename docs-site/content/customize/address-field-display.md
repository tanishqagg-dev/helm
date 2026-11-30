---
title: Address field: site or full address
kind: setting
synonyms: address field, show full url, show site only, full address on hover, url display, show path, domain only
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field
default: Site
pref: helium.helm.look.address_display | integer | 0 | 0 = Site, 1 = Full address, 2 = Full on hover
related: address-bar-url, compact-sidebar, customize-helm
order: 21
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
---

Chooses what the address field shows when you're not typing in it: the **Site**, the **Full address**, or the full address **on hover**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address field**, pick **Site**, **Full address** or **Full on hover**.

## Good to know

- With **Site**, Helm's own pages show their name, such as "Settings – Sidebar & tabs" or "History", until you click in.
- Clicking in the field always shows the full address.
- Chromium's own options for the address are on [[address-bar-url]].
