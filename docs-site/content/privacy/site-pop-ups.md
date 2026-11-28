---
title: Pop-ups and redirects
synonyms: pop-ups, popups, pop up blocker, popup blocker, allow pop-ups, unblock pop-ups, allow popups for one site, redirects, block redirects, new window blocked, pop-up blocked icon, payment window blocked, login popup not opening, turn off popup blocker
origin: chromium
status: shipped
path: helm://settings/content/popups
menu: Settings > Privacy and security > Site settings > Pop-ups and redirects
default: Don't allow sites to send pop-ups or use redirects
related: block-ads, site-settings-one-site, site-settings
order: 84
source: chrome/browser/resources/settings/site_settings/popups_page.html
source: chrome/browser/resources/settings/route.ts:93
source: components/content_settings/core/browser/content_settings_registry.cc:138
source: components/blocked_content/popup_blocker.cc:74
---

Blocks pop-up windows and the redirects some sites use to send you somewhere else. Helm blocks them by default. Pop-ups you open by clicking a link or button still open.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Under **Content**, click **Pop-ups and redirects**.
5. Under **Default behavior**, pick **Sites can send pop-ups and use redirects** or **Don't allow sites to send pop-ups or use redirects**.

## Allow one site

1. On the **Pop-ups and redirects** page, under **Customized behaviors**, click **Add** next to **Allowed to send pop-ups and use redirects**.
2. Type the site. `[*.]example.com` covers every subdomain.
3. Click **Add**.

Or open the site, click the site information icon at the left of the address bar, click **Site settings**, and pick **Allow** next to **Pop-ups and redirects**. See [[site-settings-one-site]].

## Good to know

- Pop-up ads inside a page are a different thing. uBlock Origin handles those. See [[block-ads]].
