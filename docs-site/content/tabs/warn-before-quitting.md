---
title: Warn before quitting
synonyms: hold cmd q to quit, command q warning, accidental quit, confirm quit, quit confirmation, stop accidentally closing helm, turn off hold to quit, quit immediately
origin: chromium
status: shipped
path: helm://settings/system
menu: Settings > System > Show warning before quitting with ⌘Q
default: On. You hold ⌘Q to quit.
pref: browser.confirm_to_quit | boolean | true | true asks you to hold ⌘Q before Helm quits | local
related: pinned-tabs, keyboard-shortcuts
order: 20
source: chrome/browser/resources/settings/system_page/system_page.html.ts:60
source: chrome/browser/ui/cocoa/confirm_quit.cc:18
source: chrome/browser/ui/cocoa/confirm_quit_panel_controller.mm:250
source: patches/helium/macos/move-macos-settings.patch
---

Pressing <kbd>⌘Q</kbd> shows "Hold ⌘Q to Quit" instead of closing Helm right away. Keep holding the keys, or press them twice quickly, and Helm quits.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **System**.
3. Turn **Show warning before quitting with ⌘Q** on or off.

## Good to know

- The setting applies to every profile on this Mac.
- Helm has no separate warning for closing a window with many tabs.
