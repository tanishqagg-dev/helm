---
title: Mac menu wording
kind: setting
synonyms: new private window, incognito name, mac menus, menu icons, share menu item, safari wording
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Make Helm yours > Mac menu wording
default: Off
pref: helium.helm.look.mac_menus | boolean | false | true uses Mac wording and drops the icon column
related: apple-native-style, browse-privately, customize-helm
order: 25
source: patches/helm/look/apple-native-presets-toolbar.patch
---

Uses the words a Mac app would: **New Private Window** instead of New Incognito Window, and **Share…** in the menus, with no column of icons in Helm's menu.

## Steps

1. Press <kbd>⌘,</kbd> and click **Appearance and behavior**.
2. Under **Make Helm yours**, turn on **Mac menu wording**.

## Good to know

- It only changes the words. An incognito window works the same either way. See [[browse-privately]].
