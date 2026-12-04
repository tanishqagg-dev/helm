---
title: The menu bar
kind: reference
synonyms: mac menu bar, menus, menubar, top menu, app menu, helm menu, file menu, edit menu, view menu, tabs menu, history menu, bookmarks menu, profiles menu, window menu, help menu, menu items, where is it in the menu
origin: chromium
status: shipped
helm: Helium renames the Tab menu to Tabs and moves it after View, adds Copy URL to Edit and a split view item to Tabs, and empties Help. Helm takes the shortcuts off Edit > Find > Use Selection for Find and Jump to Selection.
related: keyboard-shortcuts, change-keyboard-shortcuts, open-settings, reopen-closed-tab, switch-tabs, show-keyboard-shortcuts, site-keys
order: 4
source: chrome/browser/ui/cocoa/main_menu_builder.mm:595
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:32
source: chrome/browser/app_controller_mac.mm:2456
source: chrome/browser/app_controller_mac.mm:2264
source: chrome/browser/app_controller_mac.mm:1202
source: chrome/browser/app_controller_mac.mm:2024
source: chrome/browser/ui/views/frame/browser_native_widget_mac.mm:296
source: chrome/browser/ui/cocoa/history_menu_bridge.mm:58
source: chrome/browser/ui/cocoa/bookmarks/bookmark_menu_bridge.mm:120
source: chrome/browser/ui/cocoa/profiles/profile_menu_controller.mm:240
source: chrome/browser/ui/cocoa/share_menu_controller.mm:110
source: chrome/browser/ui/cocoa/tab_menu_bridge.h
source: patches/helium/macos/clean-main-menu.patch
source: patches/helm/core/free-cmd-e-cmd-j.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/ui/track7-toolbar-editor.patch
source: patches/helm/keyboard/unlock-tab-numbers-and-agent-key.patch
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
---

Every menu in Helm's Mac menu bar, from left to right, with each item's shortcut. Use it to find the exact menu path for something.

The menus are **Helm**, **File**, **Edit**, **View**, **Tabs**, **History**, **Bookmarks**, **Profiles**, **Window** and **Help**. Items marked "hold ⌥" or "hold ⇧" replace the item above them while you hold that key with the menu open. Shortcuts you change in [[change-keyboard-shortcuts]] show here in place of these.

### Helm

| Item | Keys | Notes |
|---|---|---|
| **About Helm** | | Opens the About Helm page in Settings, with the version and updates. |
| **Settings…** | <kbd>⌘,</kbd> | Some macOS versions name it **Preferences…**. <kbd>⌘,</kbd> works either way. |
| **Delete Browsing Data…** | <kbd>⌘⇧⌫</kbd> | |
| **Import Bookmarks and Settings…** | | |
| **Services** | | The macOS Services submenu. |
| **Hide Helm** | <kbd>⌘H</kbd> | |
| **Hide Others** | <kbd>⌘⌥H</kbd> | |
| **Show All** | | |
| **Warn Before Quitting (⌘Q)** | | Ticked by default. While it's ticked, you hold <kbd>⌘Q</kbd> to quit. See [[warn-before-quitting]]. |
| **Quit Helm** | <kbd>⌘Q</kbd> | |

### File

