---
title: Make Helm yours
kind: setting
synonyms: reset appearance, reset look, reset colours, customize helm, customise helm, personalise, personalize, look and feel, style helm, helm look settings, appearance settings, make helm mine
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours
default: System mode, Graphite accent (Tonal), Grayscale off, Round corners, every toolbar button shown, Glow icon, command bar and new tab card on
related: light-and-dark, accent-colour, colour-style, grayscale, corner-style, toolbar-buttons, app-icon
order: 0
source: patches/helm/look/make-helm-yours.patch
source: patches/helm/look/colour-by-default.patch
source: patches/helm/command/new-tab-card.patch
source: patches/helm/look/council-round4-prefs.patch
source: patches/helm/look/graphite-default.patch
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts
source: patches/helm/ntp/ntp-council-round2.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/look/track3-prefs.patch
source: patches/helm/keyboard/every-command-sets-import.patch
---

**Make Helm yours** is the first card in **Appearance and behavior**. The **⋮** menu's **Appearance…** opens it too. It holds Helm's look in one place: light or dark, the accent colour, corners, toolbar buttons and the app icon, plus switches for the command bar and the new tab search card.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**. **Make Helm yours** is at the top.
3. Change any row. Everything except **Corners** applies at once.

## What's on it

| Row | Choices | Page |
|---|---|---|
| **Presets** | Helm, Colourful, Classic, Focus, Dense, Apple native, and your own | [[presets]] |
| **Style** | Helm, Apple native | [[apple-native-style]] |
| **Mode** | System, Light, Dark | [[light-and-dark]] |
| **Accent colour** | Graphite (default), Violet, Signal, Rose, Ember, Sun, Mint, Ocean, Slate, Ink, or **Custom colour**. The current colour's name shows underneath. | [[accent-colour]] |
| **Colour style** | Tonal, Neutral, Vibrant, Expressive | [[colour-style]] |
| **Grayscale** | On or off | [[grayscale]] |
| **Controls and selection** | Your colour, macOS accent | [[controls-accent]] |
| **Tint** | Soft, Standard, Rich | [[tint]] |
| **Sidebar material** | Gradient, Solid, System material | [[sidebar-material]] |
| **Icons** | Helm, SF Symbols | [[icons]] |
| **Density** | Compact, Standard, Spacious, System | [[tab-density]] |
| **Tab titles** | 1 line, 2 lines | [[tab-titles]] |
| **Size** | 100%, 110%, 125% | [[ui-size]] |
| **Increase contrast** | On or off | [[increase-contrast]] |
| **Corners** | Sharp, Standard, Round | [[corner-style]] |
| **Page frame** | Inset card, Edge to edge | [[rounder-corners]] |
| **Address ring** | Fluid, Accent, System | [[address-ring]] |
| **Address field** | Site, Full address, Full on hover | [[address-field-display]] |
| **Close buttons** | Hover, Selected, Always | [[close-buttons]] |
| **Motion** | System, Subtle, Off | [[motion]] |
| **Motion character** | Snappy, Balanced, Bouncy, System | [[motion-character]] |
| **Effects** | A switch for each animation | [[effects]] |
| **Sidebar collapse** | Slide, Fade, Instant | [[sidebar-collapse-style]] |
| **Favourites** | Grid, Strip, Hidden | [[favourites-layout]] |
| **Sidebar** | Left, Right | [[vertical-tabs-on-right]] |
| **Sidebar in full screen** | As in the window, Hidden, Shown | [[fullscreen-sidebar]] |
| **Toolbar in the sidebar** | On or off (vertical tabs) | [[compact-sidebar]] |
| **Peek at the sidebar from the edge** | On or off | [[edge-peek]] |
| **New Tab row in the sidebar** | On or off | [[new-tab-row]] |
| **New tabs open** | At the top, At the bottom, Next to this tab | [[new-tab-position]] |
| **After closing a tab, go to** | Last used, The one below, The one above | [[after-closing-a-tab]] |
| **Archive unused tabs** | Never, 12 hours, 1 day, 1 week | [[archive-unused-tabs]] |
| **Swipe a tab to** | Close it, Archive it, Pin it | [[swipe-a-tab]] |
| **Mac menu wording** | On or off | [[mac-menu-wording]] |
| **Toolbar** | Show, hide and reorder buttons | [[toolbar-buttons]] |
| **Command bar** | On or off (<kbd>⌘E</kbd>) | [[command-bar]] |
| **New tabs open as a search card** | On or off (<kbd>⌘T</kbd>) | [[new-tab-search-card]] |
| **App icon** | Glow, Midnight, Paper, Ember, Ocean, Mono | [[app-icon]] |

Settings changed since you applied a preset show a dot. See [[presets]].

## Reset appearance

At the bottom of **Make Helm yours**, **Reset appearance** puts Helm's look back to its defaults:

- **Colour:** Graphite, Tonal, Grayscale off, System mode, Controls and selection, Tint, Sidebar material.
- **Shape and size:** Corners, Page frame, Density, Tab titles, Size, Increase contrast, Icons, Address field.
- **Motion:** Motion, Motion character, Effects, Sidebar collapse, Address ring.
- **Sidebar and menus:** Favourites, Sidebar side, Sidebar in full screen, Close buttons, Mac menu wording, the Share button, Style and the app icon.

It leaves these alone:

- The tab rows (**New tabs open**, **After closing a tab, go to**, **Archive unused tabs**, **Swipe a tab to**). They're how Helm behaves, not how it looks.
- Your toolbar order. The toolbar editor has its own **Restore default toolbar**. See [[toolbar-buttons]].
- The on/off switches, such as **Command bar** and **Toolbar in the sidebar**.

1. Click **Reset** next to **Reset appearance**.
2. Changed your mind? The button turns into **Undo** for 10 seconds.

It doesn't touch the new tab page, which has its own **Reset new tab page** in its **Customise** panel. See [[new-tab-page]].

## Still to come

Tab and address bar styles are planned. See [[tab-style]] and [[address-bar-style]].
