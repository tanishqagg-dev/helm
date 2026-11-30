---
title: Apple native look
kind: setting
synonyms: apple native, mac native, look like a mac app, native mac style, system look, sf symbols, macos style, style
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look
default: Off
pref: helium.helm.look.style | integer | 0 | 0 = Helm, 1 = Apple native. No longer has a row in Settings.
related: presets, sidebar-material, controls-accent, icons, mac-menu-wording, customize-helm
order: 1
source: patches/helm/look/work-like-presets.patch
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Helm no longer has a one-step Apple native look: there's no **Style** row, and the Apple native preset is gone. You can still set each piece of it yourself.

## Set it piece by piece

| Setting | Pick | Page |
|---|---|---|
| **Look** > **Material** > **Sidebar material** | System material | [[sidebar-material]] |
| **Look** > **Colour** > **Controls and selection** | macOS accent | [[controls-accent]] |
| **Look** > **Shape** > **Icons** | SF Symbols | [[icons]] |
| **Sidebar & tabs** > **Tab rows** > **Density** | System | [[tab-density]] |
| **Motion** > **Motion character** | System | [[motion-character]] |
| **Toolbar & address** > **Address field** > **Address ring** | System | [[address-ring]] |
| **Keyboard & commands** > **Menus** > **Mac menu wording** | On | [[mac-menu-wording]] |
| The toolbar editor | Turn on **Share** | [[toolbar-buttons]] |

## Good to know

- To keep the combination, save it as your own preset with **Save current look**. See [[presets]].
