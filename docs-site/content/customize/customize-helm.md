---
title: Make Helm yours
kind: setting
synonyms: reset appearance, reset look, reset colours, customize helm, customise helm, personalise, personalize, look and feel, style helm, helm look settings, appearance settings, make helm mine
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours
default: System mode, Graphite accent (Tonal), Grayscale off, Round corners, every toolbar button shown, Glow icon, command bar and new tab card on
related: light-and-dark, accent-colour, colour-style, grayscale, corner-style, hide-toolbar-buttons, app-icon
order: 0
source: patches/helm/look/make-helm-yours.patch
source: patches/helm/look/colour-by-default.patch
source: patches/helm/command/new-tab-card.patch
source: patches/helm/look/council-round4-prefs.patch
source: patches/helm/look/graphite-default.patch
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts
source: patches/helm/ntp/ntp-council-round2.patch
---

**Make Helm yours** is the first card in **Appearance and behavior**. It holds Helm's look in one place: light or dark, the accent colour, corners, toolbar buttons and the app icon, plus switches for the command bar and the new tab search card.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**. **Make Helm yours** is at the top.
3. Change any row. Everything except **Corners** applies at once.

## What's on it

| Row | Choices | Page |
|---|---|---|
| **Mode** | System, Light, Dark | [[light-and-dark]] |
| **Accent colour** | Graphite (default), Violet, Signal, Rose, Ember, Sun, Mint, Ocean, Slate, Ink, or **Custom colour**. The current colour's name shows underneath. | [[accent-colour]] |
| **Colour style** | Tonal, Neutral, Vibrant, Expressive | [[colour-style]] |
| **Grayscale** | On or off | [[grayscale]] |
| **Tint** | Soft, Standard, Rich | [[tint]] |
| **Density** | Compact, Standard, Spacious | [[tab-density]] |
| **Corners** | Sharp, Standard, Round | [[corner-style]] |
| **Address ring** | Fluid, Accent, System | [[address-ring]] |
| **Close buttons** | Hover, Selected, Always | [[close-buttons]] |
| **Motion** | System, Subtle, Off | [[motion]] |
| **Favourites** | Grid, Strip, Hidden | [[favourites-layout]] |
| **Sidebar** | Left, Right | [[vertical-tabs-on-right]] |
| **Toolbar buttons** | Back and forward, Reload, Extensions, Media controls, Profile, Menu | [[hide-toolbar-buttons]] |
| **App icon** | Glow, Midnight, Paper, Ember, Ocean, Mono | [[app-icon]] |
| **Toolbar in the sidebar** | On or off (vertical tabs) | [[compact-sidebar]] |
| **Peek at the sidebar from the edge** | On or off | [[edge-peek]] |
| **New Tab row in the sidebar** | On or off | [[new-tab-row]] |
| **Command bar** | On or off (<kbd>⌘E</kbd>) | [[command-bar]] |
| **New tabs open as a search card** | On or off (<kbd>⌘T</kbd>) | [[new-tab-search-card]] |

## Reset appearance

At the bottom of **Make Helm yours**, **Reset appearance** puts Helm's look back to its defaults: Graphite colour, System mode, Tonal colour style, Grayscale off, Round corners, and the default tint, density, address ring, close buttons, motion, favourites, sidebar side and app icon.

1. Click **Reset** next to **Reset appearance**.
2. Changed your mind? The button turns into **Undo** for 10 seconds.

It doesn't touch the new tab page, which has its own **Reset new tab page** in its **Customise** panel. See [[new-tab-page]].

## Still to come

Tab and address bar styles are planned. See [[tab-style]] and [[address-bar-style]].
