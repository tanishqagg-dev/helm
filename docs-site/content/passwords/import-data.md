---
title: Import from Chrome, Safari, Arc or another browser
kind: task
synonyms: import, import bookmarks, import history, import extensions, import settings, switch from Chrome, move from Chrome, switch from Safari, switch from Arc, import from Firefox, import from Brave, import from Edge, import from Zen, import from Dia, import from Comet, migrate, transfer bookmarks, bring my extensions over, Import Bookmarks and Settings
origin: helium
status: shipped
path: helm://settings/importData
menu: Settings > Profiles > Import bookmarks and settings
default: Nothing is imported until you ask
related: import-bookmarks-html, passwords, profiles
order: 30
source: chrome/browser/resources/settings/people_page/people_page.html.ts:67
source: chrome/browser/resources/settings/people_page/import_data_dialog.html.ts
source: chrome/browser/ui/cocoa/main_menu_builder.mm:72
source: chrome/browser/importer/chrome_importer_list.cc:54
source: chrome/browser/importer/importer_list.cc:232
source: chrome/browser/importer/importer_list.cc:257
source: chrome/common/importer/chrome_importer_utils.cc:192
source: chrome/browser/importer/extensions_import_helpers.cc:39
source: patches/helm/importer/arc-sidebar-reader.patch
---

Copies bookmarks, browsing history and extensions from another browser on your Mac into your current Helm profile. Passwords and autofill data are never imported.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Profiles** in the sidebar.
3. Click **Import bookmarks and settings**.
4. In **From:**, pick the browser and profile. Each profile shows as its own entry, such as "Google Chrome - Work".
5. Under **Select items to import:**, tick what you want.
6. Click **Import**.
7. When you see **Your bookmarks and settings are ready**, click **Done**.

You can open the same dialog from the menu bar: **Helm** > **Import Bookmarks and Settings…**.

## What each browser offers

| Browser | What you can import |
|---|---|
| Google Chrome (also Beta, Dev and Canary), Chromium, Microsoft Edge, Brave, Vivaldi, Opera, Arc, Dia, Perplexity Comet, Yandex, NAVER Whale | **Favorites/Bookmarks**, **Browsing history**, **Extensions** |
| Mozilla Firefox, Zen | **Favorites/Bookmarks**, **Browsing history** |
| Safari | **Favorites/Bookmarks** |

## Good to know

- Only browsers installed on your Mac appear in **From:**, and only the items that browser has show as boxes.
- Arc's sidebar (pinned tabs, folders and top apps) comes in as bookmarks here. Setup's **Bring your cargo** step can bring Arc's spaces as Helm spaces instead, and your sign-ins too. See [[setup]].
- Imported extensions install again from the Chrome Web Store, so they need **Proxy extension downloads and updates** on in Helm services.
- After a bookmark import, the dialog offers **Show bookmarks bar**.
- To import a bookmarks file someone exported, see [[import-bookmarks-html]].
