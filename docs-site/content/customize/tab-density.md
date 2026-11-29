---
title: Tab row height
kind: setting
synonyms: density, tab height, row height, compact tabs, spacious tabs, bigger tabs, smaller tabs, tighter sidebar, more tabs on screen
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Density
default: Standard
pref: helium.helm.look.density | integer | 1 | 0 = Compact, 1 = Standard, 2 = Spacious, 3 = System
related: interface-density, vertical-tabs, customize-helm
order: 7
source: patches/helm/look/council-look-prefs.patch
source: patches/helm/ui/council-address-ring.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Sets how tall the tab rows in the sidebar are: **Compact**, **Standard** or **Spacious**. Compact fits more tabs on screen.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Density**, click **Compact**, **Standard**, **Spacious** or **System**. **System** follows the sidebar icon size set in macOS (System Settings > Appearance).

## Good to know

- This is separate from **Interface density** in **System**, which sizes the whole toolbar and tabs. See [[interface-density]].
