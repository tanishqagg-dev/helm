---
title: Motion character
kind: setting
synonyms: motion character, animation feel, springy, bouncy animations, snappy, less bouncy, overshoot, animation style
origin: helm
status: shipped
path: helm://settings/motion
menu: Settings > Motion > Motion > Motion character
default: Balanced
pref: helium.helm.look.motion_character | integer | 1 | 0 = Snappy, 1 = Balanced, 2 = Bouncy, 3 = macOS
related: motion, effects, customize-helm
order: 14
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Sets how movement feels when Helm animates: **Snappy**, **Balanced**, **Bouncy** or **macOS**. **macOS** never overshoots.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Motion** in the sidebar.
2. Under **Motion**, next to **Motion character**, pick **Snappy**, **Balanced**, **Bouncy** or **macOS**.

## Good to know

- **Motion** decides how much Helm animates; **Motion character** decides how it feels. See [[motion]].
- Helm used to call **macOS** "System". The **Apple native** look and the **Safari** card pick it.
- With **Motion** set to **Off**, or **Reduce motion** on in macOS, this has nothing to change.
