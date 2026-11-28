---
title: Privacy and security settings
kind: reference
synonyms: privacy settings, security settings, privacy page, privacy options, privacy controls, where are privacy settings, helm://settings/privacy, chrome://settings/privacy, safe browsing, safety check, privacy guide
origin: chromium
status: shipped
path: helm://settings/privacy
menu: Settings > Privacy and security
default: -
helm: Helm's page is Helium's. It has no Safe Browsing, Safety Check or privacy guide rows, and it adds Fingerprinting protection and Helm services.
related: clear-browsing-data, fingerprinting-protection, site-settings, helium-services, secure-dns
order: 1
source: chrome/browser/resources/settings/privacy_page/privacy_page.html
source: chrome/browser/resources/settings/route.ts:16
source: helium-chromium/flags.gn
---

The **Privacy and security** page holds five rows: deleting browsing data, fingerprinting protection, network and security options, site settings, and Helm services.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.

## What's on the page

| Row | What it holds | Page |
|---|---|---|
| **Delete browsing data** | Delete history, cookies, cache and more, now or each time you quit | [[clear-browsing-data]], [[delete-data-on-exit]] |
| **Fingerprinting protection** | Random noise that makes your browser harder to recognise | [[fingerprinting-protection]] |
| **Network and security** | Always use secure connections, secure DNS, Global Privacy Control, Do Not Track, JavaScript optimization, security keys, certificates | [[always-use-secure-connections]], [[secure-dns]], [[global-privacy-control]], [[do-not-track]] |
| **Site settings** | What each site may use: location, camera, notifications, cookies, pop-ups and more | [[site-settings]] |
| **Helm services** | The web services Helm uses for extensions, !bangs, filter lists and updates, plus crash reporting | [[helium-services]], [[crash-reports]] |

## Good to know

- **Third-party cookies** isn't a row on this page in Helm. It's under **Site settings**. See [[third-party-cookies]].
- Helm is built without Safe Browsing, so there's no Safe Browsing or "Enhanced protection" setting. uBlock Origin blocks known malware sites instead. See [[block-ads]].
- Each row opens its own page, with an address you can paste: `helm://settings/clearBrowserData`, `helm://settings/privacy/noise`, `helm://settings/security`, `helm://settings/content` and `helm://settings/privacy/services`.
