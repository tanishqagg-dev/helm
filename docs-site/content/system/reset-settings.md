---
title: Reset settings
kind: task
synonyms: reset Helm, reset browser, restore defaults, factory reset, start fresh, undo my changes, fix a hijacked search engine, search engine changed by itself, reset startup page, Restore settings to their original defaults
origin: chromium
status: shipped
path: helm://settings/reset
menu: Settings > Reset settings > Restore settings to their original defaults
default: -
related: default-search-engine, on-startup, manage-extensions
order: 120
source: chrome/browser/resources/settings/reset_page/reset_page.html.ts:14
source: chrome/browser/resources/settings/reset_page/reset_profile_dialog.html.ts
source: chrome/app/chromium_strings.grd:428
source: helium-chromium/patches/inox-patchset/modify-default-prefs.patch
source: components/search_engines/template_url_prepopulate_data.cc:362
---

Puts your startup page, new tab page, search engine and pinned tabs back the way Helm ships them. It also turns off your extensions and deletes cookies and other temporary site data. Bookmarks and history stay.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Reset settings** in the sidebar.
3. Click **Restore settings to their original defaults**.
4. Read the list in the **Reset settings?** dialog.
5. Click **Reset settings**.

## Good to know

- Your search engine goes back to Google.
- Extensions are turned off, not removed. Turn back on the ones you want at helm://extensions. See [[manage-extensions]].
- Deleting cookies signs you out of most sites.
- The dialog has a box to report your current settings. It starts unticked, and you can leave it that way.
- Reset only affects the profile you're in.
