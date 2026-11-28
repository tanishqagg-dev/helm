---
title: New tab page
kind: feature
synonyms: new tab, ntp, customise, customize, start page, home page, speed dial, blank tab, cmd t page, google style start page, newtab
origin: helm
status: shipped
path: helm://newtab
menu: New tab page > Customise (bottom right)
default: Helm's search page, with your most visited sites
helm: Helm draws its own new tab page, in the shape of google.com. There's no AI on it.
related: new-tab-search-card, new-tab-shortcuts, new-tab-background, search-from-the-new-tab-page, image-search-google-lens, app-icon
order: 1
source: webui/pages/newtab.html
source: webui/pages/newtab.js
source: patches/helm/ntp/native-new-tab-page.patch
source: patches/helm/ntp/ntp-owns-focus.patch
---

Helm's new tab page is a search page: the Helm mark, one search box, and a row of shortcuts to sites. The **Customise** button in the bottom right changes how it looks.

## Steps

1. Press <kbd>⌘T</kbd>, then <kbd>⏎</kbd> with nothing typed. (<kbd>⌘T</kbd> opens a search card first; see [[new-tab-search-card]].)
2. Click **Customise** in the bottom right corner.
3. Pick a background, choose which shortcuts show, and, in Helm, the app icon.
4. Close the panel with the ✕, <kbd>esc</kbd>, or a click outside it. Changes apply at once.

## What the Customise panel has

| Option | Choices |
|---|---|
| **Background** | Aurora (the Helm glow), Plain, Paper, or your own photo. Until you pick one, it follows your Mac: Paper in light mode, Aurora in dark mode. |
| **Shortcuts** | **My shortcuts** (you choose them) or **Most visited** (from your history), and **Show shortcuts** on or off. |
| **App icon** | Glow, Midnight, Paper, Ember, Ocean, Mono. See [[app-icon]]. |
| **Compact sidebar** | Only shows with vertical tabs. See [[compact-sidebar]]. |
| **Reset to default** | Puts the background and shortcuts back. |

## Good to know

- When a new tab page opens, the cursor is in its search box, not the address bar. Press <kbd>⌘L</kbd> to jump to the address bar, or <kbd>/</kbd> to come back to the box.
- The box has a steady ring in your accent colour.
- The background and shortcut choices are saved on this page, not in Settings, so they don't sync and **Reset settings** doesn't touch them. The app icon and compact sidebar are real Helm settings.
- More about each part: [[new-tab-shortcuts]], [[new-tab-background]], [[search-from-the-new-tab-page]].
