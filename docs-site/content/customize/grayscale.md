---
title: Grayscale
kind: setting
synonyms: grey, gray, black and white, colourless, no colour, ink look, monochrome, turn off colours, calm look
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Grayscale
default: On for every new profile
pref: browser.theme.is_grayscale2 | boolean | false | true draws Helm in greys. New profiles start with true.
related: accent-colour, colour-style, light-and-dark, customize-helm
order: 3
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/themes/theme_service.cc:351
---

Draws Helm's tabs, toolbar and menus in greys, with no colour. It's how Helm looks out of the box.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, turn **Grayscale** on or off.

## Good to know

- Picking an accent colour turns Grayscale off, and picking **Helm** turns it back on. See [[accent-colour]].
- The pref's registered default is `false`, but Helm sets it to `true` when it creates a new profile.
