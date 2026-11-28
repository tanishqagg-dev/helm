---
title: Fingerprinting protection
synonyms: anti-fingerprinting, fingerprint protection, browser fingerprinting, device fingerprinting, canvas fingerprinting, audio fingerprinting, randomize fingerprint, farbling, resist fingerprinting, noise, helium noise, stop sites identifying my browser, turn off fingerprinting protection, site broken by fingerprinting protection, allow fingerprinting for one site, shields fingerprinting, firefox resist fingerprinting, tor fingerprinting
origin: helium
status: shipped
path: helm://settings/privacy/noise
menu: Settings > Privacy and security > Fingerprinting protection
default: On
helm: Chrome has no fingerprinting protection setting. Helium added it, and Helm keeps it on.
pref: helium.noise.enabled | boolean | true | true = on for all sites except your exceptions, false = off everywhere
related: global-privacy-control, do-not-track, site-settings-one-site
order: 20
source: chrome/browser/resources/settings/privacy_page/noise_page.html
source: chrome/browser/resources/settings/privacy_page/privacy_page.html:19
source: chrome/browser/resources/settings/route.ts:22
source: chrome/browser/chrome_content_browser_client.cc:1651
source: third_party/blink/common/features.cc:56
source: components/content_settings/core/browser/content_settings_registry.cc:834
source: chrome/browser/ui/views/page_info/page_info_noise_content_view.cc
source: components/page_info_strings.grdp:1067
---

Adds small random changes to a few browser features so sites have a harder time recognising your browser and device from one visit to the next. Each site sees the same values for the whole browsing session, so pages keep working.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Fingerprinting protection**.
4. Turn **Fingerprinting protection** on or off.

## Turn it off for one site

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Click **Fingerprinting protection**.
4. Turn the **Fingerprinting protection** switch off.

You can also list the site in settings:

1. On the **Fingerprinting protection** page, next to **Sites without fingerprinting protection**, click **Add**.
2. Type the site, for example `[*.]example.com` to cover every subdomain.
3. Click **Add**.

## Good to know

- Helm adds the noise to canvas drawing, Web Audio and the number of CPU cores a page can read.
- If a site breaks, turning protection off for it may fix features that need fingerprinting. It also lowers your privacy on that site.
- When protection is off in Settings, the switch in the site's panel is greyed out and reads "Fingerprinting protection is turned off in Helm settings."
- The **Overrides to allow fingerprinting protection** list holds sites that keep protection whatever else you set.
- No browser can stop fingerprinting fully. Privacy signals such as [[global-privacy-control]] and [[do-not-track]] can make your browser a little easier to tell apart.
