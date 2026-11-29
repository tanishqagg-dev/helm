---
title: Apple native look
kind: setting
synonyms: apple native, mac native, look like a mac app, look like safari, native mac style, system look, sf symbols, macos style, style
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Presets > Apple native
default: Off
pref: helium.helm.look.style | integer | 0 | 0 = Helm, 1 = Apple native. Set by the Apple native preset.
related: presets, sidebar-material, controls-accent, icons, mac-menu-wording, customize-helm
order: 1
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/settings/one-page-per-topic.patch
---

The **Apple native** preset makes Helm look and behave like a built-in Mac app in one step.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Presets**, click **Apple native**, then **Keep**.

## What it changes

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

- There's no separate **Style** row any more. Apple native is a preset, and every setting it changes stays editable. See [[presets]].
