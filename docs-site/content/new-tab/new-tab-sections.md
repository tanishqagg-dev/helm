---
title: Recently closed and reading list on the new tab page
kind: setting
synonyms: recently closed, reopen closed tab from new tab, reading list, read later, saved for later, new tab sections
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise > Sections
default: Both off
related: new-tab-page, reopen-closed-tab
order: 5
source: webui/pages/newtab.html
source: webui/pages/newtab.js
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/settings/new-tab-page-options.patch
---

Two optional lists for the new tab page: **Recently closed**, to get back a tab or window you closed, and **Reading list**, for pages you saved to read later.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Sections**, turn on **Recently closed**, **Reading list**, or both.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Under **Show**, tick or untick **Recently closed** and **Reading list**.

## Good to know

- **Recently closed** shows up to five tabs or windows, only real web pages, each address once. One click brings one back. <kbd>⌘⇧T</kbd> does the same for the last one. See [[reopen-closed-tab]].
- **Reading list** shows your unread pages, up to five, and hides itself when there's nothing saved.
