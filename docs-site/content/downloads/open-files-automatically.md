---
title: Open certain file types automatically
synonyms: auto-open downloads, open files after downloading, always open files of this type, stop opening files automatically, PDFs open by themselves, clear auto-open, open when done, Always Open With System Viewer
origin: chromium
status: shipped
path: helm://settings/downloads
menu: Settings > Downloads > Open certain file types automatically after downloading > Delete
default: No file types
pref: download.extensions_to_open | string | "" | file extensions Helm opens right after downloading, separated by colons
related: download-location, show-downloads-when-done
order: 30
source: chrome/browser/resources/settings/downloads_page/downloads_page.html.ts:41
source: chrome/browser/download/download_prefs.cc:359
source: chrome/browser/download/download_prefs.cc:614
source: chrome/browser/download/download_ui_context_menu.cc:160
source: chrome/browser/download/download_ui_context_menu.cc:480
source: chrome/browser/ui/views/download/bubble/download_bubble_row_view.cc:918
---

Helm can open a type of file, such as `.ics` calendar invites, the moment it finishes downloading. You turn this on per file type from a download, and turn it all off again in Settings.

## Open a file type automatically

1. Download a file of that type.
2. Click the downloads button in the toolbar.
3. Right-click the file.
4. Choose **Always Open Files of This Type**. For a PDF the item may read **Always Open With System Viewer** instead.

## Stop opening files automatically

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Downloads** in the sidebar.
3. Next to **Open certain file types automatically after downloading**, click **Delete**.

## Good to know

- The Settings row only appears once you've set at least one file type.
- **Delete** clears every file type at once. To stop just one, right-click a download of that type and choose the same item again to untick it.
