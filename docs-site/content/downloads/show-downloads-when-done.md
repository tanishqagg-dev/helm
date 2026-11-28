---
title: Show downloads when they're done
synonyms: downloads bubble, download popup, download panel, stop download popup, hide download notification, download finished popup, downloads keep popping up, show recent downloads
origin: chromium
status: shipped
path: helm://settings/downloads
menu: Settings > Downloads > Show downloads when they're done
default: On
pref: download_bubble.partial_view_enabled | boolean | true | false = the downloads bubble only opens when you click the downloads button
related: download-location, open-files-automatically
order: 40
source: chrome/browser/resources/settings/downloads_page/downloads_page.html.ts:52
source: chrome/browser/download/download_prefs.cc:368
source: chrome/browser/ui/webui/settings/settings_ui.cc:461
---

When a download finishes, Helm opens the downloads bubble by itself so you can see the file. Turn this off and the bubble stays shut until you click the downloads button.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Downloads** in the sidebar.
3. Turn **Show downloads when they're done** off or on.

## Good to know

- All your downloads are listed at helm://downloads. Open it with **Window** > **Downloads** in the menu bar.
