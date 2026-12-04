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
pref: helium.helm.keys.bindings | dictionary | {} | Your single keys, two-step keys and double taps, by command id
related: shortcut-sets, keyboard-shortcuts, extension-shortcuts, menu-bar, single-key-shortcuts, two-step-keys, double-tap-keys, site-keys, show-keyboard-shortcuts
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
source: patches/helm/keyboard/outside-menu-keys-can-change.patch
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: patches/helm/keyboard/shortcuts-page-conflicts-and-extensions.patch
---

Give Helm's commands your own keys, take keys away, or put the defaults back. Almost every shortcut can be changed, including the ones that work outside the menu bar, and you can add keys to commands that have none. Keys can be the usual kind, such as <kbd>⌘K</kbd>, a [[single-key-shortcuts|single key]], a [[two-step-keys|two-step key]] or a [[double-tap-keys|double-tapped modifier]].

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands** in the sidebar.
2. Click **Shortcuts**.
3. Find the command. Type part of its name in **Search shortcuts** to filter the list.
4. Click **Add** next to it.
5. Press the keys you want:
   - Keys with <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd>, such as <kbd>⌘⇧K</kbd>, or a function key.
   - One key on its own, such as <kbd>J</kbd>, while **Single-key shortcuts** is on. See [[single-key-shortcuts]].
   - Two keys, the second within a second, such as <kbd>G</kbd> then <kbd>T</kbd>. See [[two-step-keys]].
   - <kbd>⇧</kbd>, <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd> tapped twice. See [[double-tap-keys]].
6. Click **Save**, or press <kbd>⏎</kbd>.

The new keys work right away. If the command is a menu bar item that already had a shortcut, the menu shows your new keys next to it.

## When another command has the keys

Helm never takes keys from another command without asking. If you press keys that are already in use, the dialog says whose they are, such as "⌘D is the shortcut for Bookmark this tab.", and offers:

- **Move it here**: the keys leave the other command and go to this one. If they belonged to an extension, the extension's command loses them, on the extensions page too.
- **Keep both**: only when both can work, which is when one is the first step of the other, such as <kbd>G</kbd> and <kbd>G</kbd> then <kbd>T</kbd>. Helm waits a second for the second key, then runs the shorter one. See [[two-step-keys]].
- **Cancel**: nothing changes.

Protected keys can't be moved. The dialog says so, and **Save** stays off.

## Remove or reset

- **Remove a shortcut.** Click the × on it. Shortcuts without an × are protected, see below.
- **Undo your changes to one command.** Click **Reset** next to it. The button only appears once you've changed that command.
- **Undo everything.** Click **Reset all to defaults** at the top of the page, then **Reset**. It's greyed out until you've changed something.

## What you can change

You can change the shortcuts of most menu bar items, such as <kbd>⌘T</kbd>, <kbd>⌘N</kbd>, <kbd>⌘⇧N</kbd>, <kbd>⌘⇧T</kbd>, <kbd>⌘L</kbd>, <kbd>⌘F</kbd>, <kbd>⌘G</kbd>, <kbd>⌘R</kbd>, <kbd>⌘D</kbd>, <kbd>⌘Y</kbd>, <kbd>⌘⇧J</kbd>, <kbd>⌘⇧A</kbd>, <kbd>⌘⌥I</kbd>, <kbd>⌃Tab</kbd>, <kbd>⇧⌃Tab</kbd> and the zoom keys. <kbd>esc</kbd>, <kbd>F7</kbd> and <kbd>F12</kbd> can be changed too.

The shortcuts that work outside the menu bar can be changed and removed as well:

