---
title: Presets
kind: setting
synonyms: presets, themes for helm, look presets, save my look, export settings, import settings, share my setup, colourful, classic, focus, dense, apple native, light and dark presets, switch look with dark mode, helm-presets json
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Presets
default: Helm
pref: helium.helm.look.presets | list | [] | Your saved presets
pref: helium.helm.look.preset_applied | dictionary | {} | The preset you applied last and the values it set, so Helm can show what you've changed since
pref: helium.helm.look.preset_light | dictionary | {} | The preset Helm applies when macOS switches to Light mode
pref: helium.helm.look.preset_dark | dictionary | {} | The preset Helm applies when macOS switches to Dark mode
pref: helium.helm.look.preset_commands | list | [] | Your first eight presets, each with its id, name and values, for the Preset keyboard commands. Opening Look once fills it in.
related: customize-helm, apple-native-style, light-and-dark
order: 0
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/keyboard/every-command-sets-import.patch
source: patches/helm/settings/one-page-per-topic.patch
---

A preset changes many look settings at once. Pick a built-in one, or save your own look and share it as a file. Presets are at the top of **Look**.

## Try a preset on

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Presets**, click a preset. Helm puts it on the window straight away, so you can see it.
3. Tick or untick the groups it changes: **Colour**, **Layout**, **Motion** and **Keyboard shortcuts**. The window follows as you tick.
4. Click **Keep** to keep it, with **Undo** for 10 seconds. Click **Revert**, or press <kbd>esc</kbd>, to put your old look back.

## The built-in presets

| Preset | What it's like |
|---|---|
| **Helm** | Helm's defaults: Graphite, the toolbar in the sidebar, full motion |
| **Colourful** | Like Arc: Ocean blue, richer tint, roomier rows and bouncy motion |
| **Classic** | Like Safari: grey, the toolbar above the page, quiet motion and the macOS focus ring |
| **Focus** | More page: no favourites or New Tab row, and the hidden sidebar peeks in from the edge |
| **Dense** | Compact rows, close buttons always shown, no animation |
| **Apple native** | Like a built-in Mac app. See [[apple-native-style]]. |

## Save, rename and share your own

- **Save current look** adds your current settings as a preset. Click its name to rename it, or **Delete** to remove it.
- **Export…** saves your presets as a file, and **Import…** reads one back. The file is JSON in the `helm-presets` format, version 1.

## When you change something after applying a preset

**Changed since** and the preset's name lists each setting you've changed, with **Restore** next to each one. **Restore all** puts all of the preset's values back. **Update preset** saves your changes into it instead.

## A preset for light and one for dark

Under **In Light mode** and **In Dark mode**, pick a preset for each. Helm applies it whenever macOS switches between light and dark.

## Good to know

- Give a preset a keyboard shortcut in **Keyboard & commands** > **Shortcuts**: each of your first eight presets is listed as **Preset:** and its name. You can also run one by name from the command bar (<kbd>⌘E</kbd>). See [[change-keyboard-shortcuts]].
- **Reset**, at the bottom of **Look**, puts Helm's defaults back. See [[customize-helm]].
