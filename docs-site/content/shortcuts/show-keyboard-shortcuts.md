---
title: See all your keyboard shortcuts
synonyms: cheat sheet, shortcut cheat sheet, show shortcuts, list my shortcuts, keyboard shortcuts overlay, command slash, cmd slash, which keys do what, shortcut reference, help keyboard shortcuts
origin: helm
status: shipped
menu: Help > Keyboard Shortcuts
default: ⌘/
helm: Chrome has no list of your keys in the browser. Vivaldi's is in Settings only.
related: keyboard-shortcuts, change-keyboard-shortcuts, extension-shortcuts, single-key-shortcuts
order: 2
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: chrome/browser/ui/views/helm/helm_keys.cc
source: chrome/browser/ui/cocoa/main_menu_builder.mm
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm
---

Press <kbd>⌘/</kbd>, or choose **Help** > **Keyboard Shortcuts**, to see every key you have now in one window, by area: tabs, windows, pages, find and zoom, bookmarks, Spaces, panels, chains and presets, Helm, focus, developer tools and extensions.

## Use it

- Type in **Search shortcuts** to filter by command, area or key, such as `tab`, `⌘⇧` or `space`.
- **Changed** marks commands whose keys you set yourself.
- Single keys and two-step keys that start with one read **(off)** while **Single-key shortcuts** is off.
- **Change shortcuts** opens **Settings** > **Keyboard & commands** > **Shortcuts**. **Done**, <kbd>esc</kbd> or <kbd>⌘/</kbd> again closes it.

## Good to know

- Only commands that have keys are listed. To give a command keys, see [[change-keyboard-shortcuts]].
- <kbd>⌘/</kbd> goes to the page first, because many web apps use it for their own list of keys. If a page uses it, choose **Help** > **Keyboard Shortcuts** instead, or give the command other keys.
- It's a command like any other: **Show keyboard shortcuts** in Settings and in the command bar.