| Item | Keys | Notes |
|---|---|---|
| **Open in Main Window** | | Helm only. In a quick window, moves the page into a tab of your main window. See [[quick-window]]. |
| **New Tab** | <kbd>⌘T</kbd> | |
| **New Window** | <kbd>⌘N</kbd> | |
| **New Incognito Window** | <kbd>⌘⇧N</kbd> | |
| **New Isolated Window** | <kbd>⌘⇧N</kbd> | Only when your organization turns on Isolated mode. It then takes <kbd>⌘⇧N</kbd>, and **New Incognito Window** is greyed out. |
| **Reopen Closed Tab** | <kbd>⌘⇧T</kbd> | Also brings back closed windows and groups. See [[reopen-closed-tab]]. |
| **Open File…** | <kbd>⌘O</kbd> | |
| **Open Location…** | <kbd>⌘L</kbd> | Puts you in the address bar. |
| **Close Window** | <kbd>⌘⇧W</kbd> | In a window without tabs, such as a pop-up, this item takes <kbd>⌘W</kbd> and **Close Tab** disappears. |
| **Close All** | <kbd>⌘⌥⇧W</kbd> | Hold ⌥. Closes every window. |
| **Close Tab** | <kbd>⌘W</kbd> | |
| **Save Page As…** | | No shortcut in Helm. See [[save-page]]. |
| **Share** | | The macOS sharing services, except Mail and Safari's Reading List, and **More…**. |
| **Print…** | <kbd>⌘P</kbd> | |
| **Print Using System Dialog…** | <kbd>⌘⌥P</kbd> | Hold ⌥. |

### Edit

| Item | Keys | Notes |
|---|---|---|
| **Undo** | <kbd>⌘Z</kbd> | |
| **Redo** | <kbd>⌘⇧Z</kbd> | |
| **Cut** | <kbd>⌘X</kbd> | |
| **Copy** | <kbd>⌘C</kbd> | |
| **Copy URL** | | Helium only. Copies the page's address. <kbd>⌘⇧C</kbd> does the same by default. |
| **Paste** | <kbd>⌘V</kbd> | Helm only. In the address bar, pasting an image offers to search with it; nothing uploads until you click **Search**. See [[image-search-google-lens]]. |
| **Paste and Match Style** | <kbd>⌘⇧V</kbd> | Hold ⌥ and it shows <kbd>⌘⌥⇧V</kbd>. |
| **Delete** | | |
| **Select All** | <kbd>⌘A</kbd> | |
| **Find** > **Search the Web…** | <kbd>⌘⌥F</kbd> | |
| **Find** > **Find…** | <kbd>⌘F</kbd> | |
| **Find** > **Find Next** | <kbd>⌘G</kbd> | |
| **Find** > **Find Previous** | <kbd>⌘⇧G</kbd> | |
| **Find** > **Use Selection for Find** | | No shortcut in Helm. Chrome uses <kbd>⌘E</kbd>, which opens Helm's command bar. |
| **Find** > **Jump to Selection** | | No shortcut in Helm. Chrome uses <kbd>⌘J</kbd>, which is **Window** > **Agent Panel** in Helm. |
| **Spelling and Grammar** > **Show Spelling and Grammar** | <kbd>⌘:</kbd> | |
| **Spelling and Grammar** > **Check Document Now** | <kbd>⌘;</kbd> | |
| **Spelling and Grammar** > **Check Spelling While Typing** | | |
| **Spelling and Grammar** > **Check Grammar With Spelling** | | |
| **Substitutions** > **Show Substitutions**, **Smart Quotes**, **Smart Dashes**, **Text Replacement** | | |
| **Transformations** > **Make Uppercase**, **Make Lowercase**, **Capitalize** | | |
| **Speech** > **Start Speaking**, **Stop Speaking** | | |

macOS adds its own items at the end of the Edit menu, such as **Start Dictation…** and **Emoji & Symbols**.

### View

