---
title: Clipboard
synonyms: clipboard permission, paste permission, sites reading my clipboard, allow clipboard access, block clipboard, copy paste not working on site, see text and images copied to clipboard, clipboard read
origin: chromium
status: shipped
path: helm://settings/content/clipboard
menu: Settings > Privacy and security > Site settings > Additional permissions > Clipboard
default: Sites can ask to see text and images on your clipboard
related: site-settings, site-settings-one-site
order: 89
source: chrome/browser/resources/settings/site_settings/clipboard_page.html
source: chrome/browser/resources/settings/route.ts:76
source: components/content_settings/core/browser/content_settings_registry.cc:352
---

Controls whether sites can read what you've copied, for features like keeping the formatting of pasted text. By default sites have to ask first.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional permissions** to expand the list.
5. Click **Clipboard**.
6. Under **Default behavior**, pick **Sites can ask to see text and images on your clipboard** or **Don't allow sites to see text or images on your clipboard**.

## Allow or block one site

1. On the **Clipboard** page, under **Customized behaviors**, click **Add** next to **Allowed to see your clipboard** or **Not allowed to see your clipboard**.
2. Type the site and click **Add**.

Or open the site, click the site information icon at the left of the address bar, and turn **Clipboard** on or off. If it isn't listed, click **Site settings**.

## Good to know

- This is about sites reading your clipboard. Pasting with <kbd>⌘V</kbd> into a page always works.
