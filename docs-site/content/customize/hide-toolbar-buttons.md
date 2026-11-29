---
title: Hide toolbar buttons
kind: setting
synonyms: toolbar buttons, remove back button, hide forward button, hide reload button, hide extensions button, hide puzzle piece, hide profile button, hide menu button, three dots, minimal toolbar, clean toolbar, fewer buttons
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Toolbar buttons
default: Every button shown
helm: Helium has these switches but no place for them in Settings. Helm puts them under Make Helm yours.
pref: helium.browser.show_back_button | boolean | true | Back and forward
pref: helium.browser.show_reload_button | boolean | true | Reload
pref: helium.browser.show_extensions_button | boolean | true | Extensions
pref: helium.browser.show_media_button | boolean | true | Media controls
pref: helium.browser.show_avatar_button | boolean | true | Profile
pref: helium.browser.show_menu_button | boolean | true | Menu
related: toolbar-buttons, home-button, customize-helm, compact-sidebar
order: 5
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/ui/browser_ui_prefs.cc:185
source: patches/helm/look/council-colour.patch
---

Hide the toolbar buttons you don't use. The address bar always stays.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours** > **Toolbar buttons**, turn off any of **Back and forward**, **Reload**, **Extensions**, **Media controls**, **Profile** and **Menu**.

## Good to know

- **Media controls** only appears while something is playing.
- **Profile** stays hidden while you have only one profile, until you change its switch. After that, it follows the switch.
- With **Menu** hidden, everything in it is still in the menu bar and on right-click.
- With **Back and forward** hidden, use <kbd>⌘[</kbd> and <kbd>⌘]</kbd>.
- The home button and pinned extensions are set elsewhere. See [[toolbar-buttons]].
