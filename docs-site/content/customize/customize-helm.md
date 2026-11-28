---
title: Make Helm yours
kind: setting
synonyms: customize helm, customise helm, personalise, personalize, look and feel, style helm, helm look settings, appearance settings, make helm mine
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours
default: System mode, Helm colours, Grayscale on, Round corners, every toolbar button shown, Glow icon
related: light-and-dark, accent-colour, colour-style, grayscale, corner-style, hide-toolbar-buttons, app-icon
order: 0
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts
---

**Make Helm yours** is the first card in **Appearance and behavior**. It holds Helm's look in one place: light or dark, the accent colour, corners, toolbar buttons and the app icon.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**. **Make Helm yours** is at the top.
3. Change any row. Everything except **Corners** applies at once.

## What's on it

| Row | Choices | Page |
|---|---|---|
| **Mode** | System, Light, Dark | [[light-and-dark]] |
| **Accent colour** | Helm, Signal, Violet, Rose, Ember, Sun, Mint, Ocean, Slate, or any colour | [[accent-colour]] |
| **Colour style** | Tonal, Neutral, Vibrant, Expressive | [[colour-style]] |
| **Grayscale** | On or off | [[grayscale]] |
| **Corners** | Sharp, Standard, Round | [[corner-style]] |
| **Toolbar buttons** | Back and forward, Reload, Extensions, Media controls, Profile, Menu | [[hide-toolbar-buttons]] |
| **App icon** | Glow, Midnight, Paper, Ember, Ocean, Mono | [[app-icon]] |

## Still to come

Tab and address bar styles. See [[tab-style]] and [[address-bar-style]].
