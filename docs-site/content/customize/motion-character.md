---
title: Motion character
kind: setting
synonyms: motion character, animation feel, springy, bouncy animations, snappy, less bouncy, overshoot, animation style
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Motion character
default: Balanced
pref: helium.helm.look.motion_character | integer | 1 | 0 = Snappy, 1 = Balanced, 2 = Bouncy, 3 = System
related: motion, effects, customize-helm
order: 14
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Sets how movement feels when Helm animates: **Snappy**, **Balanced**, **Bouncy** or **System**.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Motion character**, pick one.

| Choice | Feel |
|---|---|
| **Snappy** | Quick, with no bounce |
| **Balanced** (default) | A little spring |
| **Bouncy** | Springier, with some overshoot |
| **System** | Like macOS: never overshoots |

## Good to know

- **Motion** decides how much Helm animates; **Motion character** decides how it feels. See [[motion]].
- With **Motion** set to **Off**, or **Reduce motion** on in macOS, this has nothing to change.
