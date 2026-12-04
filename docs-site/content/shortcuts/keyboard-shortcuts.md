---
title: Keyboard shortcuts
kind: shortcuts
synonyms: hotkeys, keybindings, key bindings, keyboard commands, mac shortcuts, cheat sheet, shortcut list, all shortcuts, cmd shortcuts, command key, accelerators, keyboard keys
origin: chromium
status: shipped
helm: Helm adds ⌘E and ⌘J. Helium changes ⌘S, ⌘⇧C, ⌘⇧I, ⌘⇧E, ⌘⇧L and ⌘⌥E. Everything else matches Chrome on the Mac.
related: change-keyboard-shortcuts, extension-shortcuts, menu-bar, switch-tabs, reopen-closed-tab, save-page, command-bar, agent-panel, command-chains, show-keyboard-shortcuts, site-keys, single-key-shortcuts, two-step-keys, double-tap-keys
order: 1
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:32
source: chrome/browser/global_keyboard_shortcuts_mac.mm:112
source: chrome/browser/ui/cocoa/main_menu_builder.mm
source: chrome/browser/ui/accelerator_table.cc:47
source: chrome/browser/ui/browser_command_controller.cc:1556
source: chrome/browser/ui/views/omnibox/omnibox_view_views.cc:2278
source: components/omnibox/browser/searchbox_utils.cc:503
source: chrome/browser/ui/views/find_bar_host.cc:451
source: chrome/browser/ui/views/find_bar_view.cc:506
source: third_party/blink/renderer/core/loader/navigation_policy.cc:50
source: patches/helm/core/free-cmd-e-cmd-j.patch
source: patches/helm/omnibox/paste-image-to-lens.patch
source: extension/helm-core/manifest.json
source: extension/helm-core/panel.js:321
source: patches/helm/keyboard/unlock-tab-numbers-and-agent-key.patch
source: patches/helm/keyboard/outside-menu-keys-can-change.patch
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
---

Every keyboard shortcut Helm has on the Mac, grouped by what it does, with the menu bar item that shows it.

To see the keys you have right now, press <kbd>⌘/</kbd>: see [[show-keyboard-shortcuts]]. To switch to Chrome's, Safari's or Arc's keys in one step, see [[shortcut-sets]]. In the notes, **Helm only** means only Helm has the shortcut. **Helium only** means Helm got it from Helium, and Chrome doesn't have it. To change a shortcut, see [[change-keyboard-shortcuts]]. For every menu bar item, see [[menu-bar]].

### Helm

```shortcuts
⌘E | Open the command bar | View > Command Bar | Helm only. Works before the page, even in a page that uses ⌘E itself, such as Google Docs. To give a site ⌘E, choose View > Let This Site Use ⌘E; see [[site-keys]]. With **Command bar** off in Settings, ⌘E goes to the page and View > Command Bar still opens the bar. See [[command-bar]].
⌘E, then a sum | Work out a sum, such as 12*7; ⏎ copies the answer | - | Helm only. See [[command-bar]].
⌘J | Show or hide the agent panel | Window > Agent Panel | Helm only. Only while AI features are on in Settings > System; off, ⌘J goes to the page. Change or remove the key in Settings > Keyboard & commands > Shortcuts. See [[agent-panel]].
⌘/ | See all your keyboard shortcuts | Help > Keyboard Shortcuts | Helm only. Goes to the page first, since many web apps use ⌘/. See [[show-keyboard-shortcuts]].
⏎ | Send your message in the agent panel | - | Helm only.
⇧⏎ | Start a new line in the agent panel | - | Helm only.
```

### Tabs and windows

