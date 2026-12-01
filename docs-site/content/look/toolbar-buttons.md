---
title: Toolbar buttons
synonyms: customize toolbar, customise toolbar, rearrange toolbar, reorder toolbar buttons, add button to toolbar, remove toolbar button, hide toolbar buttons, show forward button, reload button, home button, share button, hide back button, hide extensions button, hide profile button, hide menu button, restore default toolbar, toolbar editor
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Toolbar > Customize Toolbar…
default: Helm's default buttons
pref: helium.helm.look.toolbar_order | list | [] | The toolbar's buttons in order, by name (back, forward, reload, home, split, address, share, new_tab, ai_mode, extensions, pinned, media, avatar, menu). Empty means the default order.
pref: helium.browser.show_back_button | boolean | true | Back
pref: browser.show_forward_button | boolean | true | Forward
pref: helium.browser.show_reload_button | boolean | true | Reload
pref: browser.show_home_button | boolean | false | Home
pref: helium.helm.look.share_button | boolean | false | Share
pref: helium.browser.show_dynamic_new_tab_button | boolean | true | New tab
pref: helium.helm.look.ai_mode_button | boolean | true | AI mode
pref: helium.browser.show_extensions_button | boolean | true | Extensions
pref: helium.browser.show_media_button | boolean | true | Media controls
pref: helium.browser.show_avatar_button | boolean | true | Profile
pref: helium.browser.show_menu_button | boolean | true | Menu
pref: helium.helm.look.bars | dictionary | {} | Used by the coming toolbar editor: each bar's items in order
pref: helium.helm.look.bar_labels | dictionary | {} | Used by the coming toolbar editor: icon, or icon and name, for each item
pref: helium.helm.look.sidebar_sections | list | [] | Used by the coming toolbar editor: the sidebar's sections in order
related: home-button, share-a-page, customize-helm, compact-sidebar
order: 12
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/look/council-colour.patch
source: chrome/browser/ui/browser_ui_prefs.cc:185
source: patches/helm/memory/ai-mode-button-pref.patch
source: patches/helm/settings/bars-prefs.patch
---

Choose which buttons the toolbar shows and in what order, in the toolbar editor.

## Steps

1. Choose **View** > **Customize Toolbar…**, or right-click the toolbar and pick it there. Or go to **Settings** > **Toolbar & address** and click **Customize Toolbar…**. The editor opens as a sheet.
2. Turn each button on or off: **Back**, **Forward**, **Reload**, **Home**, **Share**, **New tab**, **AI mode**, **Extensions**, **Media controls**, **Profile** and **Menu**.
3. To reorder, drag a button to its new place, or select it and press <kbd>⌥↑</kbd> or <kbd>⌥↓</kbd>.
4. To start over, click **Restore default toolbar**.

## Good to know

- The address field, split view and pinned extensions can move but always show.
- **Media controls** only appears while something is playing.
- **Profile** stays hidden while you have only one profile, until you change its switch.
- With **Menu** hidden, everything in it is still in the menu bar and on right-click.
- **Share** opens the macOS share menu. See [[share-a-page]].
- **AI mode** is listed for an AI mode button that isn't in the toolbar yet. Until it is, turn AI mode on from the command bar. See [[ai-mode]].
