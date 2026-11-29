---
title: Size
kind: setting
synonyms: bigger sidebar, larger ui, bigger toolbar, ui size, interface size, make helm bigger, make helm smaller, larger menus, size slider, scale ui
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Shape > Size
default: 100%
pref: helium.helm.look.ui_size | integer | 100 | 80 to 150 (per cent), in steps of 5
related: page-zoom, tab-density, interface-density, customize-helm
order: 19
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/look/track3-prefs.patch
---

Makes Helm's own sidebar, toolbar and menus smaller or bigger, from 80% to 150%. Web pages keep their own zoom.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Shape**, drag the **Size** slider.

## Good to know

- To make web pages bigger instead, see [[page-zoom]].
