---
title: Delete browsing data when you quit
synonyms: clear history on exit, clear cookies on exit, delete on exit, clear data on close, clear cache when closing, delete history automatically, auto delete history, forget everything when I quit, wipe on close, clear on shutdown, clear data on quit, stop clearing on exit
origin: helium
status: shipped
path: helm://settings/clearBrowserData
menu: Settings > Privacy and security > Delete browsing data > Delete on exit
default: Nothing is deleted on exit
helm: Chrome has no Delete on exit tab. Helium added it.
pref: browser.clear_data.browsing_history_on_exit | boolean | false | Delete browsing history on exit
pref: browser.clear_data.cookies_on_exit | boolean | false | Delete cookies and other site data on exit
pref: browser.clear_data.cache_on_exit | boolean | false | Delete cached images and files on exit
pref: browser.clear_data.download_history_on_exit | boolean | false | Delete download history on exit
pref: browser.clear_data.site_settings_on_exit | boolean | false | Delete site settings on exit
pref: browser.clear_data.hosted_apps_data_on_exit | boolean | false | Delete hosted app data on exit
related: clear-browsing-data, on-device-site-data
order: 11
source: chrome/browser/resources/settings/clear_browsing_data_dialog/clear_browsing_data_dialog.ts:103
source: chrome/browser/resources/settings/clear_browsing_data_dialog/clear_browsing_data_dialog.html.ts
source: components/browsing_data/core/pref_names.cc:39
source: helium-chromium/patches/helium/core/clear-data-on-exit.patch
source: helium-chromium/patches/helium/settings/clear-data-on-exit-settings.patch
---

Deletes the kinds of data you pick every time you close the last window of your profile. Nothing is deleted this way until you turn it on.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Delete browsing data**.
4. Click the **Delete on exit** tab.
5. Tick what to delete: **Browsing history**, **Cookies and other site data**, **Cached images and files**, **Download history**, **Site settings** or **Hosted app data**.
6. Click **Save**.

To stop, untick everything on the same tab and click **Save**.

## Good to know

- Quitting Helm with <kbd>⌘Q</kbd> closes every window, so it counts.
- **Autofill form data** isn't on this tab. Delete it by hand from the **Delete now** tab.
- Want to stay signed in to a few sites while the rest forget you? Use [[on-device-site-data]] instead. Pick **Delete data sites have saved to your device when you close all windows** and add the sites you trust to **Allowed to save data on your device**.