```shortcuts
⌘T | Open a new tab | File > New Tab | Opens a new tab page. With **⌘T opens** set to **Search card** (Settings > Toolbar & address), it opens a search card over the page instead. See [[new-tab-search-card]].
⌘N | Open a new window | File > New Window
⌘⇧N | Open a new Incognito window | File > New Incognito Window | If your organization turns on Isolated mode, the keys open File > New Isolated Window instead.
⌘W | Close the tab | File > Close Tab | In a window without tabs, such as a pop-up, ⌘W closes the window.
⌘⇧W | Close the window | File > Close Window
⌘⌥⇧W | Close all windows | File > Close All | Hold ⌥ with the File menu open to see it.
⌘⇧T | Reopen a closed tab | File > Reopen Closed Tab | Brings back the last tab, window or tab group you closed. See [[reopen-closed-tab]].
⌃Tab or ⌘⌥→ or ⌘⇧] or ⌃PgDn | Go to the next tab | Tabs > Select Next Tab | The menu shows ⌃Tab. With vertical tabs, the next tab is the one below. Each of these keys can be changed or removed. See [[switch-tabs]].
⇧⌃Tab or ⌘⌥← or ⌘⇧[ or ⌃PgUp | Go to the previous tab | Tabs > Select Previous Tab | The menu shows ⇧⌃Tab.
⌘1 to ⌘8 | Go to tab 1 to 8 | Tabs > Go to Tab | Tabs in collapsed groups don't count. The keypad's number keys work too. Change or remove them in Settings > Keyboard & commands > Shortcuts (Tab 1 to Tab 8).
⌘9 | Go to the last tab | Tabs > Go to Tab > Last Tab
⇧⌃PgDn | Move the tab right, or down in vertical tabs | -
⇧⌃PgUp | Move the tab left, or up in vertical tabs | -
⌘⇧A | Search your open tabs | Tabs > Search Tabs…
⌘⌥N | Open a new tab beside this one in split view | Tabs > Add Tab to New Split View
⌘S | Collapse or expand the tab sidebar | - | Helium only. Works with tabs in the sidebar, Helm's default, while **⌘S shows or hides the sidebar** is on (Settings > Keyboard & commands). With it off, ⌘S is Save Page As again. See [[collapse-sidebar]] and [[save-page]].
⌘⇧L | Pin or unpin the top bar in Frameless mode | - | Helium only. Does nothing when Frameless mode is off. In Chrome, ⌘⇧L collapses vertical tabs.
⇧⌘\ | Show all tabs as a grid | View > Show All Tabs | Helm only. See [[show-all-tabs]].
⌘⌃P | Open a new tab in a new folder | - | **New folder**, or **New space** with Spaces on.
⌘⌃C | Add a new tab to this folder | - | Only when the tab you're on is in a folder.
⌘⌃W | Close this folder | - | Closes every tab in it.
⌘⌃X | Go to the next folder | - | With Spaces on, the next space.
⌘⌃Z | Go to the previous folder | - | With Spaces on, the previous space.
⌃1 to ⌃9 | Go to a space | Tabs > Spaces | Helm only. Only with [[spaces]] on. With Spaces off, the keys go to the page.
⌃⌥→ | Go to the next space | Tabs > Spaces > Next Space | Helm only. Only with Spaces on.
⌃⌥← | Go to the previous space | Tabs > Spaces > Previous Space | Helm only. Only with Spaces on.
⌘⌃F | Enter or exit full screen | View > Enter Full Screen | The View menu also lists the same keys with fn.
⌘M | Minimize the window | Window > Minimize
⌘⇧M | Open the profile menu | -
⌘H | Hide Helm | Helm > Hide Helm
⌘⌥H | Hide other apps | Helm > Hide Others
⌘Q | Quit Helm | Helm > Quit Helm | Warn Before Quitting is on by default, so hold ⌘Q or press it twice. See [[warn-before-quitting]].
```

### Address bar

