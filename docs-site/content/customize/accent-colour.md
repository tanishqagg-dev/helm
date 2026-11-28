---
title: Accent colour
kind: setting
synonyms: accent color, change colours, change colors, theme colour, tint, highlight colour, colour of tabs, custom colour, brand colour, make helm blue, make helm purple, colourful
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Accent colour
default: Helm (no accent, grayscale ink)
pref: browser.theme.user_color2 | integer | 0 | The colour as a signed 32-bit ARGB number, for example -12756226 for #3D5AFE. 0 means Helm's own colours.
related: colour-style, grayscale, light-and-dark, themes, customize-helm
order: 1
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/themes/theme_service.cc:325
---

Pick a colour and Helm recolours its tabs, toolbar, menus and its own pages to match. Leave it on **Helm** for the default grey ink look.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Accent colour**, click a swatch: **Helm**, **Signal**, **Violet**, **Rose**, **Ember**, **Sun**, **Mint**, **Ocean** or **Slate**.
3. For any other colour, click the last swatch and pick one.

## Good to know

- Picking a colour turns **Grayscale** off so the colour shows. Picking **Helm** turns it back on. See [[grayscale]].
- **Colour style** sets how strongly the colour tints Helm. See [[colour-style]].
- Websites keep their own colours.
