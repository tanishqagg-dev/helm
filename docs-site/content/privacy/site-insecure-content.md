---
title: Insecure content
synonyms: mixed content, insecure content, http content on https page, allow insecure content, load unsafe scripts, images not loading on secure site, mixed content blocked
origin: chromium
status: shipped
path: helm://settings/content/insecureContent
menu: Settings > Privacy and security > Site settings > Additional content settings > Insecure content
default: Insecure content is blocked by default on secure sites
related: always-use-secure-connections, site-settings
order: 94
source: chrome/browser/resources/settings/site_settings/insecure_content_page.html
source: chrome/browser/resources/settings/route.ts:82
source: components/content_settings/core/browser/content_settings_registry.cc:318
---

Secure (HTTPS) sites sometimes embed images, scripts or frames over an insecure connection. Helm blocks that insecure content by default. You can allow it for a site you trust.

## Steps

There's no switch for all sites. To allow it for one site:

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **Insecure content**.
6. Click **Add** next to **Allowed to show insecure content**.
7. Type the site and click **Add**.

## Good to know

- Or open the site, click the site information icon at the left of the address bar, click **Site settings**, and pick **Allow** next to **Insecure content**.
- Insecure content isn't encrypted. Allow it only on sites you trust.
