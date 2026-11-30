---
title: Work like… (presets)
kind: setting
synonyms: presets, work like, work like chrome, work like arc, work like safari, focus mode preset, make helm work like chrome, switch from arc, switch from safari, save my setup, export settings, import settings, before preset, undo preset, light and dark presets, helm-presets json
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Work like…
default: Helm
pref: helium.helm.look.presets | list | [] | Your saved presets
pref: helium.helm.look.preset_applied | dictionary | {} | The preset you applied last and the values it set, so Helm can show what you've changed since
pref: helium.helm.look.preset_light | dictionary | {} | The preset Helm applies when macOS switches to Light mode
pref: helium.helm.look.preset_dark | dictionary | {} | The preset Helm applies when macOS switches to Dark mode
pref: helium.helm.look.preset_commands | list | [] | Your first eight presets, each with its id, name and values, for the Preset keyboard commands. Opening Look once fills it in.
related: customize-helm, change-keyboard-shortcuts, shortcut-sets, light-and-dark, move-from-chrome
order: 0
source: patches/helm/look/work-like-presets.patch
source: patches/helm/look/experience-preset-format.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
---

**Work like…** makes Helm behave like the browser you're used to, in one step: Helm, Chrome, Arc, Safari, Focus or Apple native. Each card changes how tabs, new tabs, the toolbar and the keyboard work, and you see the result before you keep it.

## Try a card

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Work like…**, click a card. The window changes at once, and Helm lists what your hands will do differently.
3. Tick or untick the groups to change. Only groups that would change show, each with a count: **Layout**, **New tabs and startup**, **Tabs**, **Address field and toolbar**, **Keyboard and menus**, **Look** and **Motion**.
4. Click **Keep**. Helm says "Now working like" and the name, with **Undo** for 10 seconds. Or click **Revert**, or press <kbd>esc</kbd>, to put everything back.

## The cards

| Card | What changes |
|---|---|
| **Helm** | Sidebar with the toolbar inside, search card, Helm shortcuts. <kbd>⌘T</kbd> opens a search card, tabs live in the sidebar with favourites on top, and <kbd>⌘E</kbd> finds any tab or command. |
| **Chrome** | Top tabs, new tab page, Chrome shortcuts. <kbd>⌘T</kbd> opens a new tab page, tabs move to the top, closing a tab selects the one to its right, and <kbd>⌘E</kbd> is free (the command bar is off). |
| **Arc** | Sidebar with favourites, search card, Arc shortcuts. New tabs go to the top of the sidebar, <kbd>⌃Tab</kbd> goes to the tab you used last, <kbd>⌘D</kbd> pins the tab, and links to other sites from pinned tabs open in a preview. |
| **Safari** | One row of tabs, Liquid Glass, Safari shortcuts. <kbd>⌘T</kbd> opens your start page with your shortcuts, tabs and the address field share one row, <kbd>⇧⌘\</kbd> shows all your tabs, and Share sits in the toolbar. |
| **Focus** | Only the page: the sidebar and toolbar hide until you need them. <kbd>⌘T</kbd> opens a page with only a search field, and nothing moves on screen. |
| **Apple native** | The Mac's material, accent, symbols and menu wording. Liquid Glass (System material before macOS 26), your Mac's accent colour, SF Symbols, Mac menu wording and a Share button. Your layout, tabs and shortcuts stay. See [[apple-native-style]]. |

Each card also says what Helm doesn't have yet: Chrome's side panel for the reading list, bookmarks and history; Arc's Spaces and Little Arc; Safari's exact compact tab bar and tab overview.

## Good to know

- **Arc** offers one more box, unticked: **Archive tabs you haven't used for 12 hours, counting from now**. It only applies when you click **Keep**, and the 12 hours start then. See [[archive-unused-tabs]].
- If you've set your own shortcuts, **Keyboard and menus** starts unticked and says how many you have. Ticking it only replaces the commands the card sets.
- Closing Settings, or quitting Helm, in the middle of a try also puts everything back.
- **Keep** saves what the card replaced as a preset called **Before** and the card's name, so you can go back any time.
- A card never changes your bookmarks, history, extensions, logins, site data, page filters, search engine, home page address, startup pages, light or dark mode, or app icon.

## Your own presets

- **Save current look** adds your current settings as a preset. Click its name to rename it, or **Delete** to remove it. Presets you saved before stay.
- **Export…** saves your presets as a file, and **Import…** reads one back. The file is JSON in the `helm-presets` format, version 1.
- Settings changed since you kept a preset are listed under **Changed since** with **Restore** for each, or **Restore all**. **Update preset** saves your changes into it.
- Under **In Light mode** and **In Dark mode**, pick a preset for each. Helm applies it whenever macOS switches.
- Each of your first eight presets, including **Before** ones, can have a keyboard shortcut (**Keyboard & commands** > **Shortcuts**, listed as **Preset:** and its name) and runs from the command bar (<kbd>⌘E</kbd>). See [[change-keyboard-shortcuts]].
