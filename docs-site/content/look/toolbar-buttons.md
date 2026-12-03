---
title: Toolbar buttons
synonyms: customize toolbar, edit toolbar on the window, toolbar palette, pinned actions, ai mode button, customise toolbar, rearrange toolbar, reorder toolbar buttons, add button to toolbar, remove toolbar button, hide toolbar buttons, show forward button, reload button, home button, share button, hide back button, hide extensions button, hide profile button, hide menu button, restore default toolbar, toolbar editor
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Toolbar buttons > Customize Toolbar…
default: Helm's default buttons
pref: helium.helm.look.toolbar_order | list | [] | The toolbar's buttons in order, by name (back, forward, reload, home, split, address, share, new_tab, ai_mode, extensions, pinned, media, avatar, menu). Empty means the default order.
pref: helium.browser.show_vertical_tabs_collapse_button | boolean | true | Sidebar (the Collapse Tabs button)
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
pref: helium.browser.show_menu_button | boolean | true | Menu. The editor can move it but not remove it
pref: helium.helm.look.bars | dictionary | {} | Not used yet. For arranging more bars later: each bar's items in order
pref: helium.helm.look.bar_labels | dictionary | {} | Not used yet. Icon, or icon and name, for each item
pref: helium.helm.look.sidebar_sections | list | [] | Not used yet. The sidebar's sections in order
related: home-button, share-a-page, customize-helm, compact-sidebar, ai-features
order: 12
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/look/council-colour.patch
source: chrome/browser/ui/browser_ui_prefs.cc:185
source: patches/helm/memory/ai-mode-button-pref.patch
source: patches/helm/settings/bars-prefs.patch
source: patches/helm/ui/track7-toolbar-editor.patch
source: patches/helm/settings/toolbar-editor-in-settings.patch
---

Choose which buttons the toolbar shows and in what order. You arrange them on the window itself.

## Steps

1. Choose **View** > **Customize Toolbar…**, or right-click the toolbar and choose it there. It's also at the end of the sidebar row's **»** menu, and in **Settings** > **Toolbar & address**, next to **Toolbar buttons**.
2. The toolbar gets an outline, and a palette of items slides up at the foot of the window. With the [[compact-sidebar|toolbar in the sidebar]], the sidebar's first row gets the outline.
3. Drag an item along the toolbar to move it, or drag it off the toolbar to remove it.
4. To add an item, click it in the palette or drag it into the toolbar. Clicking an item that's already placed shows where it is. The palette shows 12 common items, and **Show All Items** adds **Split View**, **Media Controls** and **Pinned Actions**.
5. Click **Done**, or press <kbd>⏎</kbd>, to keep your changes. <kbd>esc</kbd> puts the toolbar back the way it was when you started.

## With the keyboard or a right-click

- <kbd>Tab</kbd> and the arrow keys select an item. <kbd>⌥</kbd> with an arrow key moves it, and <kbd>⌫</kbd> removes it. <kbd>⌘Z</kbd> undoes.
- Right-click an item for **Move Earlier**, **Move Later** and **Remove from Toolbar**, plus **Undo**, **Reset Toolbar** and **Done**.

## The items

**Sidebar** (the Collapse Tabs button), **Back**, **Forward**, **Reload**, **Home**, **Split View**, **Address Field**, **Share**, **New Tab**, **AI Mode**, **Extensions**, **Pinned Actions**, **Media Controls**, **Profile** and **Menu**. The palette says where each one shows, such as **In toolbar**, **While playing** or **Not in this layout**.

## Good to know

- **Address Field**, **Split View**, **Pinned Actions** and **Menu** can move but can't be removed.
- **Sidebar** can be removed but not moved. It shows with tabs in the sidebar, always first in the row (last with the sidebar on the right), and never goes into the **»** menu.
- Some items only show when they have something to do. **Media Controls** shows while something plays, **Pinned Actions** while you've pinned something, and **Split View** while you use split view.
- **Profile** stays hidden while you have only one profile.
- **Reset** in the palette, or **Reset Toolbar** on right-click, puts back Helm's default toolbar.
- **AI Mode** is the [[ai-mode]] button. It sits just before **Extensions**. While **AI features** is off in **Settings** > **System**, it's gone from the toolbar and the palette says **AI features are off**. See [[ai-features]].
- **Share** opens the macOS share menu. See [[share-a-page]].
