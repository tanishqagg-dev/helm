---
title: New tab layout
kind: setting
synonyms: search only, hide helm logo, minimal new tab, centred new tab, left aligned new tab, left layout, just a search box, clean new tab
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
source: patches/helm/settings/new-tab-page-options.patch
---

Arrange the new tab page: **Centred**, **Left** (lined up on the left), or **Search only**, which shows just the search box.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Layout**, pick **Centred**, **Left** or **Search only**.
3. Turn **Show the Helm logo** on or off.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Next to **Layout**, pick **Centred**, **Left** or **Search only**. Under **Show**, tick or untick **Helm logo**.

## Good to know

- To keep the layout but drop the site tiles, set **Shortcuts** to **Hidden**. See [[new-tab-shortcuts]].
