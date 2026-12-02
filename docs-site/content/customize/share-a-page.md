---
title: Share a page
kind: feature
synonyms: share, share button, airdrop, send link, share to messages, share sheet, share via mail, copy link to share
origin: helm
status: shipped
menu: ⋮ menu > Share…
default: In the ⋮ menu; the toolbar button is off
pref: helium.helm.look.share_button | boolean | false | true adds a Share button to the toolbar
related: toolbar-buttons, copy-link-shortcut, mac-menu-wording
order: 26
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/ui/track7-toolbar-editor.patch
---

Send the page you're on with the macOS share menu: AirDrop, Messages, Mail, Notes and the rest.

## Steps

1. Click the **⋮** menu and choose **Share…**.
2. Pick where to send the page.

## Good to know

- For a Share button in the toolbar, add **Share** from the toolbar editor's palette. It sits after the address field, and you can move it. See [[toolbar-buttons]].
- To copy the page's address instead, press <kbd>⌘⇧C</kbd>. See [[copy-link-shortcut]].
