---
title: Accent colour
kind: setting
synonyms: gradient window, arc gradient, accent color, change colours, change colors, theme colour, tint, highlight colour, colour of tabs, custom colour, brand colour, make helm blue, make helm purple, colourful
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Accent colour
default: Violet, with the Tonal colour style
pref: browser.theme.user_color2 | integer | 0 | The colour as a signed 32-bit ARGB number, for example -8700929 for Violet (#7B3BFF). New profiles start with Violet. 0 means no accent (Ink).
related: colour-style, grayscale, light-and-dark, themes, customize-helm
order: 1
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/themes/theme_service.cc:325
source: patches/helm/look/colour-by-default.patch
source: patches/helm/look/arc-gradient.patch
---

Pick a colour and Helm recolours its tabs, toolbar, menus and its own pages to match. Helm starts with Violet. **Ink** is the colourless grey look.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Accent colour**, click a swatch: **Violet**, **Signal**, **Rose**, **Ember**, **Sun**, **Mint**, **Ocean**, **Slate** or **Ink**.
3. For any other colour, click the last swatch and pick one.

## Good to know

- With a colour picked, the window is one soft gradient of it, warmer at the top and cooler at the bottom. **Ink** and image themes keep a flat window.
- Picking a colour turns **Grayscale** off so the colour shows. Picking **Ink** turns it on. See [[grayscale]].
- Resetting the theme puts Violet back.
- **Colour style** sets how strongly the colour tints Helm. See [[colour-style]].
- Websites keep their own colours.
