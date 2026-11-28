---
title: Open new tabs next to the current tab
synonyms: new tab position, new tab opens at the end, new tab next to current, where new tabs open, cmd t position, new tab placement, open tab beside
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Behavior > Open new tabs next to the active tab
default: Off. New tabs open at the end.
pref: helium.browser.new_tab_next_to_active | boolean | false | true opens new tabs right after the tab you're on
related: vertical-tabs, tab-groups
order: 13
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:5
source: chrome/browser/ui/browser_ui_prefs.cc:133
source: chrome/browser/ui/tabs/tab_strip_model.cc:1848
source: patches/helm/command/card-flies-in-and-arc-order.patch
---

Makes a new tab (<kbd>⌘T</kbd> or the new tab button) open right after the tab you're on, instead of at the end of your tabs.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Behavior**, turn on **Open new tabs next to the active tab**.

## Good to know

- With vertical tabs, a new tab (<kbd>⌘T</kbd>, **File** > **New Tab** or the **New Tab** pill) always goes to the top of today's tabs, like Arc. Tabs opened from links still follow Chromium's placement.
- Links you open from a page already open next to it. This setting only changes where blank new tabs go.
