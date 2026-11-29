---
title: Tab close buttons
kind: setting
synonyms: close button, x on tabs, show close button, hide close button, close button always, tab x, close tab button
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab rows > Close buttons
default: Hover
pref: helium.helm.look.close_buttons | integer | 0 | 0 = Hover (on the tab under the pointer and the selected tab), 1 = Selected (only the selected tab), 2 = Always
related: vertical-tabs, customize-helm
order: 9
source: patches/helm/look/council-look-prefs.patch
source: patches/helm/ui/council-address-ring.patch
---

Chooses when tabs show their close button: **Hover** (on the tab you point at, and the selected one), **Selected** (only the selected tab) or **Always**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab rows**, next to **Close buttons**, click **Hover**, **Selected** or **Always**.

## Good to know

- A tab keeps room for its close button either way, so pointing at a tab never shifts its title.
- You can always close a tab with <kbd>⌘W</kbd>, or by swiping left on it with two fingers in the sidebar. See [[vertical-tabs]].
