---
title: Corners
kind: setting
synonyms: corners, corner radius, square corners, sharp corners, less rounded, more rounded, rounder, round corners, standard corners, corner slider
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Shape > Corners
default: Round (12 points)
pref: helium.helm.look.corner_radius | integer | -1 | Corner radius in points, 0 to 16. -1 follows the older corner style setting.
pref: helm.ui.corner_style | integer | 2 | 0 = Sharp, 1 = Standard, 2 = Round. Kept in step with the slider for anything that still reads it. | local
related: rounder-corners, customize-helm
order: 4
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
source: patches/helm/look/corner-style.patch
---

Choose how round Helm's windows, tabs, menus and address bar are, with a slider from square to round.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Shape**, drag the **Corners** slider. It has three named stops: **Sharp**, **Standard** (Chromium's sizes) and **Round** (Helm's).

## Good to know

- Corners change as you drag. Between the stops, sizes blend, and the address field turns into a pill from 10 points up.
- [[rounder-corners]] lists the sizes at each stop.
- The rounded frame around the page is a separate setting, **Page frame**, in **Sidebar & tabs**.
