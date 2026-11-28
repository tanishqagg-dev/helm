---
title: Always use secure connections (HTTPS)
synonyms: HTTPS only, HTTPS-only mode, HTTPS-First mode, HTTPS everywhere, force HTTPS, upgrade to HTTPS, not secure warning, insecure site warning, http warning, turn off https warning, stop warning about http sites, allow http, local network sites warning, router page warning
origin: chromium
status: shipped
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Always use secure connections
default: On, with Warn about insecure public sites
pref: https_first_balanced_mode_enabled | boolean | false | true = Warn about insecure public sites. Until you change either switch, Helm acts as if this is true.
pref: https_only_mode_enabled | boolean | false | true = Warn about insecure public and local network sites
related: secure-dns
order: 51
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:14
source: chrome/browser/ssl/generated_https_first_mode_pref.cc
source: chrome/browser/ssl/https_upgrades_util.cc:131
source: chrome/common/chrome_features.cc:1219
source: chrome/browser/ui/browser_ui_prefs.cc:298
source: chrome/browser/ssl/https_upgrades_util.cc:79
source: components/security_interstitials/core/https_only_mode_ui_util.cc:72
---

Makes Helm try HTTPS first and warn you before it opens a site that only offers an unencrypted connection. It's on by default for public sites.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Under **Network**, turn **Always use secure connections** on or off.
5. With it on, pick how strict to be:
   - **Warn about insecure public sites**
   - **Warn about insecure public and local network sites**

## Good to know

- "Local network sites" are addresses on your own network, such as a router's admin page or a NAS. The stricter option warns for those too.
- Incognito windows always warn before loading an insecure site, whatever you pick here.
- The warning page has a **Continue to site** button if you want to go ahead.
