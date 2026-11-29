---
title: Rounder corners
kind: setting
synonyms: make it rounder, round corners, rounded corners, corner radius, pill address bar, rounded tabs, square corners, less round, sharp corners, rounded frame, rounded page
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Shape > Corners
default: Round, with the rounded frame around pages on
helm: Helm's Round style makes the address bar a pill and doubles most corners. Standard puts back Chromium's sizes.
pref: helium.helm.look.corner_radius | integer | -1 | Corner radius in points, 0 to 16; -1 follows helm.ui.corner_style
pref: helm.ui.corner_style | integer | 2 | 0 = Sharp, 1 = Standard, 2 = Round | local
pref: helium.browser.rounded_frame | boolean | true | true rounds the corners of the page area
related: corner-style, customize-helm, app-icon, compact-sidebar
order: 2
source: patches/helm/look/corner-style.patch
source: patches/helm/look/rounder-chrome.patch
source: patches/helm/look/round-icon-buttons.patch
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts
source: chrome/browser/ui/browser_ui_prefs.cc:141
---

Helm starts with its Round corner style: the address bar is a pill, and tabs, the toolbar, menus and dialogs have bigger corners than Chrome. Two settings control it, the corner style and the rounded frame around the page.

## Make Helm rounder or squarer

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Shape**, drag **Corners** towards **Round**, **Standard** or **Sharp**. It changes as you drag.

## Turn the rounded page frame on or off

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, next to **Page frame**, pick **Inset card** (the rounded frame) or **Edge to edge**. It changes at once.

## Corner sizes

| Part | Round (default, 12) | Standard (8) | Sharp (2) |
|---|---|---|---|
| Address bar | a full pill | 8 px | 4 px |
| Chips and icons in the address bar | 12 px | 6 px | 3 px |
| Tabs in the sidebar | 14 px | 8 px | 4 px |
| Toolbar and page area | 16 px | 8 px | 4 px |
| Menus | 16 px, with pill highlights | 8 px | 4 px |
| Toolbar buttons | circles (pills when they have a label) | Chromium's | Chromium's |
| Fields, buttons and bubbles | 6 to 24 px | 4 to 24 px | 2 to 8 px |

## Good to know

- **Standard** matches Chromium's sizes.
- See [[corner-style]] for the pref behind it.
