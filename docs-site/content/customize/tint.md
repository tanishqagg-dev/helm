---
title: Tint
kind: setting
synonyms: tint, colour strength, color intensity, sidebar colour, window colour, soft colour, rich colour, how colourful the sidebar is
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Tint
default: Standard
pref: helium.helm.look.tint | integer | 1 | 0 = Soft, 1 = Standard, 2 = Rich
related: accent-colour, colour-style, customize-helm
order: 6
source: patches/helm/look/council-look-prefs.patch
source: patches/helm/ui/council-address-ring.patch
---

Sets how strongly your accent colour fills the sidebar and the window: **Soft**, **Standard** or **Rich**. It changes at once.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Tint**, click **Soft**, **Standard** or **Rich**.

## Good to know

- It scales the soft gradient Helm paints with your colour. **Ink** has no gradient, so Tint changes nothing there.
- **Colour style** changes how the colour itself looks; **Tint** changes how much of it you see. See [[colour-style]].
