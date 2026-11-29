---
title: Sidebar collapse animation
kind: setting
synonyms: sidebar collapse, sidebar slide, sidebar fade, instant sidebar, hide sidebar animation
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Sidebar collapse
default: Slide
pref: helium.helm.look.collapse_style | integer | 0 | 0 = Slide, 1 = Fade, 2 = Instant
related: collapse-sidebar, effects, customize-helm
order: 16
source: patches/helm/look/track3-prefs.patch
---

Chooses how the sidebar hides and comes back: it **Slide**s, **Fade**s, or changes **Instant**ly.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, next to **Sidebar collapse**, pick **Slide**, **Fade** or **Instant**.

## Good to know

- To hide or show the sidebar, see [[collapse-sidebar]].
