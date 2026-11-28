---
title: Delete browsing data
kind: task
synonyms: clear browsing data, clear history, delete history, clear cache, empty cache, clear cookies, delete cookies, wipe history, erase browsing data, clear recent history, forget the last hour, cmd shift delete, cmd shift backspace, delete download history, cached images and files, clear autofill, clear website data, reset browser data, privacy cleanup
origin: chromium
status: shipped
path: helm://settings/clearBrowserData
menu: Settings > Privacy and security > Delete browsing data
default: Last hour, with Browsing history, Cookies and other site data, Cached images and files and Download history ticked
helm: Helm lists every kind of data at once. Chrome hides some behind Show more and adds a Google data link that Helm doesn't have.
pref: browser.clear_data.time_period | integer | 0 | 0 = Last hour, 1 = Last 24 hours, 2 = Last 7 days, 3 = Last 4 weeks, 4 = All time, 6 = Last 15 minutes
pref: browser.clear_data.browsing_history | boolean | true | Browsing history ticked
pref: browser.clear_data.cookies | boolean | true | Cookies and other site data ticked
pref: browser.clear_data.cache | boolean | true | Cached images and files ticked
pref: browser.clear_data.download_history | boolean | true | Download history ticked
pref: browser.clear_data.form_data | boolean | false | Autofill form data ticked
pref: browser.clear_data.site_settings | boolean | false | Site settings ticked
pref: browser.clear_data.hosted_apps_data | boolean | false | Hosted app data ticked
related: delete-data-on-exit, all-sites-data, on-device-site-data
order: 10
source: chrome/browser/resources/settings/clear_browsing_data_dialog/clear_browsing_data_dialog.html.ts
source: chrome/browser/resources/settings/clear_browsing_data_dialog/clear_browsing_data_dialog.ts:82
source: chrome/browser/resources/settings/clear_browsing_data_dialog/clear_browsing_data_time_picker.ts:95
source: components/browsing_data/core/pref_names.cc:22
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:34
source: chrome/browser/ui/cocoa/main_menu_builder.mm:69
source: helium-chromium/patches/helium/settings/clear-browsing-data-popup.patch
---

Deletes your history, cookies, cache and other data from a time range you pick. Press <kbd>⌘⇧⌫</kbd> in any window to open it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Delete browsing data**.
4. Stay on the **Delete now** tab.
5. Pick a time range, such as **Last 15 minutes** or **Last hour**. Click **More** for longer ranges, including **All time**.
6. Tick what to delete: **Browsing history**, **Cookies and other site data**, **Cached images and files**, **Download history**, **Autofill form data**, **Site settings** or **Hosted app data**.
7. Click **Delete from this device**.

A message at the bottom of the Settings page confirms when Helm is done.

## Good to know

- <kbd>⌘⇧⌫</kbd> opens the same box from any window, and so does **Helm** > **Delete Browsing Data…** in the menu bar.
- Deleting **Cookies and other site data** signs you out of most sites.
- **Site settings** resets the permissions and exceptions you've set for sites, such as a camera you allowed or pop-ups you blocked.
- Helm remembers your ticks and time range for next time.
- To delete data every time you quit, use the **Delete on exit** tab. See [[delete-data-on-exit]].
- To delete one site's data, see [[all-sites-data]].
