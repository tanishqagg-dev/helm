---
title: Colour from the page
kind: setting
synonyms: colour from website, colour follows site, adaptive colour, theme colour from page, accent follows website, site colour
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Colour > Colour from the page
default: Off
pref: helium.helm.look.accent_from_page | boolean | false | true takes the accent from the site you're on
related: accent-colour, custom-colours
order: 2
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
---

Lets the window colour follow the site you're on. Helm uses the colour the site asks browsers to use, and crossfades as you switch tabs.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Colour**, turn on **Colour from the page**.

## Good to know

- Sites that don't set a colour get your own **Accent colour**, which also comes back when you turn this off. See [[accent-colour]].
- With **Reduce motion** on in macOS, the colour changes without the fade.
