---
title: Location
synonyms: location permission, geolocation, block location, stop sites asking for location, stop sites asking where I am, share my location, location access, allow location for one site, unblock location, maps can't find me, location services, turn off location
origin: chromium
status: shipped
path: helm://settings/content/location
menu: Settings > Privacy and security > Site settings > Location
default: Sites can ask for your location, with Collapse unwanted requests (recommended)
pref: profile.content_settings.enable_quiet_permission_ui.geolocation | boolean | false | true = Collapse all requests in the address bar
related: site-settings, site-settings-one-site
order: 81
source: chrome/browser/resources/settings/site_settings/geolocation_page.html
source: chrome/browser/resources/settings/route.ts:90
source: components/content_settings/core/browser/content_settings_registry.cc:148
source: chrome/browser/permissions/quiet_notification_permission_ui_state.cc:19
source: chrome/browser/resources/settings/site_settings/site_list.ts:290
---

Controls whether websites can ask where you are, for maps, local news or nearby shops. By default sites can ask, and nothing is shared until you allow it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Location**.
5. Under **Default behavior**, pick **Sites can ask for your location** or **Don't allow sites to see your location**.
6. If sites can ask, pick how requests appear under **How to show requests**: **Collapse all requests in the address bar**, **Collapse unwanted requests (recommended)** or **Expand all requests**.

## Allow or block one site

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Turn **Location** on or off. If it isn't listed, click **Site settings** and pick **Allow** or **Block** next to **Location**.

## Good to know

- The **Location** page lists sites you've allowed or blocked, but you can't add sites there. Use the steps above. Click the delete button next to a site to remove its custom setting.
- macOS must also let Helm use your location. If it doesn't, the page shows "To use your location on these sites, give Helm access in system settings" with a link.
