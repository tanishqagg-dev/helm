---
title: New tab layout
kind: setting
synonyms: search only, hide helm logo, minimal new tab, centred new tab, left aligned new tab, left layout, just a search box, clean new tab, tile size, shortcut columns, shortcuts per row, bigger shortcuts
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise > Layout
default: Centred, with the Helm logo
related: new-tab-page, new-tab-shortcuts, new-tab-sections
order: 4
source: webui/pages/newtab.html
source: webui/pages/newtab.js
source: webui/pages/boot.js
source: patches/helm/settings/new-tab-page-options.patch
pref: helium.helm.ntp.settings | dictionary | {} | Among the Customise choices: `layout` ("centred", "leading" or "minimal"), `logo`, and for the shortcuts `rows` (1, 2, 3, or 0 for all), `cols` ("auto" or 4 to 8) and `size` ("small", "medium" or "large")
---

Arrange the new tab page: **Centred**, **Left** (lined up on the left), or **Search only**, which shows just the search box.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Layout**, pick **Centred**, **Left** or **Search only**.
3. Turn **Show the Helm logo** on or off.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Next to **Layout**, pick **Centred**, **Left** or **Search only**. Under **Show**, tick or untick **Helm logo**.

## Shortcut columns and size

Under **Shortcuts** in **Customise**:

- **Auto** or **4** to **8** sets how many shortcuts sit in a row. **Auto** fits six medium tiles, seven small or five large, and wraps in a narrow window.
- **Small**, **Medium** or **Large** sets the tile size. Medium is Helm's usual 92 point tile.
- **1 row**, **2 rows**, **3 rows** or **All** sets how many rows show. With **All**, the page scrolls if the tiles don't fit.

With **Left**, the tiles and group names line up on the left too. See [[new-tab-shortcuts]].

## Good to know

- To keep the layout but drop the site tiles, set **Shortcuts** to **Hidden**. See [[new-tab-shortcuts]].
