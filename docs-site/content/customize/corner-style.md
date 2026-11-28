---
title: Corner style
kind: setting
synonyms: corners, corner radius, square corners, sharp corners, less rounded, more rounded, rounder, round corners, standard corners, like chrome corners
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Corners
default: Round
pref: helm.ui.corner_style | integer | 2 | 0 = Sharp, 1 = Standard (Chromium's), 2 = Round (Helm's) | local
related: rounder-corners, customize-helm
order: 4
source: patches/helm/look/corner-style.patch
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/prefs/browser_prefs.cc:1737
---

Choose how round Helm's windows, tabs, menus and address bar are: Round (Helm's look), Standard (Chromium's) or Sharp.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Corners**, click **Sharp**, **Standard** or **Round**.
3. Click **Restart** when Helm asks. Helm reads the corner style when it starts.

## Good to know

- [[rounder-corners]] lists the exact sizes for each style.
- The rounded frame around the page has its own switch, on the same page.
- This pref is browser-wide (Local State), so it's the same for every profile.
