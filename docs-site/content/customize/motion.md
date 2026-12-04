---
title: Motion
kind: setting
synonyms: animations, full motion, reduce motion, turn off animations, less animation, no animation, subtle motion, sliding highlights, calmer ui, motion sickness
origin: helm
status: shipped
path: helm://settings/motion
menu: Settings > Motion > Motion
default: Full
pref: helium.helm.look.motion | integer | 0 | 0 = Full (all motion, unless macOS Reduce motion is on), 1 = Subtle (fades and short moves, nothing slides or sweeps), 2 = Off
related: motion-character, effects, address-ring, accessibility, customize-helm
order: 11
source: patches/helm/look/council-round4-prefs.patch
source: patches/helm/ntp/glow-follows-motion.patch
source: webui/pages/glow.js
source: patches/helm/settings/look-page-glow-panels-new-tab.patch
---

Sets how much Helm animates: **Full**, **Subtle** or **Off**. It covers the sidebar's highlights, the address ring, the agent tab marks, the new tab card's flight, the first-run reveal and the new tab glow.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Motion** in the sidebar.
2. Under **Motion**, next to **Motion**, click **Full**, **Subtle** or **Off**.
3. Under **Effects**, the ticks show what plays now. Effects your choice stops are greyed out, with the reason above them.

## What each one does

| Choice | Effect |
|---|---|
| **Full** (default) | Helm's full motion, unless macOS says to reduce it |
| **Subtle** | Fades and short moves; the selection doesn't slide between tabs and the address ring doesn't sweep |
| **Off** | No animation |

## Good to know

- With **Reduce motion** on in macOS (System Settings > Accessibility > Display), Helm keeps gentle fades but stops anything that moves, whatever you pick here.
- Helm used to call **Full** "System". It still gives way to macOS's **Reduce motion**.
- On the new tab page, **Full** lets the glow drift with the pointer and breathe. **Subtle** keeps the glow still, as macOS's **Reduce motion** does, and the page only fades. **Off** animates nothing, not even the glow fading in. A change shows at once, even on a new tab that's already open. See [[new-tab-background]].
- **Moving glow** under **Effects** turns the new tab page's glow off on its own. It's the same switch as in **New tab page**, and both say the same thing. While Motion is **Subtle** or **Off**, or macOS's **Reduce motion** is on, the row says why the glow is holding still, and an on switch reads **On when Motion is Full**.
- Web pages have their own animations. This setting doesn't change them.
