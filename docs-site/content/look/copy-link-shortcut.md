---
title: Copy the page link with ⌘⇧C
synonyms: copy url shortcut, copy link shortcut, copy page address, cmd shift c, command shift c, copy current url, share link, inspect element shortcut, cmd shift c opens devtools
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Behavior > Enable quick page link copying with ⌘+Shift+C
default: On
pref: helium.settings.a11y.copy_page_url_shortcut | boolean | true | true makes ⌘⇧C copy the page's address; false makes it open Inspect element
related: keyboard-shortcuts, address-bar-url
order: 30
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:20
source: chrome/browser/ui/browser_ui_prefs.cc:224
source: chrome/browser/ui/browser_command_controller.cc
source: chrome/browser/global_keyboard_shortcuts_mac.mm
source: chrome/browser/ui/cocoa/main_menu_builder.mm:198
---

<kbd>⌘⇧C</kbd> copies the address of the page you're on, without clicking the address bar.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Behavior**, turn **Enable quick page link copying with ⌘+Shift+C** on or off.

## Good to know

- With it off, <kbd>⌘⇧C</kbd> opens the developer tools' element picker, as in Chrome. <kbd>⌘⌥C</kbd> always does that.
- **Edit** > **Copy URL** in the menu bar copies the address too.
