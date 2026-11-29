---
title: Controls and selection colour
kind: setting
synonyms: selection colour, focus ring colour, macos accent colour, system accent, highlight colour, checkbox colour
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Controls and selection
default: Your colour
pref: helium.helm.look.accent | integer | 0 | 0 = your colour, 1 = the macOS accent colour
related: accent-colour, apple-native-style, customize-helm
order: 22
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Chooses the colour of selected rows, focus rings and controls: **Your colour** (the accent you picked) or the **macOS accent** set in System Settings.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Controls and selection**, pick **Your colour** or **macOS accent**.

## Good to know

- With **macOS accent**, the selected tab takes the accent colour while the window is in front, and turns neutral when it isn't.
- The window and sidebar keep your accent either way. See [[accent-colour]].
