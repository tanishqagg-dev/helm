---
title: Favourites in the sidebar
kind: setting
synonyms: favourites, favorites, pinned tiles, favourites grid, favourites strip, hide favourites, hide pinned tabs, pinned sites at the top
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab rows > Favourites
default: Grid
pref: helium.helm.look.favourites | integer | 0 | 0 = Grid, 1 = Strip, 2 = Hidden
related: pinned-tabs, vertical-tabs, customize-helm
order: 12
source: patches/helm/look/council-round4-prefs.patch
---

Chooses how your pinned sites show at the top of the sidebar: as a **Grid** of tiles, a single **Strip**, or **Hidden**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab rows**, next to **Favourites**, click **Grid**, **Strip** or **Hidden**.

## Good to know

- **Strip** fits your favourites on one row only while each tile still has room. With many favourites in a narrow sidebar, it goes back to a grid.
- Pinned tabs stay pinned whichever you pick. See [[pinned-tabs]].
