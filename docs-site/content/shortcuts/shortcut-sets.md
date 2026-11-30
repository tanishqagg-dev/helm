---
title: Shortcut sets (Chrome, Safari, Arc)
kind: setting
synonyms: shortcut set, keyboard like safari, keyboard like chrome, keyboard like arc, safari shortcuts, arc shortcuts, chrome shortcuts, export shortcuts, import shortcuts, share my shortcuts, helm-shortcuts json, keymap preset
origin: helm
status: shipped
path: helm://settings/keyboard/shortcuts
menu: Settings > Keyboard & commands > Shortcuts > Shortcut set
default: Helm
pref: helium.browser.custom_accelerators | dictionary | {} | The shortcuts you changed; a set is a ready-made version of this
related: change-keyboard-shortcuts, keyboard-shortcuts, presets
order: 3
source: patches/helm/keyboard/every-command-sets-import.patch
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
---

Switch Helm's shortcuts to match the browser your fingers know: **Helm**, **Chrome**, **Safari** or **Arc**. Then export your shortcuts to a file, or import someone else's.

## Pick a set

1. Press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**.
2. At the top, open **Shortcut set** and pick one. Helm lists what it will change.
3. Confirm. Changed your mind? Click **Undo** within 10 seconds.

## What each set changes

| Set | Changes from Helm's |
|---|---|
| **Helm** | Helm's own shortcuts, with <kbd>⌘E</kbd> for the command bar |
| **Chrome** | <kbd>⌘E</kbd> no longer opens the command bar, as in Chrome |
| **Safari** | <kbd>⇧⌘R</kbd> opens Reading mode instead of a hard reload. (<kbd>⇧⌘\</kbd> already shows all your tabs in every set.) |
| **Arc** | <kbd>⌘D</kbd> pins or unpins the tab instead of bookmarking it |

Once you change any shortcut yourself, the set reads **Custom**.

## Export and import

- **Export…** saves your shortcuts as `Helm shortcuts.json`. The file uses the `helm-shortcuts` format, version 1, with the set's name and your changes.
- **Import…** reads a file back. It replaces your current shortcuts, and offers **Undo**.

## Good to know

- Presets can change your shortcuts too, if you tick **Keyboard shortcuts** when applying one. See [[presets]].
