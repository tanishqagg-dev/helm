---
title: Change keyboard shortcuts
synonyms: customize shortcuts, custom shortcuts, rebind keys, remap keys, reassign shortcut, edit shortcuts, set a shortcut, add a shortcut, remove a shortcut, reset shortcuts, custom hotkeys, keybindings, keymap
origin: helium
status: shipped
path: helm://settings/keyboard/shortcuts
menu: Settings > Keyboard & commands > Shortcuts
default: Helm's standard shortcuts, with nothing changed
helm: Same as Helium. Chrome has no page for this.
pref: helium.browser.custom_accelerators | dictionary | {} | Only what you changed: for each command, the keys you added and the keys you removed
related: shortcut-sets, keyboard-shortcuts, extension-shortcuts, menu-bar
order: 2
source: chrome/browser/resources/settings/route.ts:273
source: chrome/browser/browser_features.cc:68
source: chrome/browser/resources/settings/system_page/system_page.html.ts:16
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.html
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.ts:219
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_service.cc
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_platform_mac.mm
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_metadata.cc
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_prefs.h:12
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_service_factory.cc
source: chrome/browser/ui/webui/settings/browser_shortcuts_handler.cc:89
source: patches/helm/keyboard/every-command-sets-import.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
source: patches/helm/keyboard/unlock-tab-numbers-and-agent-key.patch
source: patches/helm/command/command-chains.patch
---

Give Helm's commands your own keys, take keys away, or put the defaults back. Most shortcuts in the menu bar can be changed, and you can add a shortcut to commands that have none.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands** in the sidebar.
2. Click **Shortcuts**.
3. Find the command. Type part of its name in **Search shortcuts** to filter the list.
4. Click **Add** next to it.
5. Press the keys you want.
6. Click **Save**, or press <kbd>⏎</kbd>.

The new keys work right away. If the command is a menu bar item that already had a shortcut, the menu shows your new keys next to it.

## Remove or reset

- **Remove a shortcut.** Click the × on it. Shortcuts without an × are protected, see below.
- **Undo your changes to one command.** Click **Reset** next to it. The button only appears once you've changed that command.
- **Undo everything.** Click **Reset all to defaults** at the top of the page, then **Reset**. It's greyed out until you've changed something.

## What you can change

You can change the shortcuts of most menu bar items, such as <kbd>⌘T</kbd>, <kbd>⌘N</kbd>, <kbd>⌘⇧N</kbd>, <kbd>⌘⇧T</kbd>, <kbd>⌘L</kbd>, <kbd>⌘F</kbd>, <kbd>⌘G</kbd>, <kbd>⌘R</kbd>, <kbd>⌘D</kbd>, <kbd>⌘Y</kbd>, <kbd>⌘⇧J</kbd>, <kbd>⌘⇧A</kbd>, <kbd>⌘⌥I</kbd>, <kbd>⌃Tab</kbd> and the zoom keys. <kbd>esc</kbd>, <kbd>F7</kbd> and <kbd>F12</kbd> can be changed too.

You can also give a shortcut to commands that have none, for example duplicating, pinning or muting a tab, moving a tab to a new window, closing other tabs, collapsing vertical tabs, switching layouts (**Tabs in the sidebar**, **Tabs on top**, **Tabs and address in one row**, **Tabs on top when needed**), **Force Paste**, and opening Extensions or Performance.

## Helm's own commands

Every Helm command is on the page:

- **Command bar** (<kbd>⌘E</kbd>), **Agent panel** (<kbd>⌘J</kbd>), **Show all tabs** (<kbd>⇧⌘\</kbd>), **Go to space 1** to **9** (<kbd>⌃1</kbd> to <kbd>⌃9</kbd>), **Next space** (<kbd>⌃⌥→</kbd>) and **Previous space** (<kbd>⌃⌥←</kbd>) can be changed or removed like any menu shortcut, and the menu bar shows your keys. While **Command bar** is off in Settings, its <kbd>⌘E</kbd> doesn't show and goes to the page.
- **Tab 1** to **Tab 8** (<kbd>⌘1</kbd> to <kbd>⌘8</kbd>) and **Last tab** (<kbd>⌘9</kbd>) can be changed or removed too. They're in the menu bar under **Tabs** > **Go to Tab**.
- **Agent panel** is listed only while AI features are on in Settings > System. With them off, <kbd>⌘J</kbd> goes to the page, and your keys for it come back when you turn them on again.
- **Chain:** followed by a name, for each of your [[command-chains]]. They have no keys until you give them some.
- These have no keys until you give them some: **New space**, **Reset sidebar width**, **Share**, **Customize toolbar**, **Toolbar in the sidebar, on or off**, **Close other unpinned tabs**, **Undo closing other unpinned tabs**, **Open in main window**, **Reading list panel** and **Bookmarks panel**.
- **Turn on AI mode** is listed only while AI features are on in Settings > System. Keys you gave it come back when you turn them on again.
- **Preset:** followed by a name, for each of your first eight presets, so a key can switch your whole look. Slots you haven't filled read **Preset 7** and **Preset 8**. See [[presets]].

