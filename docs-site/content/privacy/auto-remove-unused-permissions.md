---
title: Automatically remove permissions from unused sites
synonyms: permissions removed, permission revoked, unused site permissions, safety check permissions, site lost camera permission, stop removing permissions, keep permissions, auto revoke permissions, permissions reset by themselves
origin: chromium
status: shipped
path: helm://settings/content
menu: Settings > Privacy and security > Site settings > Automatically remove permissions from unused sites
default: On
pref: safety_hub.unused_site_permissions_revocation.enabled | boolean | true | true = remove permissions from sites you haven't visited recently
related: site-settings, site-settings-one-site
order: 73
source: chrome/browser/resources/settings/site_settings/site_settings_page.html:65
source: chrome/browser/ui/safety_hub/safety_hub_prefs.cc:37
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:3179
source: chrome/app/settings_chromium_strings.grdp:184
source: chrome/browser/resources/settings/route.ts:29
---

Removes the permissions you gave a site, such as camera or location, if you haven't visited it recently. It doesn't stop notifications. It's on by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Scroll to the bottom and turn **Automatically remove permissions from unused sites** on or off.

## Good to know

- When Helm has removed permissions, a box at the top of **Site settings** says how many sites were affected.
- A site whose permission was removed asks again next time it needs it.
- Chrome lists removed permissions in Safety Check. Helium removed that page, so this switch and the box are all Helm has.
