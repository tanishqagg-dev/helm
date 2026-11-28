---
title: Ask where to save each file
synonyms: ask where to save, choose folder for each download, save as dialog for downloads, prompt for download location, ask before downloading, pick location every time, rename file before download
origin: chromium
status: shipped
path: helm://settings/downloads
menu: Settings > Downloads > Ask where to save each file before downloading
default: Off
pref: download.prompt_for_download | boolean | false | true = show a save dialog for every download
related: download-location, show-downloads-when-done
order: 20
source: chrome/browser/resources/settings/downloads_page/downloads_page.html.ts:36
source: chrome/browser/download/download_prefs.cc:355
---

Turn this on and Helm shows a save window for each download, so you can pick the folder and name. With it off, files go straight to your download folder.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Downloads** in the sidebar.
3. Turn **Ask where to save each file before downloading** on or off.

## Good to know

- The folder used when this is off is set under **Location**. See [[download-location]].
