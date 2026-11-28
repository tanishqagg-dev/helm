---
title: Rounder corners
kind: setting
synonyms: make it rounder, round corners, rounded corners, corner radius, corner style, pill address bar, rounded tabs, square corners, less round, sharp corners, rounded frame
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Show a rounded frame around web contents
default: Round, with the rounded frame around pages on
helm: Helm rounds the address bar into a pill and uses bigger corners than Helium on tabs, the toolbar, menus and dialogs.
pref: helium.browser.rounded_frame | boolean | true | true rounds the corners of the page area
related: customize-helm, corner-style, app-icon, compact-sidebar
order: 2
source: patches/helm/look/rounder-chrome.patch
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts
source: chrome/browser/ui/browser_ui_prefs.cc:141
---

Helm is rounder than Chrome and Helium: the address bar is a pill, and tabs, the toolbar, menus and dialogs have bigger corners. One switch in Settings controls the rounded frame around the page itself.

## Turn the rounded page frame on or off

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**.
3. Turn **Show a rounded frame around web contents** on or off.

## What Helm rounds

| Part | Helium | Helm |
|---|---|---|
| Address bar | 8 px corners | a full pill |
| Chips and icons in the address bar | 6 px | 12 px |
| Tabs in the sidebar | 8 px | 12 px |
| Toolbar and page area | 8 px | 16 px |
| Menus, fields and bubbles | 4 to 16 px | 6 to 20 px |

## Good to know

- **Make Helm yours** has a **Corners** choice (Sharp, Standard, Round). Helm saves it, but this build always draws Round. See [[corner-style]].