```shortcuts
⌘L | Go to the address bar | File > Open Location…
⌘⌥F | Search the web from the address bar | Edit > Find > Search the Web…
⌥⏎ or ⌘⇧⏎ | Open what you typed in a new tab | - | Press it in the address bar instead of ⏎.
⌘⏎ or ⌥⇧⏎ | Open what you typed in a background tab | - | Helm stays on the current tab.
⇧⏎ | Open what you typed in a new window | -
⌃⏎ | Add www. and .com to what you typed, then go | -
⇧⌦ | Remove a suggestion from the address bar list | - | Highlight the suggestion first. On a laptop, press <kbd>⇧ fn ⌫</kbd>.
esc | Close the address bar suggestions | - | Press it again to put the page's address back.
⌘V | Search with an image you copied | Edit > Paste | Helm only. Paste into the address bar when the clipboard holds an image and no text. Uses your search engine's image search, or Google Lens, after you click **Search** in the box that asks first. See [[image-search-google-lens]].
⌘⇧C | Copy the page's URL | - | Helium only. Edit > Copy URL does the same. Turn off **⇧⌘C copies the page address** in Settings > Keyboard & commands > Keyboard shortcuts.
```

### Web page

```shortcuts
⌘R | Reload the page | View > Reload This Page
⌘⇧R | Reload the page without the cache | View > Force Reload This Page | Hold ⇧ with the View menu open to see it.
⌘. | Stop loading the page | View > Stop
esc | Stop loading, or close the find bar | - | Closes the find bar first if it's open.
⌘S | Save the page | - | Only when ⌘S isn't collapsing the tab sidebar. File > Save Page As… shows no shortcut in Helm. See [[save-page]].
⌘P | Print the page | File > Print…
⌘⌥P | Print with the macOS print dialog | File > Print Using System Dialog… | Hold ⌥ with the File menu open to see it.
⌘O | Open a file from your Mac | File > Open File…
⌘⌥R | Turn Reading Mode on or off | -
F7 | Turn caret browsing on or off | - | Caret browsing lets you move through a page with a text cursor.
⌘⌥↓ | Move focus to the next part of the window | -
⌘⌥↑ | Move focus to the previous part of the window | -
⌘⌥⇧A | Focus a pop-up that isn't active | - | For screen reader users.
```

### Navigation and history

```shortcuts
⌘[ | Go back | History > Back
⌘] | Go forward | History > Forward
⌘← | Go back a page | - | Only when the page doesn't use the key, so not while you type in a text field.
⌘→ | Go forward a page | - | Only when the page doesn't use the key.
⌘⇧H | Open your home page | History > Home
```

### Find

```shortcuts
⌘F | Find on the page | Edit > Find > Find…
⌘G | Find the next match | Edit > Find > Find Next | ⏎ does the same while you type in the find bar.
⌘⇧G | Find the previous match | Edit > Find > Find Previous | ⇧⏎ does the same while you type in the find bar.
⌃⏎ | Close the find bar and click the highlighted link | - | Press it in the find bar.
esc | Close the find bar | -
```

### Zoom

```shortcuts
⌘+ | Zoom in | View > Zoom In | ⌘= works too, so you don't need ⇧.
⌘- | Zoom out | View > Zoom Out
⌘0 | Reset the page zoom | View > Actual Size
```

### Bookmarks

```shortcuts
⌘D | Bookmark this tab | Bookmarks > Bookmark This Tab…
⌘⇧D | Bookmark all tabs | Bookmarks > Bookmark All Tabs…
⌘⇧B | Show or hide the bookmarks bar | View > Always Show Bookmarks Bar
⌘⌥B | Open the bookmark manager | Bookmarks > Open Bookmarks Manager
```

### Downloads and history pages

```shortcuts
⌘⇧J or ⌘⌥L | Open your downloads | Window > Downloads | Helium only change. When the downloads button shows in the toolbar, these keys open its list of downloads instead of the downloads page.
⌘Y | Open your history | History > Show Full History
```

### Settings and tools

```shortcuts
⌘, | Open settings | Helm > Settings… | Some macOS versions name the item Preferences…, and ⌘, works either way. See [[open-settings]].
⌘⇧⌫ | Delete browsing data | Helm > Delete Browsing Data… | See [[clear-browsing-data]].
```

