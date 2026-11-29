---
title: Motion
kind: setting
synonyms: animations, reduce motion, turn off animations, less animation, no animation, subtle motion, sliding highlights, calmer ui, motion sickness
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Motion
default: System
pref: helium.helm.look.motion | integer | 0 | 0 = System (full motion), 1 = Subtle (fades only, nothing slides), 2 = Off
related: motion-character, effects, address-ring, accessibility, customize-helm
order: 11
source: patches/helm/look/council-round4-prefs.patch
---

Sets how much Helm animates: **System**, **Subtle** or **Off**. It covers the sidebar's highlights, the address ring, the agent tab marks, the new tab card's flight and the first-run reveal.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Motion**, click **System**, **Subtle** or **Off**.

## What each one does

| Choice | Effect |
|---|---|
| **System** (default) | Helm's full motion, unless macOS says to reduce it |
| **Subtle** | Things fade in and out, but nothing slides or flies |
| **Off** | No animation |

## Good to know

- With **Reduce motion** on in macOS (System Settings > Accessibility > Display), Helm keeps gentle fades but stops anything that moves, whatever you pick here.
- Web pages have their own animations. This setting doesn't change them.