- Next and previous tab: <kbd>⌘⌥→</kbd>, <kbd>⌘⌥←</kbd>, <kbd>⌘⇧]</kbd>, <kbd>⌘⇧[</kbd>, <kbd>⌃PgDn</kbd> and <kbd>⌃PgUp</kbd>. They're the **Select next tab** and **Select previous tab** rows that don't hold <kbd>⌃Tab</kbd>.
- Move the tab: <kbd>⇧⌃PgDn</kbd> and <kbd>⇧⌃PgUp</kbd>.
- <kbd>⌘S</kbd>, <kbd>⌘⇧C</kbd>, <kbd>⌘⇧L</kbd>, <kbd>⌘⇧M</kbd>, <kbd>⌘⌥L</kbd>, <kbd>⌘⌥R</kbd>, <kbd>⌘⌥↑</kbd>, <kbd>⌘⌥↓</kbd>, <kbd>⌘⌥⇧A</kbd>, the developer tools keys <kbd>⌘⇧I</kbd>, <kbd>⌘⇧E</kbd> and <kbd>⌘⌥C</kbd>, and the tab group keys <kbd>⌘⌃C</kbd>, <kbd>⌘⌃P</kbd>, <kbd>⌘⌃W</kbd>, <kbd>⌘⌃X</kbd> and <kbd>⌘⌃Z</kbd>.

Removed keys stop working and reach the page instead, and keys you add work the same way, in a page or not.

You can also give a shortcut to commands that have none, for example duplicating, pinning or muting a tab, moving a tab to a new window, closing other tabs, collapsing vertical tabs, switching layouts (**Tabs in the sidebar**, **Tabs on top**, **Tabs and address in one row**, **Tabs on top when needed**), **Force Paste**, and opening Extensions or Performance.

## Helm's own commands

Every Helm command is on the page:

- **Command bar** (<kbd>⌘E</kbd>), **Agent panel** (<kbd>⌘J</kbd>), **Show all tabs** (<kbd>⇧⌘\</kbd>), **Go to space 1** to **9** (<kbd>⌃1</kbd> to <kbd>⌃9</kbd>), **Next space** (<kbd>⌃⌥→</kbd>) and **Previous space** (<kbd>⌃⌥←</kbd>) can be changed or removed like any menu shortcut, and the menu bar shows your keys. While **Command bar** is off in Settings, its <kbd>⌘E</kbd> doesn't show and goes to the page.
- **Tab 1** to **Tab 8** (<kbd>⌘1</kbd> to <kbd>⌘8</kbd>) and **Last tab** (<kbd>⌘9</kbd>) can be changed or removed too. They're in the menu bar under **Tabs** > **Go to Tab**.
- **Show keyboard shortcuts** (<kbd>⌘/</kbd>) lists every key you have. See [[show-keyboard-shortcuts]].
- **Let this site use the command bar key** gives the page in front your command bar key first. See [[site-keys]].
- **Agent panel** is listed only while AI features are on in Settings > System. With them off, <kbd>⌘J</kbd> goes to the page, and your keys for it come back when you turn them on again.
- **Chain:** followed by a name, for each of your [[command-chains]]. They have no keys until you give them some.
- These have no keys until you give them some: **New space**, **Reset sidebar width**, **Share**, **Customize toolbar**, **Toolbar in the sidebar, on or off**, **Close other unpinned tabs**, **Undo closing other unpinned tabs**, **Open in main window**, **Reading list panel** and **Bookmarks panel**.
- **Turn on AI mode** is listed only while AI features are on in Settings > System. Keys you gave it come back when you turn them on again.
- **Preset:** followed by a name, for each of your first eight presets, so a key can switch your whole look. Slots you haven't filled read **Preset 7** and **Preset 8**. See [[presets]].

## Shortcut sets, export and import

At the top, **Shortcut set** switches to Chrome's, Safari's or Arc's keys, and **Export…** and **Import…** move your shortcuts between Macs. See [[shortcut-sets]].

## More on the same page

- **Single-key shortcuts** turns single keys on or off. See [[single-key-shortcuts]].
- **Sites that get keys first** lists sites that get some of Helm's keys before Helm, such as <kbd>⌘E</kbd> in Google Docs. See [[site-keys]].
- **Extensions** lists every extension command, with the same keys as helm://extensions/shortcuts. Click **Add** or **Change** to record keys, or the × to remove them; the extensions page follows. Extensions need <kbd>⌘</kbd>, <kbd>⌥</kbd> or <kbd>⌃</kbd> with a letter, number or arrow key, and can't use <kbd>⌥</kbd> with <kbd>⌘</kbd> or <kbd>⌃</kbd>. See [[extension-shortcuts]].

## What you can't change

Protected shortcuts have no ×. You can still add extra keys to their command, but you can't remove the protected keys or use them for something else. On the Mac these are protected:

- <kbd>⌘W</kbd> and <kbd>⌘⇧W</kbd>, which Helm swaps between Close Tab and Close Window depending on the window.
- <kbd>⌘Q</kbd>, <kbd>⌘,</kbd> for Settings, and the full screen keys.
- Any menu item whose keys you changed in macOS's App Shortcuts.

The page doesn't list Cut, Copy, Paste, Undo, Redo, Select All, Quit, Hide or Minimize.

To change a protected menu bar shortcut, use the link at the top of the page: **System Settings > Keyboard > Keyboard Shortcuts > App Shortcuts**. It opens the Keyboard pane of macOS System Settings.

## Messages you may see

| Message | What it means |
|---|---|
| **Include a key that is not a modifier.** | You pressed only <kbd>⌘</kbd>, <kbd>⌥</kbd>, <kbd>⇧</kbd> or <kbd>⌃</kbd>. Add a letter, number or other key. |
| "<kbd>⌘D</kbd> is the shortcut for Bookmark this tab." | Another command or an extension uses these keys. Click **Move it here** to take them, or **Cancel**. |
| "… Keep both, and the shorter one runs if no second key comes within a second." | One of the two is the first step of the other. **Keep both** keeps both. See [[two-step-keys]]. |
| "<kbd>⌘W</kbd> is protected: Close tab uses it. Pick other keys." | The keys are protected. "macOS uses it" means a command that isn't on the page owns them. |
| **Turn on Single-key shortcuts at the top of this page to use keys without ⌘, ⌥ or ⌃.** | You pressed a key on its own, or started a two-step key with one, while single keys are off. |
| **Extensions need ⌘, ⌥ or ⌃ with a letter, number or arrow key, and can't use ⌥ with ⌘ or ⌃.** | Extensions can't use single keys, two-step keys, double taps or these keys, as on the extensions page. |
| **This shortcut cannot be saved.** | Helm couldn't store these keys. Try another combination. |

## Good to know

- <kbd>esc</kbd> on its own closes the **Add shortcut** dialog, so you can't record plain esc. With a modifier, such as <kbd>⇧</kbd> <kbd>esc</kbd>, it records.
- While the **Add shortcut** dialog is open, the keys you press go to it, even <kbd>⌘T</kbd> and <kbd>⌘⌥→</kbd>, so you can record them. Helm's own keys and double taps don't run meanwhile.
- To see every key you have, press <kbd>⌘/</kbd>. See [[show-keyboard-shortcuts]].
- Your shortcuts belong to the profile. They apply in every window of that profile, its Incognito windows included. Guest windows don't have the page.
- Some names on the page differ from the menu bar. Zoom In, Zoom Out and Actual Size are listed as **Larger**, **Smaller** and **Normal**. <kbd>⌃Tab</kbd> and <kbd>⇧⌃Tab</kbd>, **Tabs** > **Select Next Tab** and **Select Previous Tab** in the menu bar, are in the **Next tab** and **Previous tab** rows.
- Two rows change name with your settings. The <kbd>⌘⇧C</kbd> row is **Copy URL**, or **Inspect Elements** when quick page link copying is off. The <kbd>⌘S</kbd> row is **Toggle vertical tabs** with tabs in the sidebar and **Save page as** otherwise. While <kbd>⌘S</kbd> toggles the sidebar, a separate **Save page as** row lets you give saving its own keys. See [[save-page]].
