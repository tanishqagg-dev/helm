---
title: Helm's look settings
kind: setting
synonyms: make helm yours, customize helm, customise helm, look, appearance, personalise, personalize, look and feel, style helm, reset appearance, reset look, reset colours, where are the look settings
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look
default: Graphite, System mode, Round corners, 100% size, Glow icon
related: presets, accent-colour, sidebar-material, corner-style, vertical-tabs, toolbar-buttons, motion
order: 0
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/ntp/ntp-council-round2.patch
---

Helm's own look settings are spread over a few pages in Settings, one per topic. **Look** holds colour, material, shape and the app icon. The **⋮** menu's **Appearance…** opens it.

## Where everything is

| Settings page | Sections | Pages here |
|---|---|---|
| **Look** | Work like…, Colour, Material, Shape, App icon, Reset | [[presets]], [[accent-colour]], [[light-and-dark]], [[colour-style]], [[controls-accent]], [[tint]], [[grayscale]], [[colour-from-the-page]], [[custom-colours]], [[sidebar-material]], [[corner-style]], [[ui-size]], [[icons]], [[app-icon]] |
| **Sidebar & tabs** | Layout, Tab rows, Tab behaviour, Showing and hiding | [[browser-layouts]], [[spaces]], [[vertical-tabs-on-right]], [[compact-sidebar]], [[tabs-along-the-bottom]], [[sidebar-and-tab-width]], [[tab-density]], [[tab-titles]], [[close-buttons]], [[favourites-layout]], [[new-tab-row]], [[new-tab-position]], [[after-closing-a-tab]], [[swipe-a-tab]], [[archive-unused-tabs]], [[fullscreen-sidebar]], [[rounder-corners]], [[side-panel-position]], [[edge-peek]], [[frameless-mode]], [[tab-hover-previews]] |
| **Toolbar & address** | Toolbar, Home button, Address field, New tabs, Bookmarks bar | [[toolbar-buttons]], [[button-labels]], [[home-button]], [[address-field-display]], [[address-ring]], [[address-bar-options]], [[address-bar-url]], [[command-bar]], [[new-tab-search-card]], [[bookmarks-bar]] |
| **Motion** | Motion, Effects (with the new tab page's Moving glow) | [[motion]], [[motion-character]], [[sidebar-collapse-style]], [[effects]], [[new-tab-background]] |
| **New tab page** | New tab page | [[new-tab-background]], [[new-tab-page]], [[new-tab-shortcuts]] |
| **Keyboard & commands** | Keyboard shortcuts, Menus | [[change-keyboard-shortcuts]], [[command-bar]], [[copy-link-shortcut]], [[save-page]], [[shift-right-click]], [[mac-menu-wording]], [[right-click-menus]] |
| **Website content** | Font size, fonts, page zoom, page filters, protected content | [[font-size]], [[fonts]], [[page-zoom]], [[page-filters]], [[site-protected-content]] |

**Increase contrast** is on the **Accessibility** page. See [[increase-contrast]].

## Reset

At the bottom of **Look**, **Reset** puts Helm's look back to its defaults:

- **Colour:** Graphite, Tonal, Grayscale off, System mode, Controls and selection, Tint, Sidebar material.
- **Shape and size:** Corners, Page frame, Density, Tab titles, Size, Increase contrast, Icons, Address field.
- **Motion:** Motion, Motion character, Effects (Sidebar collapse included), Address ring.
- **Sidebar and menus:** Favourites, Sidebar side, Sidebar in full screen, Close buttons, Mac menu wording, the Share button, Style and the app icon.

It leaves these alone:

- The tab rows (**New tabs open**, **After closing a tab, go to**, **Archive unused tabs**, **Swipe a tab to**). They're how Helm behaves, not how it looks.
- Your toolbar order. The toolbar editor has its own **Reset**. See [[toolbar-buttons]].
- The on/off switches, such as **Command bar** and **Toolbar in the sidebar**.

1. Click **Reset** next to **Reset appearance**.
2. Changed your mind? The button turns into **Undo** for 10 seconds.

It doesn't touch the new tab page, which has its own **Reset new tab page** in its **Customise** panel. See [[new-tab-page]].

## Good to know

- Each setting has exactly one row in Settings now. Older Chromium and Helium rows that did the same thing are gone.
- Settings reopens on the page you used last.
