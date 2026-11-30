---
title: Apple native look
kind: setting
synonyms: apple native, mac native, look like a mac app, native mac style, system look, sf symbols, macos style, style
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Work like… > Apple native
default: Off
pref: helium.helm.look.style | integer | 0 | 0 = Helm, 1 = Apple native. Set by the Apple native card.
related: presets, sidebar-material, controls-accent, icons, mac-menu-wording, customize-helm
order: 1
source: patches/helm/look/work-like-presets.patch
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
---

The **Apple native** card makes Helm look like a built-in Mac app in one step. It changes the look only: your layout, tabs and shortcuts stay as they are.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Work like…**, click **Apple native**, then **Keep**.

## What it changes

| Setting | Becomes |
|---|---|
| [[sidebar-material]] | Liquid Glass (System material before macOS 26) |
| [[controls-accent]] | Your Mac's accent colour |
| [[icons]] | SF Symbols |
| [[tab-density]] and [[motion-character]] | System |
| [[mac-menu-wording]] | On |
| Toolbar | A Share button is added. See [[toolbar-buttons]]. |
| [[address-ring]] | System |
| [[effects]] | The press flash and the ring's settle are off |

## Good to know

- Every setting it changes stays editable. You can also set them one by one in **Look**, **Sidebar & tabs**, **Motion** and **Keyboard & commands**.
- **Undo** and the **Before Apple native** preset take you back. See [[presets]].
