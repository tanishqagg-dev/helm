---
title: Which tab opens after you close one
kind: setting
synonyms: after closing a tab, tab focus after close, go to last used tab, select tab below, select tab above, close tab jumps
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > After closing a tab, go to
default: Last used
pref: helium.helm.tabs.select_after_close | integer | 0 | 0 = last used, 1 = the one below, 2 = the one above
related: new-tab-position, vertical-tabs
order: 8
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/tab-behaviour.patch
---

Chooses where Helm takes you when you close the tab you're on: the tab you used **Last**, **The one below**, or **The one above**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, next to **After closing a tab, go to**, pick **Last used**, **The one below** or **The one above**.
