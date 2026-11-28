---
title: Where downloads go
synonyms: download location, download folder, downloads folder, change download location, where do downloads go, where are my downloads, save downloads to desktop, default download folder, download path, find downloaded files
origin: chromium
status: shipped
path: helm://settings/downloads
menu: Settings > Downloads > Location > Change
default: The Downloads folder in your home folder
pref: download.default_directory | filepath | "~/Downloads" | full path of the folder Helm saves to
related: ask-where-to-save, open-files-automatically, show-downloads-when-done
order: 10
source: chrome/browser/resources/settings/downloads_page/downloads_page.html.ts:14
source: chrome/browser/download/download_prefs.cc:376
---

Helm saves every download to one folder, your Downloads folder unless you pick another. Settings shows the folder's path under **Location**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Downloads** in the sidebar.
3. Next to **Location**, click **Change**.
4. Choose a folder in the window that opens.

## Find a file you downloaded

1. Choose **Window** > **Downloads** in the menu bar, or **Downloads** in the ⋮ menu.
2. Click **Show in Finder** next to the file.

## Good to know

- To pick a folder for each file instead, see [[ask-where-to-save]].
- Each profile has its own download folder setting.
