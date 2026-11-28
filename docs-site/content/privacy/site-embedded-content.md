---
title: Embedded content
synonyms: storage access, storage access api, embedded content permission, embedded video sign in, iframe cookies, embedded site wants to use info, sites can ask to use information they've saved about you, embedded login, comments widget sign in
origin: chromium
status: shipped
path: helm://settings/content/storageAccess
menu: Settings > Privacy and security > Site settings > Embedded content
default: Sites can ask to use information they've saved about you
related: third-party-cookies, site-settings
order: 93
source: chrome/browser/resources/settings/site_settings/storage_access_page.html
source: chrome/browser/resources/settings/route.ts:129
source: components/content_settings/core/browser/content_settings_registry.cc:497
---

When a site embeds content from another site, such as a video or a comments box, the embedded site can ask to use information it saved about you, for example to keep you signed in. By default it can ask.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Embedded content**.
5. Under **Default behavior**, pick **Sites can ask to use information they've saved about you** or **Sites are blocked from asking you to use information they've saved about you**.

## Good to know

- This is how embedded sites get around blocked [[third-party-cookies]] with your permission.
- Your answers appear under **Customized behaviors** as **Allowed to use information they've saved about you** and **Not allowed to use information they've saved about you**. You can't add sites there by hand.
