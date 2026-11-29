---
title: Address field: site or full address
kind: setting
synonyms: address field, show full url, show site only, full address on hover, url display, show path, domain only
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Address field
default: Site
pref: helium.helm.look.address_display | integer | 0 | 0 = Site, 1 = Full address, 2 = Full on hover
related: address-bar-url, compact-sidebar, customize-helm
order: 21
source: patches/helm/look/track3-prefs.patch
---

Chooses what the address field shows when you're not typing in it: the **Site**, the **Full address**, or the full address **on hover**.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Address field**, pick **Site**, **Full address** or **Full on hover**.

| Choice | When you're not typing |
|---|---|
| **Site** (default) | Just the site, like `en.wikipedia.org` |
| **Full address** | The whole address |
| **Full on hover** | The site, and the whole address while you point at it |

## Good to know

- Clicking in the field always shows the full address.
- Chromium's own options for the address are on [[address-bar-url]].
