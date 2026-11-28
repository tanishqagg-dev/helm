---
title: Colour style
kind: setting
synonyms: color style, colour variant, tonal, neutral, vibrant, expressive, how colourful, tint strength, colour intensity
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Colour style
default: Tonal (new profiles start with it set)
pref: browser.theme.color_variant2 | integer | 0 | 0 = follow the default (shown as Tonal), 1 = Tonal, 2 = Neutral, 3 = Vibrant, 4 = Expressive. New profiles start with 1.
related: accent-colour, grayscale, customize-helm
order: 2
source: patches/helm/look/make-helm-yours.patch
source: chrome/browser/themes/theme_service.cc:327
---

Sets how strongly your accent colour tints Helm, from a light wash to bold colour.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Colour style**, click **Tonal**, **Neutral**, **Vibrant** or **Expressive**.

## Good to know

- It only shows a difference once you've picked an accent colour. See [[accent-colour]].
