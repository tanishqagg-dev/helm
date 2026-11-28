---
title: Pinned tabs
kind: feature
synonyms: favourites, favorites, favourite tiles, pinned tiles, pin a tab, pin tab, unpin, sticky tabs, favorite tabs, arc pinned tabs, pinned sites, keep tabs open, pinned tabs in every window, pins disappear, persistent pins, essentials
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Behavior > Keep pinned tabs across windows and sessions
default: On. Pinned tabs show in every window and stay pinned when closed.
pref: helium.browser.persistent_pins | boolean | true | true shares pinned tabs across windows and keeps them when closed; false gives each window its own pinned tabs
related: tab-groups, vertical-tabs, memory-saver
order: 10
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:40
source: chrome/browser/ui/tabs/pinned_tab_codec.cc:85
source: chrome/browser/ui/tabs/tab_menu_model.cc:540
source: chrome/browser/ui/tabs/helium_pins_util.cc:322
source: chrome/browser/ui/tabs/helium_pins_navigation_throttle.cc:142
source: chrome/browser/performance_manager/policies/discard_eligibility_policy.cc:412
source: patches/helm/ui/favourite-tiles.patch
---

Pinned tabs sit ahead of your other tabs and keep a site you use all day in one place. In Helm, they show up in every window and stay pinned when you close them.

## Pin a tab

1. Right-click the tab.
2. Click **Pin**.

To unpin it, right-click it and click **Unpin**. You can also use **Tabs** > **Pin Tab** in the menu bar.

## Give each window its own pinned tabs

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Behavior**, turn off **Keep pinned tabs across windows and sessions**.

## Good to know

- In the vertical sidebar, pinned tabs sit at the top as filled tiles, like a favourites grid.
- With the setting on, a pinned tab remembers the page you pinned. A link from it to another site opens in a new tab, so the pin stays put.
- If you browse away inside the pinned site, right-click the tab and click **Return to Pinned URL**. Click **Use Current URL as Pinned URL** to make the page you're on the new pin.
- [[memory-saver|Memory Saver]] never puts pinned tabs to sleep.
