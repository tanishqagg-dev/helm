---
title: Automatic downloads
synonyms: multiple downloads, download multiple files, site wants to download multiple files, block automatic downloads, allow multiple downloads, downloads blocked, only first file downloaded, download several files at once
origin: chromium
status: shipped
path: helm://settings/content/automaticDownloads
menu: Settings > Privacy and security > Site settings > Additional permissions > Automatic downloads
default: Sites can ask to automatically download multiple files
related: site-settings, site-settings-one-site
order: 90
source: chrome/browser/resources/settings/site_settings/automatic_downloads_page.html
source: chrome/browser/resources/settings/route.ts:55
source: components/content_settings/core/browser/content_settings_registry.cc:197
---

Controls whether a site can download several files one after another without you clicking each one. By default the site has to ask first.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional permissions** to expand the list.
5. Click **Automatic downloads**.
6. Under **Default behavior**, pick **Sites can ask to automatically download multiple files** or **Don't allow sites to automatically download multiple files**.

## Allow or block one site

1. On the **Automatic downloads** page, under **Customized behaviors**, click **Add** next to **Allowed to automatically download multiple files** or **Not allowed to automatically download multiple files**.
2. Type the site and click **Add**.

## Good to know

- This only affects extra files after the first. A single download you start isn't asked about.
