---
title: Site data and cookies
synonyms: on-device site data, cookies, first-party cookies, block all cookies, disable cookies, turn off cookies, delete cookies when I close helm, clear cookies on exit, keep me signed in, stay logged in, session cookies, local storage, stop sites saving data, allow cookies for one site, cookie whitelist, cookie exceptions
origin: chromium
status: shipped
path: helm://settings/content/siteData
menu: Settings > Privacy and security > Site settings > Additional content settings > On-device site data
default: Allow sites to save data on your device
related: third-party-cookies, delete-data-on-exit, all-sites-data
order: 31
source: chrome/browser/resources/settings/site_settings/site_data.html
source: chrome/browser/resources/settings/route.ts:114
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:553
source: components/content_settings/core/browser/content_settings_registry.cc:88
source: patches/helm/core/settings-without-google.patch
---

Controls whether sites can save cookies and other data on your Mac, and whether Helm deletes that data when you close all windows. Sites can save data by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **On-device site data**.
6. Under **Default behavior**, pick one:
   - **Allow sites to save data on your device**
   - **Delete data sites have saved to your device when you close all windows**
     Sites will probably work as expected. You'll be signed out of most sites when you close all Helm windows.
   - **Don't allow sites to save data on your device (not recommended)**

If you pick the last one, Helm warns that sites may stop working. Click **Turn off** to confirm.

## Set it for one site

1. On the **On-device site data** page, under **Customized behaviors**, find the list you want:
   - **Allowed to save data on your device**
   - **Always delete site data from your device when you close Helm**
   - **Not allowed to save data on your device**
2. Click **Add** next to it.
3. Type the site. `[*.]example.com` covers every subdomain.
4. Click **Add**.

## Good to know

- To stay signed in to a few sites and forget the rest, pick **Delete data sites have saved to your device when you close all windows**, then add the sites you trust to **Allowed to save data on your device**.
- Blocking all site data signs you out of sites and can break features that rely on it, such as shopping carts.
- Third-party cookies have their own page. See [[third-party-cookies]].
- To delete history and cache on quit too, see [[delete-data-on-exit]].
