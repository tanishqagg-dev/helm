---
title: Switch tabs with the keyboard
kind: task
synonyms: next tab, previous tab, change tab, cycle tabs, ctrl tab, control tab, jump to tab, go to tab 1, cmd 1, cmd 9, last tab, tab switching, find a tab, search tabs, move between tabs
origin: chromium
status: shipped
helm: Helium can make next and previous tab follow the order you last used tabs, and Helm's ⌘E command bar finds tabs by name.
related: keyboard-shortcuts, ctrl-tab-order, command-bar, tab-groups, change-keyboard-shortcuts
order: 10
source: chrome/browser/global_keyboard_shortcuts_mac.mm:119
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:106
source: chrome/browser/ui/browser_commands.cc:600
source: chrome/browser/ui/browser_commands.cc:1617
source: chrome/browser/ui/tabs/tab_strip_model.cc:4635
source: chrome/browser/ui/browser_command_controller.cc:827
source: chrome/browser/ui/cocoa/tab_menu_bridge.h
source: chrome/browser/ui/cocoa/main_menu_builder.mm:557
source: patches/helm/omnibox/open-tabs-first.patch
source: patches/helm/keyboard/unlock-tab-numbers-and-agent-key.patch
source: patches/helm/keyboard/outside-menu-keys-can-change.patch
---

Move to another tab without the mouse: by its place in the window, one step at a time, or by searching for it.

## By position

| Keys | Goes to |
|---|---|
| <kbd>⌘1</kbd> to <kbd>⌘8</kbd> | The first to eighth tab |
| <kbd>⌘9</kbd> | The last tab, however many you have |

The number keys on a keypad work too. Tabs inside a collapsed group don't count, so <kbd>⌘2</kbd> goes to the second tab you can see. The same commands are in the menu bar under **Tabs** > **Go to Tab**, and you can change or remove their keys in **Settings** > **Keyboard & commands** > **Shortcuts**, where they're **Tab 1** to **Tab 8** and **Last tab**. See [[change-keyboard-shortcuts]].

## One step at a time

| Keys | Goes to |
|---|---|
| <kbd>⌃Tab</kbd>, <kbd>⌘⌥→</kbd>, <kbd>⌘⇧]</kbd> or <kbd>⌃PgDn</kbd> | The next tab |
| <kbd>⇧⌃Tab</kbd>, <kbd>⌘⌥←</kbd>, <kbd>⌘⇧[</kbd> or <kbd>⌃PgUp</kbd> | The previous tab |
| <kbd>⌘⌃X</kbd> and <kbd>⌘⌃Z</kbd> | The next or previous tab group |

With vertical tabs, the next tab is the one below. <kbd>⌃PgDn</kbd> and <kbd>⌃PgUp</kbd> need <kbd>fn</kbd> on a laptop keyboard: <kbd>⌃ fn ↓</kbd> and <kbd>⌃ fn ↑</kbd>.

## By name

- Press <kbd>⌘⇧A</kbd>, or choose **Tabs** > **Search Tabs…**, and type part of the tab's title.
- Or type part of the tab's title or site in the address bar. Tabs you already have open show right under the first suggestion.
- Or press <kbd>⌘E</kbd> to open Helm's command bar and type part of the title or site of a tab in this window. See [[command-bar]].
- The bottom of the **Tabs** menu lists every tab in the window. Click one to switch to it.

## Good to know

- To make the next and previous keys go to the tab you used last, the way <kbd>⌘Tab</kbd> switches apps, turn on **Cycle through tabs in most recently used order with Ctrl+Tab**. See [[ctrl-tab-order]]. Despite its name, the setting changes all four next-tab keys and all four previous-tab keys, not only <kbd>⌃Tab</kbd>.
- Every key on this page can be changed or removed in [[change-keyboard-shortcuts|Settings > Keyboard & commands > Shortcuts]], and you can add your own, such as a single key or a two-step key. <kbd>⌃Tab</kbd> and <kbd>⇧⌃Tab</kbd> are the **Select next tab** and **Select previous tab** rows that hold them; the other next and previous keys are the second pair of rows.
