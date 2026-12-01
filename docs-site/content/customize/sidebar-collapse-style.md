---
title: Sidebar collapse animation
kind: setting
synonyms: sidebar collapse, sidebar slide, sidebar fade, instant sidebar, hide sidebar animation
origin: helm
status: shipped
path: helm://settings/motion
menu: Settings > Motion > Effects > Sidebar collapse
default: On. The sidebar slides.
pref: helium.helm.look.collapse_style | integer | 0 | 0 = Slide, 1 = Fade, 2 = Instant. Settings has no control for it; the Chrome and Focus cards set Instant
related: collapse-sidebar, effects, customize-helm
order: 16
source: patches/helm/look/track3-prefs.patch
source: patches/helm/look/work-like-presets.patch
source: patches/helm/settings/one-control-per-setting.patch
---

Chooses whether the sidebar slides as it hides and comes back, or changes at once.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Motion** in the sidebar.
2. Under **Effects**, turn **Sidebar collapse** on to slide, or off to change at once.

## Good to know

- The **Chrome** and **Focus** cards in [[presets|Work like…]] make the sidebar change at once. Turning **Sidebar collapse** back on undoes that.
- Settings used to have a separate **Sidebar collapse** row with **Slide**, **Fade** and **Instant**. **Effects** is the one control now. **Fade** is only reachable through the pref, `helium.helm.look.collapse_style` set to 1.
- **Motion** set to **Off**, or **Reduce motion** in macOS, also makes it instant. See [[motion]].
- To hide or show the sidebar, see [[collapse-sidebar]].
