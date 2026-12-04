---
title: Switch tabs with the keyboard
kind: task
synonyms: next tab, previous tab, change tab, cycle tabs, ctrl tab, control tab, jump to tab, go to tab 1, cmd 1, cmd 9, last tab, tab switching, find a tab, search tabs, move between tabs
origin: chromium
status: shipped
helm: Hold ⌃ after ⌃Tab and Helm shows your tabs with page previews, like Arc's and Dia's switchers. Helium can make next and previous tab follow the order you last used tabs, and Helm's ⌘E command bar finds tabs by name.
pref: helium.helm.keys.tab_switcher | boolean | true | ⌃Tab shows a tab switcher while you hold ⌃
pref: helium.helm.keys.tab_switcher_all_spaces | boolean | false | true lists every Space's tabs in the switcher, not only the current Space's
pref: helium.browser.mru_tab_cycling | boolean | false | true puts the switcher's tabs in the order you last used them
related: keyboard-shortcuts, ctrl-tab-order, command-bar, tab-groups, change-keyboard-shortcuts, show-all-tabs, spaces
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
source: patches/helm/keyboard/ctrl-tab-switcher.patch
source: chrome/browser/ui/views/helm/helm_tab_switcher.cc
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.html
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

With vertical tabs, the next tab is the one below. <kbd>⌃Tab</kbd> and <kbd>⇧⌃Tab</kbd> switch when you let go of <kbd>⌃</kbd>, so a quick press switches at once. Hold <kbd>⌃</kbd> a little longer and you see your tabs first, as below. <kbd>⌃PgDn</kbd> and <kbd>⌃PgUp</kbd> need <kbd>fn</kbd> on a laptop keyboard: <kbd>⌃ fn ↓</kbd> and <kbd>⌃ fn ↑</kbd>.

## See your tabs as you switch

1. Press <kbd>⌃Tab</kbd> and keep holding <kbd>⌃</kbd>. After a moment a row of your tabs shows over the window, each with a picture of its page, its icon and its title.
2. Press <kbd>Tab</kbd> again to move along the row, or <kbd>⇧Tab</kbd> to go back. <kbd>←</kbd> and <kbd>→</kbd> work too.
3. Let go of <kbd>⌃</kbd> to go to the tab you picked. Or click a tab, press <kbd>esc</kbd> to stay where you are, or press <kbd>⏎</kbd> to go at once.

A quick <kbd>⌃Tab</kbd>, let go straight away, switches with nothing on screen, so fast switching doesn't flicker.

To change it, press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**:

- **⌃Tab shows a tab switcher** turns the row on or off. Off, <kbd>⌃Tab</kbd> goes straight to the next tab, as before.
- **Switcher order**: **Last used first** puts the tab you were on before at the front, so <kbd>⌃Tab</kbd> flips between your two latest tabs. **Tab order** follows the sidebar. It's the same setting as [[ctrl-tab-order|⌃Tab goes to the tab you used last]].
- **Switcher shows tabs from**, with [[spaces]] on: **This Space** (its tabs and your pinned tabs) or **Every Space** in the window. Picking a tab in another Space takes you to that Space.

Keys you add to **Next tab** or **Previous tab** in the same list open the switcher the same way, held with their own modifier. The built-in <kbd>⌘⌥→</kbd>, <kbd>⌘⇧]</kbd> and <kbd>⌃PgDn</kbd> still go one tab at once.

Pictures are the same ones [[show-all-tabs]] uses. A tab that's asleep or hasn't loaded yet shows its icon and site instead, and isn't woken for it. Helm only asks for pictures while the row is showing and lets them go when it closes. The row fades in and out, and the highlight slides from tab to tab, unless **Look** > **Motion** says otherwise: **Subtle** keeps the fades and drops the slide, and **Off** shows and hides it at once.

## By name

- Press <kbd>⌘⇧A</kbd>, or choose **Tabs** > **Search Tabs…**, and type part of the tab's title.
- Or type part of the tab's title or site in the address bar. Tabs you already have open show right under the first suggestion.
- Or press <kbd>⌘E</kbd> to open Helm's command bar and type part of the title or site of a tab in this window. See [[command-bar]].
- The bottom of the **Tabs** menu lists every tab in the window. Click one to switch to it.

## Good to know

- To make the next and previous keys go to the tab you used last, the way <kbd>⌘Tab</kbd> switches apps, turn on **⌃Tab goes to the tab you used last**. See [[ctrl-tab-order]]. It also sets the switcher's order.
- Every key on this page can be changed or removed in [[change-keyboard-shortcuts|Settings > Keyboard & commands > Shortcuts]], and you can add your own, such as a single key or a two-step key. <kbd>⌃Tab</kbd> is in the **Next tab** row and <kbd>⇧⌃Tab</kbd> in **Previous tab**, beside the arrow, bracket and page keys. Remove <kbd>⌃Tab</kbd> there and it goes to the page instead. Add it to the row again, or click **Reset**, to bring it back.
