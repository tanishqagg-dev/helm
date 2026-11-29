---
title: Accent colour
kind: setting
synonyms: graphite, default colour, grey blue, gradient window, arc gradient, accent color, change colours, change colors, theme colour, tint, highlight colour, colour of tabs, custom colour, brand colour, make helm blue, make helm purple, colourful
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Colour > Accent colour
default: Graphite, with the Tonal colour style
pref: browser.theme.user_color2 | integer | 0 | The colour as a signed 32-bit ARGB number, for example -10788240 for Graphite (#5B6270). New profiles start with Graphite. 0 means no accent (Ink).
related: colour-style, grayscale, light-and-dark, themes, customize-helm
order: 1
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/themes/theme_service.cc:325
source: patches/helm/look/colour-by-default.patch
source: patches/helm/look/graphite-default.patch
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/look/arc-gradient.patch
---

Pick a colour and Helm recolours its tabs, toolbar, menus and its own pages to match. Helm starts with Graphite, a cool grey-blue. **Ink** is the colourless grey look.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Colour**, next to **Accent colour**, click a swatch: **Graphite (default)**, **Violet**, **Signal**, **Rose**, **Ember**, **Sun**, **Mint**, **Ocean**, **Slate** or **Ink**.
3. For any other colour, click **Custom colour** and pick one.

The name of the colour you're using shows under **Accent colour**.

## Good to know

- With any colour but **Ink**, including the default Graphite, the window is one soft gradient of it, warmer at the top and cooler at the bottom. **Ink** and image themes keep a flat window. **Tint** sets how strong it is. See [[tint]].
- Picking a colour turns **Grayscale** off so the colour shows. Picking **Ink** turns it on. See [[grayscale]].
- **Reset** at the bottom of **Look** puts Graphite back, with **Undo** for 10 seconds. See [[customize-helm]].
- To let each site set the colour, see [[colour-from-the-page]]. To pick every colour yourself, see [[custom-colours]].
- **Colour style** sets how strongly the colour tints Helm. See [[colour-style]].
- Websites keep their own colours.
