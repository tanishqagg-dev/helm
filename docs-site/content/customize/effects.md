---
title: Effects
kind: setting
synonyms: effects, animations on or off, turn off press flash, selection slide, hover fade, new tab card animation, sidebar collapse animation, tab open animation
origin: helm
status: shipped
path: helm://settings/motion
menu: Settings > Motion > Effects
default: All on
pref: helium.helm.look.effects | integer | 127 | A bitmask, one bit per effect in the order listed (bit 0 = Selection slides between tabs ... bit 6 = Tabs open and close). 127 is all on.
related: motion, motion-character, sidebar-collapse-style, address-ring, customize-helm
order: 15
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/settings/one-control-per-setting.patch
---

Turns single animations on or off, so you can keep the ones you like and drop the rest.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Motion** in the sidebar.
2. Under **Effects**, turn each effect on or off.

## Good to know

- **Motion** set to **Off**, or **Reduce motion** in macOS, turns them all off whatever this says. See [[motion]].
- **Sidebar collapse** is the only control for the sidebar's animation. The **Chrome** and **Focus** cards turn it off. See [[sidebar-collapse-style]].
- For a calm, Mac-like feel, turn off **Press flash** and **Address ring settles on focus**. See [[apple-native-style]].
