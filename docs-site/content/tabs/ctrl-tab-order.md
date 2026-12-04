---
title: Switch tabs in recently used order
synonyms: ctrl tab, control tab, most recently used, mru tabs, alt tab for tabs, last used tab, previous tab, switch to last tab, recent tab order, tab cycling
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > ⌃Tab goes to the tab you used last
default: Off. Ctrl+Tab moves to the next tab in the row.
pref: helium.browser.mru_tab_cycling | boolean | false | true makes Ctrl+Tab go to the tab you used before this one, and puts the tab switcher's tabs in the order you last used them
pref: helium.helm.keys.tab_switcher | boolean | true | ⌃Tab shows a tab switcher while you hold ⌃
related: keyboard-shortcuts, new-tab-position, switch-tabs
order: 14
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:10
source: chrome/browser/ui/browser_ui_prefs.cc:135
source: chrome/browser/ui/tabs/tab_strip_model.cc:4635
source: chrome/browser/ui/tabs/tab_strip_model.cc:1958
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:106
source: chrome/browser/global_keyboard_shortcuts_mac.mm
source: chrome/browser/ui/views/helm/helm_tab_switcher.cc
---

Makes <kbd>⌃Tab</kbd> jump to the tab you used last, the way <kbd>⌘Tab</kbd> switches apps on the Mac. Keep holding <kbd>⌃</kbd> and press Tab again to go further back.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, turn on **⌃Tab goes to the tab you used last**.

Or click **Keyboard & commands**, then **Shortcuts**, and set **Switcher order** to **Last used first**. It's the same setting.

## Good to know

- With **⌃Tab shows a tab switcher** on (it is unless you turned it off), holding <kbd>⌃</kbd> shows your tabs in this order, and Helm switches when you let go. See [[switch-tabs]].
- With it off, <kbd>⌃Tab</kbd> and <kbd>⌃⇧Tab</kbd> move to the next and previous tab in order.
- The switch also changes <kbd>⌘⇧]</kbd>, <kbd>⌘⇧[</kbd>, <kbd>⌘⌥→</kbd> and <kbd>⌘⌥←</kbd>, which use the same next and previous tab command. See [[keyboard-shortcuts]].
