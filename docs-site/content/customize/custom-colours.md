---
title: Custom colours
kind: setting
synonyms: custom colours, custom colors, own colours, background colour, text colour, highlight colour, pick every colour, colour scheme
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Colour > Custom colours…
default: Off
pref: helium.helm.look.custom_colors | dictionary | {} | Your own colours as signed 32-bit ARGB numbers, keyed background, foreground, highlight and accent. Empty means off.
related: accent-colour, colour-from-the-page, tint
order: 3
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track5-prefs.patch
source: patches/helm/look/council-colour.patch
---

Pick Helm's colours yourself: the background, the text, the highlight and the accent.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Colour**, click **Custom colours…**.
3. Choose any of the four colours:

| Colour | Paints |
|---|---|
| **Background** | The window frame and toolbar |
| **Foreground** | Tab text and toolbar icons |
| **Accent** | The accent and focus rings |
| **Highlight** | The selected row in the sidebar |

## Good to know

- A colour you leave unset keeps Helm's.
- A custom background turns off the window gradient, so it reads flat.
- Clearing your custom colours goes back to your **Accent colour**. See [[accent-colour]].
