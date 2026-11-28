---
title: Change permissions for one site
kind: task
synonyms: site permissions, permissions for this site, per-site settings, page info, site info, site information, view site information, lock icon, padlock, tune icon, allow a site, block a site, unblock a site, whitelist a site, reset permissions, undo blocked permission, I blocked a site by mistake, website settings for one site
origin: chromium
status: shipped
path: helm://settings/content/siteDetails
menu: Address bar > View site information > Site settings
default: -
related: site-settings, all-sites-data, fingerprinting-protection, third-party-cookies
order: 71
source: chrome/browser/ui/views/location_bar/location_icon_state_helper.cc:151
source: chrome/browser/ui/views/page_info/page_info_main_view.cc:210
source: chrome/browser/ui/page_info/chrome_page_info_ui_delegate.cc:158
source: chrome/browser/resources/settings/site_settings/site_details.html
source: chrome/browser/resources/settings/site_settings/site_details.ts:285
source: chrome/browser/resources/settings/route.ts:46
source: components/page_info_strings.grdp:423
---

Lets one site use something you've blocked for others, or blocks one site from something the rest may use. Start from the site itself, with the icon at the left of the address bar.

## Steps

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Permissions the site has used or that you've changed are listed with a switch. Turn one on or off.
4. For every other permission, click **Site settings** at the bottom of the panel.
5. Next to a permission, open its menu and pick **Allow**, **Block** or **Ask**. The choices depend on the permission.

## Undo your changes for a site

1. Open the site's page as above, with **Site settings**.
2. Click **Reset permissions**.
3. Click **Reset** to confirm.

The site panel from the address bar also has a **Reset permission** or **Reset permissions** button when you've changed something.

## Good to know

- The same panel has **Cookies and site data**, where you can allow third-party cookies for the site, and **Fingerprinting protection**. See [[third-party-cookies]] and [[fingerprinting-protection]].
- The site's settings page also shows how much data it has stored. Click **Delete data** to remove it.
- You can open a site's page directly: `helm://settings/content/siteDetails?site=https://example.com`.
- Changes you make in an Incognito window last only until you close all Incognito windows.
