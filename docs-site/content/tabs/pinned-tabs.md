---
title: Pinned tabs
kind: feature
synonyms: favourites, favorites, favourite tiles, pinned tiles, pin a tab, pin tab, unpin, sticky tabs, favorite tabs, arc pinned tabs, pinned sites, keep tabs open, pinned tabs in every window, pins disappear, persistent pins, essentials
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Pinned tabs keep their page
default: On. Pinned tabs show in every window and stay pinned when closed.
pref: helium.browser.persistent_pins | boolean | true | true shares pinned tabs across windows and keeps them when closed; false gives each window its own pinned tabs
related: tab-groups, vertical-tabs, memory-saver, rename-tabs
order: 10
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:40
source: chrome/browser/ui/tabs/pinned_tab_codec.cc:85
source: chrome/browser/ui/tabs/tab_menu_model.cc:540
source: chrome/browser/ui/tabs/helium_pins_util.cc:322
source: chrome/browser/ui/tabs/helium_pins_navigation_throttle.cc:142
source: chrome/browser/performance_manager/policies/discard_eligibility_policy.cc:412
source: patches/helm/ui/favourite-tiles.patch
pref: helium.helm.tabs.peek_offsite | boolean | false | true opens links to other sites from a pinned tab in Preview Link
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
source: patches/helm/tabs/presets-turn-spaces-off.patch
---

Pinned tabs sit ahead of your other tabs and keep a site you use all day in one place. In Helm, they show up in every window and stay pinned when you close them.

## Pin a tab

1. Right-click the tab.
2. Click **Pin**.

To unpin it, right-click it and click **Unpin**. You can also use **Tabs** > **Pin Tab** in the menu bar.

## Give each window its own pinned tabs

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, turn off **Pinned tabs keep their page**.

## Good to know

- With **Preview other sites from pinned tabs** on (**Sidebar & tabs** > **Tab behaviour**), a link from a pinned tab to another site opens in a preview window, so the pinned tab stays on its site. Links within the site stay in the tab. The **Arc** card turns this on, and **Helm**, **Chrome** and **Safari** turn it off. See [[preview-link]].
- In the vertical sidebar, pinned tabs sit at the top as filled tiles, like a favourites grid.
- With the setting on, a pinned tab remembers the page you pinned. A link from it to another site opens in a new tab, so the pin stays put.
- If you browse away inside the pinned site, right-click the tab and click **Return to Pinned URL**. Click **Use Current URL as Pinned URL** to make the page you're on the new pin.
- [[memory-saver|Memory Saver]] never puts pinned tabs to sleep on its own. Right-click one and choose **Sleep tab** to unload it now; it loads again when you click it.
- Right-click a pinned tab and choose **Rename…** to give it your own name. See [[rename-tabs]].
