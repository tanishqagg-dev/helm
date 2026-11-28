---
title: See and delete what sites have stored
kind: task
synonyms: all sites, site data, storage used by sites, delete one site's cookies, clear cookies for one site, remove site data, delete data for a website, which sites store data, site storage, local storage, forget this site, see all site data and permissions
origin: chromium
status: shipped
path: helm://settings/content/all
menu: Settings > Privacy and security > Site settings > View permissions and data stored across sites
default: -
related: site-settings-one-site, clear-browsing-data, on-device-site-data
order: 72
source: chrome/browser/resources/settings/site_settings/all_sites.html
source: chrome/browser/resources/settings/site_settings/site_settings_page.html:27
source: chrome/browser/resources/settings/site_settings/site_details.html
source: chrome/browser/resources/settings/route.ts:45
---

Lists every site that has stored data or has custom permissions in Helm, with how much space each uses. From here you can delete one site's data without touching the rest.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **View permissions and data stored across sites**.
5. Use **Sort by** to order the list by **Most visited**, **Data stored** or **Name**, or type in the search box.
6. Click a site to open its page.
7. Click **Delete data**, then **Delete** to confirm.

## Good to know

- Deleting a site's data signs you out of it, including in open tabs.
- Any offline data the site saved is deleted too.
- To delete data for every site at once, see [[clear-browsing-data]].
- The **Third-party cookies** page links here through **See all site data and permissions**.
