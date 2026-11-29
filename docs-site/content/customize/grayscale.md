---
title: Grayscale
kind: setting
synonyms: grey, gray, black and white, colourless, no colour, ink look, monochrome, turn off colours, calm look
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Grayscale
default: Off. New profiles start with Graphite.
pref: browser.theme.is_grayscale2 | boolean | false | true draws Helm in greys
related: accent-colour, colour-style, light-and-dark, customize-helm
order: 3
source: patches/helm/look/make-helm-yours.patch
source: patches/helm/look/colour-by-default.patch
---

Draws Helm's tabs, toolbar and menus in greys, with no colour. Helm starts in colour; Grayscale is the calm, colourless alternative.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, turn **Grayscale** on or off.

## Good to know

- Picking an accent colour turns Grayscale off, and picking **Ink** turns it on. See [[accent-colour]].
- Helium starts new profiles in grayscale. Helm starts them in Graphite, a cool grey-blue, instead.