| Item | Keys | Notes |
|---|---|---|
| **Always Show Bookmarks Bar** | <kbd>⌘⇧B</kbd> | Ticked while the bar shows on every page. |
| **Always Show Full URLs** | | Ticked while the address bar shows whole addresses. |
| **Customize Touch Bar** | | For Macs with a Touch Bar. |
| **Show Sidebar** / **Hide Sidebar** | | Helm only. Named for what it will do. See [[collapse-sidebar]]. |
| **Reset Sidebar Width** | | Helm only. Puts the sidebar back to its default width. |
| **Customize Toolbar…** | | Helm only. Opens the toolbar editor on the window. See [[toolbar-buttons]]. |
| **Toolbar in Sidebar** | | Helm only. Ticked while the toolbar sits in the sidebar. |
| **Command Bar** | <kbd>⌘E</kbd> | Helm only. Opens the command bar, even with **Command bar** off in Settings; then the item shows no keys and <kbd>⌘E</kbd> goes to the page. See [[command-bar]]. |
| **Let This Site Use ⌘E** | | Helm only. Ticked while the site in front gets your command bar key before Helm, such as ⌘E in Google Docs. Named for the key you have. Greyed out on Helm's own pages. See [[site-keys]]. |
| **Show All Tabs** | <kbd>⇧⌘\</kbd> | Helm only. The window's tabs as a grid. See [[show-all-tabs]]. |
| **Presets** | | Helm only. Your presets by name, to switch your whole look. Before you've opened Presets in Settings, it holds **Presets in Settings…**. See [[presets]]. |
| **Stop** | <kbd>⌘.</kbd> | |
| **Reload This Page** | <kbd>⌘R</kbd> | |
| **Force Reload This Page** | <kbd>⌘⇧R</kbd> | Hold ⇧. Reloads without the cache. |
| **Enter Full Screen** | <kbd>⌘⌃F</kbd> | Reads **Exit Full Screen** while you're in full screen. The menu lists the keys with fn, and <kbd>⌘⌃F</kbd> without fn works too. |
| **Actual Size** | <kbd>⌘0</kbd> | |
| **Zoom In** | <kbd>⌘+</kbd> | <kbd>⌘=</kbd> works too. |
| **Zoom Out** | <kbd>⌘-</kbd> | |
| **Cast…** | | Only when casting is available. |
| **Developer** > **View Source** | <kbd>⌘⌥U</kbd> | |
| **Developer** > **Developer Tools** | <kbd>⌘⌥I</kbd> | |
| **Developer** > **Inspect Elements** | <kbd>⌘⌥E</kbd> | Helium only. Chrome's menu uses <kbd>⌘⌥C</kbd>, which still works. |
| **Developer** > **JavaScript Console** | <kbd>⌘⌥J</kbd> | |
| **Developer** > **Allow JavaScript from Apple Events** | | Ticked when AppleScript may run JavaScript in pages. |

Chrome's View items for the Google Lens shortcut, AI Mode, search tools and vertical tabs aren't in Helm's View menu. Vertical tabs are in Settings: see [[vertical-tabs]].

### Tabs

| Item | Keys | Notes |
|---|---|---|
| **New Tab to the Right** | | Reads **New Tab Below** with vertical tabs. |
| **Add Tab to New Split View** | <kbd>⌘⌥N</kbd> | Opens a new tab beside this one in split view. |
| **Select Next Tab** | <kbd>⌃Tab</kbd> | See [[switch-tabs]]. |
| **Select Previous Tab** | <kbd>⇧⌃Tab</kbd> | |
| **Duplicate Tab** | | Hold ⌥ for **Duplicate Selected Tab**. |
| **Mute Site** | | Ticked while the site is muted. Hold ⌥ for **Mute Selected Site**. |
| **Pin Tab** | | Ticked while the tab is pinned. Hold ⌥ for **Pin Selected Tab**. |
| **Group Tab** | | Ticked while the tab is in a group. Hold ⌥ for **Group Selected Tab**. |
| **Close Other Tabs** | | |
| **Close Tabs to the Right** | | Reads **Close Tabs Below** with vertical tabs. |
| **Move Tab to New Window** | | |
| **Search Tabs…** | <kbd>⌘⇧A</kbd> | |
| **Go to Tab** | | Helm only. **Tab 1** to **Tab 8** (<kbd>⌘1</kbd> to <kbd>⌘8</kbd>) and **Last Tab** (<kbd>⌘9</kbd>). Change their keys in [[change-keyboard-shortcuts]]. |
| **Close Other Unpinned Tabs** | | Helm only. Closes the tabs below your pins that aren't in a folder, except the one you're on, like the sidebar's **Close 5 other unpinned tabs**. See [[clear-todays-tabs]]. |
| **Reopen Closed Unpinned Tabs** | | Helm only. Brings back exactly the tabs it closed, where they were. |
| **Spaces** | | Helm only. **New Space**, **Next Space** (<kbd>⌃⌥→</kbd>), **Previous Space** (<kbd>⌃⌥←</kbd>) and one item per space, named after it (<kbd>⌃1</kbd> to <kbd>⌃9</kbd>). Greyed out while [[spaces]] is off. |
| Your open tabs | | Every tab in the front window. Click one to switch to it. |

