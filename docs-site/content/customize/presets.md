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
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/tabs/presets-turn-spaces-off.patch
source: patches/helm/settings/one-control-per-setting.patch
source: patches/helm/settings/bars-prefs.patch
---

**Work like…** makes Helm behave like the browser you're used to, in one step: Helm, Chrome, Arc, Safari or Focus. Each card changes how tabs, new tabs, the toolbar and the keyboard work, and you see the result before you keep it. **Looks**, under it, holds **Apple native** and the looks you save.

Each card's drawing shows its window: a sidebar (Helm and Arc, with Arc's space dots), a row of tabs over the toolbar (Chrome), tabs and the address field in one row (Safari), or only the page (Focus). The card in use says **In use** under its name, or **In use, changed** once you've changed something since.

## Try a card

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Work like…** or **Looks**, click a card to try it. Every window in this profile changes at once. Right under the cards, Helm says **Trying** and the name, with **Revert** and **Keep**, and lists what your hands will do differently.
3. Tick or untick the groups to change. Only groups that would change show, each with a count: **Layout**, **New tabs and startup**, **Tabs**, **Address field and toolbar**, **Bars**, **Keyboard and menus**, **Look** and **Motion**.
4. Click **Keep**. Helm says "Now working like" and the name, with **Undo** for 10 seconds. Or click **Revert**, or press <kbd>esc</kbd>, to put everything back.

## The cards

| Card | What changes |
|---|---|
| **Helm** | Sidebar with the toolbar inside, new tab page, Helm shortcuts. <kbd>⌘T</kbd> opens a new tab page, tabs live in the sidebar with favourites on top, and <kbd>⌘E</kbd> finds any tab or command. |
| **Chrome** | Top tabs, new tab page, Chrome shortcuts. <kbd>⌘T</kbd> opens a new tab page, tabs move to the top, closing a tab selects the one to its right, and <kbd>⌘E</kbd> is free (the command bar is off). |
| **Arc** | Sidebar with favourites, search card, Arc shortcuts. <kbd>⌘T</kbd> opens a search card, your folders become spaces (<kbd>⌃1</kbd> to <kbd>⌃9</kbd> switch between them), links from other apps open in a quick window, <kbd>⌘D</kbd> pins the tab, and links to other sites from pinned tabs open in a preview. See [[spaces]] and [[quick-window]]. |
| **Safari** | One row of tabs, Liquid Glass, Safari shortcuts. <kbd>⌘T</kbd> opens your start page with your Favourites, tabs and the address field share one row, <kbd>⇧⌘\</kbd> shows all your tabs, and Share sits in the toolbar. |
| **Focus** | Only the page: the sidebar and toolbar hide until you need them. <kbd>⌘T</kbd> opens a page with only a search field, and nothing moves on screen. |

Chrome and Safari also say what Helm doesn't match yet, such as Safari's exact compact tab bar.

### Looks

| Card | What changes |
|---|---|
| **Apple native** | The Mac's material, accent, symbols and menu wording. Liquid Glass (System material before macOS 26), your Mac's accent colour, SF Symbols, Mac menu wording and a Share button. Your layout, tabs and shortcuts stay. See [[apple-native-style]]. |
| Your saved looks | Whatever you saved, including the **Before** ones Helm saves when you keep a card. |


## Good to know

- **Arc** offers one more box, unticked: **Archive tabs you haven't used for 12 hours, counting from now**. It only applies when you click **Keep**, and the 12 hours start then. See [[archive-unused-tabs]].
- If you've set your own shortcuts, **Keyboard and menus** starts unticked and says how many you have. Ticking it only replaces the commands the card sets.
- **Helm**, **Chrome** and **Safari** turn off the Arc behaviours: spaces, the quick window, and previews from pinned tabs. So a card kept after **Arc** doesn't keep them.
- A try changes this profile's settings, so every window of the profile shows it, not only the one you're in. Other profiles don't change.
- Closing Settings, or quitting Helm, in the middle of a try also puts everything back.
- **Keep** saves what the card replaced as a preset called **Before** and the card's name, so you can go back any time.
- A card never changes your bookmarks, history, extensions, logins, site data, page filters, search engine, home page address, startup pages, light or dark mode, or app icon.

## Your own looks

- **Save current look** adds your current settings under **Looks**. Click its name to rename it, or **Delete** to remove it. Presets you saved before stay.
- **Export…** saves your presets as a file, and **Import…** reads one back. The file is JSON in the `helm-presets` format, version 1.
- Settings changed since you kept a preset are listed under **Changed since** with **Restore** for each, or **Restore all**. **Update preset** saves your changes into it.
- Under **In Light mode** and **In Dark mode**, pick a preset for each. Helm applies it whenever macOS switches.
- Each of your first eight presets, including **Before** ones, can have a keyboard shortcut (**Keyboard & commands** > **Shortcuts**, listed as **Preset:** and its name) and runs from the command bar (<kbd>⌘E</kbd>). See [[change-keyboard-shortcuts]].