### Developer tools

```shortcuts
⌘⌥I or ⌘⇧I | Open developer tools | View > Developer > Developer Tools | ⌘⇧I is Helium only. In Chrome it emails a link to the page.
F12 | Show or hide developer tools | -
⌘⌥J | Open the JavaScript console | View > Developer > JavaScript Console
⌘⌥E or ⌘⇧E or ⌘⌥C | Inspect an element on the page | View > Developer > Inspect Elements | ⌘⌥E and ⌘⇧E are Helium only. Chrome's menu uses ⌘⌥C, which still works. With quick page link copying turned off, ⌘⇧C inspects too.
⌘⌥U | View the page source | View > Developer > View Source
```

### Text editing

```shortcuts
⌘⇧V or ⌘⌥⇧V | Paste without formatting | Edit > Paste and Match Style | ⌘⌥⇧V is the ⌥ version of the same menu item.
⌘: | Show spelling and grammar | Edit > Spelling and Grammar > Show Spelling and Grammar | On a US keyboard that's ⌘⇧;.
⌘; | Check the spelling of what you typed | Edit > Spelling and Grammar > Check Document Now
```

Undo, Redo, Cut, Copy, Paste and Select All use the usual Mac keys: <kbd>⌘Z</kbd>, <kbd>⌘⇧Z</kbd>, <kbd>⌘X</kbd>, <kbd>⌘C</kbd>, <kbd>⌘V</kbd> and <kbd>⌘A</kbd>.

### Links and clicks

| Do this | What happens |
|---|---|
| <kbd>⌘</kbd> and click a link | Opens it in a new background tab. Clicking with the middle mouse button does the same. |
| <kbd>⌘⇧</kbd> and click a link | Opens it in a new tab and switches to it. |
| <kbd>⌘⌥</kbd> and click a link | Opens it beside the current tab in split view. |
| <kbd>⇧</kbd> and click a link | Opens it in a new window. |
| <kbd>⌥</kbd> and click a link | Downloads it. |
| <kbd>⇧</kbd> and right-click | Shows Helm's own menu on sites that replace the right-click menu. Helium only. Turn it off with **⇧ right-click shows Helm's menu on any page** in Settings > Keyboard & commands. |

## Good to know

- Every Helm command has a menu bar item, with its shortcut if it has one. **View** has **Command Bar**, **Let This Site Use ⌘E**, **Show All Tabs**, **Toolbar in Sidebar** and **Presets**. **Help** has **Keyboard Shortcuts**. **Tabs** has **Go to Tab**, **Close Other Unpinned Tabs**, **Reopen Closed Unpinned Tabs** and **Spaces**. **Window** has **Agent Panel** and **Turn On AI Mode**.
- [[command-chains]] run several commands from one key. Give a chain keys in Settings > Keyboard & commands > Shortcuts, where it's **Chain:** and its name.
- Helm takes ⌘E and ⌘J off **Edit** > **Find** > **Use Selection for Find** and **Jump to Selection**. Both still work from the menu, with no shortcut. Chrome gives them ⌘E and ⌘J.
- Downloads didn't move. They're on ⌘⇧J and ⌘⌥L, as in Chrome on the Mac.
- Shortcuts you change in [[change-keyboard-shortcuts|Settings > Keyboard & commands > Shortcuts]], or in macOS's App Shortcuts, replace the ones listed here. Extensions can add their own: see [[extension-shortcuts]].
- Helm's own keys, such as ⌘E, ⌘J and ⌃1, work before the page. Chrome's keys go to the page first, as in Chrome, except the few Chrome keeps, such as ⌘T and ⌘W. See [[site-keys]].
- Beyond these, you can give commands [[single-key-shortcuts]], [[two-step-keys]] such as ⌘K then ⌘S, and [[double-tap-keys]] such as double ⇧.
- In a pop-up window, Close Tab disappears from the File menu and ⌘W closes the window.
