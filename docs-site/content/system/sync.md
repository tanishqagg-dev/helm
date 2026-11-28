---
title: Sync between devices
kind: setting
synonyms: sync, sync bookmarks, sync history, sync tabs, sync settings, chrome sync, google account, sign in to helm, use helm on two macs, backup bookmarks, helm sync
origin: helium
status: coming-soon
related: import-bookmarks-html, import-data, profiles
order: 50
source: helium-chromium/patches/series
source: chrome/browser/resources/settings/settings_menu/settings_menu.html
---

Helm doesn't sync bookmarks, history or settings between devices yet. It has no Google sign-in, so Chrome's sync isn't there either.

## What's coming

Helium, which Helm is built on, is building its own encrypted sync. Your data is encrypted on your Mac and stored by an extension you choose, so no server can read it. There's no switch for it in Settings yet.

## Until then

1. On the first Mac, open the bookmarks manager with <kbd>⌘⌥B</kbd>, click the **⋮** menu, and choose **Export bookmarks**.
2. Copy the file to the other Mac.
3. Import it there. See [[import-bookmarks-html]].
