---
title: Images
synonyms: block images, turn off images, don't load images, text only browsing, save data images, show images, images not loading, allow images for one site
origin: chromium
status: shipped
path: helm://settings/content/images
menu: Settings > Privacy and security > Site settings > Images
default: Sites can show images
related: site-settings, site-settings-one-site
order: 87
source: chrome/browser/resources/settings/site_settings/images_page.html
source: chrome/browser/resources/settings/route.ts:81
source: components/content_settings/core/browser/content_settings_registry.cc:101
---

Controls whether sites can show images. Sites can show them by default. Block them for faster, text-only pages.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Under **Content**, click **Images**.
5. Under **Default behavior**, pick **Sites can show images** or **Don't allow sites to show images**.

## Allow or block one site

1. On the **Images** page, under **Customized behaviors**, click **Add** next to **Allowed to show images** or **Not allowed to show images**.
2. Type the site. `[*.]example.com` covers every subdomain.
3. Click **Add**.

Or open the site, click the site information icon at the left of the address bar, click **Site settings**, and pick **Allow** or **Block** next to **Images**.

## Good to know

- With images blocked, features that need images won't work.
