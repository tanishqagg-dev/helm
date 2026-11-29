---
title: Effects
kind: setting
synonyms: effects, animations on or off, turn off press flash, selection slide, hover fade, new tab card animation, sidebar collapse animation, tab open animation
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Effects
default: All on
pref: helium.helm.look.effects | integer | 127 | A bitmask, one bit per effect in the order listed (bit 0 = Selection slides between tabs ... bit 6 = Tabs open and close). 127 is all on.
related: motion, motion-character, address-ring, customize-helm
order: 15
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Turns single animations on or off, so you can keep the ones you like and drop the rest.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, under **Effects**, turn each effect on or off.

Each one is a separate switch:

- **Selection slides between tabs**
- **Hover fades**
- **Press flash**
- **Address ring settles on focus**
- **New tab card flies in**
- **Sidebar collapse**
- **Tabs open and close**

## Good to know

- **Motion** set to **Off**, or **Reduce motion** in macOS, turns them all off whatever this says. See [[motion]].
- The **Apple native** style turns off the press flash and the address ring's settle. See [[apple-native-style]].
