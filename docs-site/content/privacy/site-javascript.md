---
title: JavaScript
synonyms: javascript, block javascript, disable javascript, turn off javascript, enable javascript, allow javascript for one site, noscript, js, scripts, site needs javascript, javascript blocked
origin: chromium
status: shipped
path: helm://settings/content/javascript
menu: Settings > Privacy and security > Site settings > JavaScript
default: Sites can use JavaScript
related: javascript-optimization, site-settings-one-site
order: 86
source: chrome/browser/resources/settings/site_settings/javascript_page.html
source: chrome/browser/resources/settings/route.ts:83
source: components/content_settings/core/browser/content_settings_registry.cc:113
---

Controls whether sites can run JavaScript, which powers menus, video players, forms and most interactive parts of the web. Sites can use it by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Under **Content**, click **JavaScript**.
5. Under **Default behavior**, pick **Sites can use JavaScript** or **Don't allow sites to use JavaScript**.

## Allow or block one site

1. On the **JavaScript** page, under **Customized behaviors**, click **Add** next to **Allowed to use JavaScript** or **Not allowed to use JavaScript**.
2. Type the site. `[*.]example.com` covers every subdomain.
3. Click **Add**.

Or open the site, click the site information icon at the left of the address bar, click **Site settings**, and pick **Allow** or **Block** next to **JavaScript**.

## Good to know

- Blocking JavaScript breaks many sites. A common setup is to block it by default and allow the sites you trust.
- To keep JavaScript but turn off its optimizer for extra safety, see [[javascript-optimization]].
