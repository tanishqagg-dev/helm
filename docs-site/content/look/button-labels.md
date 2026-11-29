---
title: Toolbar button labels
kind: setting
synonyms: button labels, toolbar text, show button names, icons and text, labels under icons, labels beside icons
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Toolbar > Button labels
default: Icons only
pref: helium.helm.look.button_labels | integer | 0 | 0 = Icons only, 1 = Beside, 2 = Under
related: toolbar-buttons
order: 13
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
source: patches/helm/look/council-colour.patch
---

Shows the name of each toolbar button beside its icon (Back, Forward, Reload, Home, Split, Share and New Tab), or keeps **Icons only**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Toolbar**, next to **Button labels**, pick **Icons only** or **Beside**.

## Good to know

- The menu and profile buttons keep their own text either way.
- **Under** shows in the list but isn't drawn yet.
