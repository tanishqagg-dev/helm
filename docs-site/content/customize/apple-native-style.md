---
title: Apple native style
kind: setting
synonyms: apple native, mac native, look like a mac app, look like safari, native mac style, system look, sf symbols, macos style, style
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Style
default: Helm
pref: helium.helm.look.style | integer | 0 | 0 = Helm, 1 = Apple native
related: presets, sidebar-material, controls-accent, icons, mac-menu-wording, customize-helm
order: 1
source: patches/helm/look/apple-native-presets-toolbar.patch
---

The **Style** row switches Helm between its own look and **Apple native**, which makes Helm look and behave like a built-in Mac app in one step.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Style**, click **Helm** or **Apple native**.

## What Apple native changes

| Setting | Becomes |
|---|---|
| [[sidebar-material]] | System material, with the window's native materials on |
| [[controls-accent]] | The macOS accent colour |
| [[icons]] | SF Symbols |
| [[tab-density]] and [[motion-character]] | System |
| Toolbar | A Share button is added. See [[toolbar-buttons]]. |
| [[mac-menu-wording]] | On |
| [[ui-size]] and [[tab-titles]] | 100%, 1 line |
| [[address-ring]] | System |
| [[effects]] | The press flash and the ring's settle are off |
| New tab page | **Automatic** background becomes **Plain** |

## Good to know

- Every setting it changes stays editable. Change one and the row says **Apple native (modified)**.
- There's also an **Apple native** preset with the same values. See [[presets]].
