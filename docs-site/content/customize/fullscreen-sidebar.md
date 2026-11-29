---
title: Sidebar in full screen
kind: setting
synonyms: full screen sidebar, hide sidebar in full screen, show sidebar in full screen, fullscreen tabs
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Sidebar in full screen
default: As in the window
pref: helium.helm.look.fullscreen_sidebar | integer | 0 | 0 = as in the window, 1 = Hidden, 2 = Shown
related: collapse-sidebar, customize-helm
order: 24
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Chooses whether the sidebar shows when Helm is full screen: **As in the window**, **Hidden** or **Shown**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, next to **Sidebar in full screen**, pick **As in the window**, **Hidden** or **Shown**.

## Good to know

- **View** > **Show Sidebar** reveals it either way. See [[collapse-sidebar]].