## Shortcut sets, export and import

At the top, **Shortcut set** switches to Chrome's, Safari's or Arc's keys, and **Export…** and **Import…** move your shortcuts between Macs. See [[shortcut-sets]].

## What you can't change

Protected shortcuts have no ×. You can still add extra keys to their command, but you can't remove the protected keys or use them for something else. On the Mac these are protected:

- <kbd>⌘W</kbd> and <kbd>⌘⇧W</kbd>, which Helm swaps between Close Tab and Close Window depending on the window.
- <kbd>⌘,</kbd> for Settings, and the full screen keys.
- Every shortcut that works outside the menu bar: <kbd>⌘⌥→</kbd>, <kbd>⌘⌥←</kbd>, <kbd>⌘⇧]</kbd>, <kbd>⌘⇧[</kbd>, <kbd>⌃PgDn</kbd>, <kbd>⌃PgUp</kbd>, <kbd>⇧⌃PgDn</kbd>, <kbd>⇧⌃PgUp</kbd>, <kbd>⌘S</kbd>, <kbd>⌘⇧C</kbd>, <kbd>⌘⇧I</kbd>, <kbd>⌘⇧E</kbd>, <kbd>⌘⌥C</kbd>, <kbd>⌘⇧L</kbd>, <kbd>⌘⇧M</kbd>, <kbd>⌘⌥L</kbd>, <kbd>⌘⌥R</kbd>, <kbd>⌘⌥↑</kbd>, <kbd>⌘⌥↓</kbd>, <kbd>⌘⌥⇧A</kbd> and the tab group keys <kbd>⌘⌃C</kbd>, <kbd>⌘⌃P</kbd>, <kbd>⌘⌃W</kbd>, <kbd>⌘⌃X</kbd> and <kbd>⌘⌃Z</kbd>.
- Any menu item whose keys you changed in macOS's App Shortcuts.

The page doesn't list Cut, Copy, Paste, Undo, Redo, Select All, Quit, Hide or Minimize. Extension shortcuts aren't on this page either. For those, see [[extension-shortcuts]].

To change a protected menu bar shortcut, use the link at the top of the page: **System Settings > Keyboard > Keyboard Shortcuts > App Shortcuts**. It opens the Keyboard pane of macOS System Settings.

## Messages you may see

| Message | What it means |
|---|---|
| **Include a key that is not a modifier.** | You pressed only <kbd>⌘</kbd>, <kbd>⌥</kbd>, <kbd>⇧</kbd> or <kbd>⌃</kbd>. Add a letter, number or other key. |
| "<kbd>⌘D</kbd> is the shortcut for Bookmark this tab." | Another command uses these keys. The button reads **Use for** your command **instead**; click it to move the keys over. |
| **This shortcut is managed by** a command **and cannot be changed.** | The keys are protected. Pick different keys. "managed by macOS" means a command that isn't on the page owns them. |
| **This shortcut cannot be saved.** | Helm couldn't store these keys. Try another combination. |

## Good to know

- <kbd>esc</kbd> on its own closes the **Add shortcut** dialog, so you can't record plain esc. With a modifier, such as <kbd>⇧</kbd> <kbd>esc</kbd>, it records.
- Your shortcuts belong to the profile. They apply in every window of that profile, its Incognito windows included. Guest windows don't have the page.
- Some names on the page differ from the menu bar. Zoom In, Zoom Out and Actual Size are listed as **Larger**, **Smaller** and **Normal**. **Next tab** and **Previous tab** each appear twice: one row holds <kbd>⌃Tab</kbd>, the other holds the arrow and bracket keys.
- Two rows change name with your settings. The <kbd>⌘⇧C</kbd> row is **Copy URL**, or **Inspect Elements** when quick page link copying is off. The <kbd>⌘S</kbd> row is **Toggle vertical tabs** with tabs in the sidebar and **Save page as** otherwise. While <kbd>⌘S</kbd> toggles the sidebar, a separate **Save page as** row lets you give saving its own keys. See [[save-page]].