The "Selected" versions act on the tab that has keyboard focus in the tab strip, which may not be the tab you're looking at. With tabs in the sidebar, Helm's default, it shows the "Below" names.

### History

| Item | Keys | Notes |
|---|---|---|
| **Home** | <kbd>⌘⇧H</kbd> | Opens your home page. |
| **Back** | <kbd>⌘[</kbd> | <kbd>⌘←</kbd> works too when the page isn't using it. |
| **Forward** | <kbd>⌘]</kbd> | <kbd>⌘→</kbd> works too when the page isn't using it. |
| **Recently Closed** | | Up to 10 closed tabs, windows and groups. See [[reopen-closed-tab]]. |
| **Recently Visited** | | Up to 15 pages you visited recently. |
| **Show Full History** | <kbd>⌘Y</kbd> | |

### Bookmarks

| Item | Keys | Notes |
|---|---|---|
| **Open Bookmarks Manager** | <kbd>⌘⌥B</kbd> | |
| **Bookmark This Tab…** | <kbd>⌘D</kbd> | |
| **Bookmark All Tabs…** | <kbd>⌘⇧D</kbd> | |
| Your bookmarks | | Your organization's managed folder if there is one, then everything on the bookmarks bar, then the Other and Mobile bookmark folders when they hold anything. |

### Profiles

| Item | Keys | Notes |
|---|---|---|
| Your profiles | | A tick marks the one you're using. Click another to switch. |
| **Edit…** | | Edits the profile you're using. |
| **Add Profile…** | | Only when you're allowed to add profiles. |

### Window

| Item | Keys | Notes |
|---|---|---|
| **Minimize** | <kbd>⌘M</kbd> | |
| **Zoom** | | |
| **Show As Tab** | | Only in pop-up windows. Moves the pop-up into a normal window as a tab. |
| **Name Window…** | | |
| **Downloads** | <kbd>⌘⇧J</kbd> | <kbd>⌘⌥L</kbd> works too. When the downloads button shows in the toolbar, it opens that button's list instead of the downloads page. Helium only. |
| **Extensions** | | Opens helm://extensions. |
| **Task Manager** | | |
| **Agent Panel** | <kbd>⌘J</kbd> | Helm only. Shows or hides the [[agent-panel]]. Hidden when AI features are off. |
| **Turn On AI Mode** | | Helm only. Reads **Turn Off AI Mode** while it's on. Hidden when AI features are off. See [[use-less-memory]]. |
| **Bring All to Front** | | |

macOS adds its own window items and a list of your open windows.

### Help

| Item | Keys | Notes |
|---|---|---|
| **Keyboard Shortcuts** | <kbd>⌘/</kbd> | Helm only. Lists every key you have, by area, with search. See [[show-keyboard-shortcuts]]. |

macOS adds a search field, which finds any menu item by name. Chrome's help and feedback items aren't in Helm.

## Good to know

- Some shortcuts aren't in any menu, such as <kbd>⌘⌥→</kbd> and <kbd>⌘⇧]</kbd> for the next tab. They can still be changed in Settings. See [[keyboard-shortcuts]] and [[change-keyboard-shortcuts]].
- macOS's App Shortcuts, in System Settings > Keyboard > Keyboard Shortcuts, can change the keys of any item on this page.
