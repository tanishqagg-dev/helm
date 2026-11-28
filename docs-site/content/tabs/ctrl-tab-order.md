---
title: Switch tabs in recently used order
synonyms: ctrl tab, control tab, most recently used, mru tabs, alt tab for tabs, last used tab, previous tab, switch to last tab, recent tab order, tab cycling
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Behavior > Cycle through tabs in most recently used order with Ctrl+Tab
default: Off. Ctrl+Tab moves to the next tab in the row.
pref: helium.browser.mru_tab_cycling | boolean | false | true makes Ctrl+Tab go to the tab you used before this one
related: keyboard-shortcuts, new-tab-position
order: 14
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:10
source: chrome/browser/ui/browser_ui_prefs.cc:135
source: chrome/browser/ui/tabs/tab_strip_model.cc:4635
source: chrome/browser/ui/tabs/tab_strip_model.cc:1958
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:106
source: chrome/browser/global_keyboard_shortcuts_mac.mm
---

Makes <kbd>⌃Tab</kbd> jump to the tab you used last, the way <kbd>⌘Tab</kbd> switches apps on the Mac. Keep holding <kbd>⌃</kbd> and press Tab again to go further back.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Behavior**, turn on **Cycle through tabs in most recently used order with Ctrl+Tab**.

## Good to know

- With it off, <kbd>⌃Tab</kbd> and <kbd>⌃⇧Tab</kbd> move to the next and previous tab in order.
- The switch also changes <kbd>⌘⇧]</kbd>, <kbd>⌘⇧[</kbd>, <kbd>⌘⌥→</kbd> and <kbd>⌘⌥←</kbd>, which use the same next and previous tab command. See [[keyboard-shortcuts]].
