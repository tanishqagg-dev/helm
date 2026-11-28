---
title: Import bookmarks from an HTML file
kind: task
synonyms: import bookmarks file, bookmarks.html, import exported bookmarks, restore bookmarks from a file, Netscape bookmark file, bookmarks backup, load bookmarks
origin: chromium
status: shipped
path: helm://settings/importData
menu: Settings > Profiles > Import bookmarks and settings > Bookmarks HTML File
default: -
related: import-data
order: 40
source: chrome/browser/resources/settings/people_page/import_data_dialog.html.ts:29
source: chrome/browser/resources/settings/people_page/import_data_dialog.ts:170
source: chrome/browser/importer/importer_list.cc:251
---

Every browser can export its bookmarks as an HTML file. Helm can read that file and add the bookmarks to your profile.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Profiles** in the sidebar.
3. Click **Import bookmarks and settings**.
4. In **From:**, choose **Bookmarks HTML File**.
5. Click **Choose File**.
6. Pick the `.html` file in the window that opens.

## Good to know

- The menu bar route works too: **Helm** > **Import Bookmarks and Settings…**.
- To copy straight from another browser instead of a file, see [[import-data]].
