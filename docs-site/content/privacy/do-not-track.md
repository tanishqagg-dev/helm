---
title: Do Not Track
synonyms: DNT, do not track header, send do not track, ask sites not to track me, tracking request, privacy signal, turn off do not track, turn on do not track
origin: chromium
status: shipped
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Send a "Do Not Track" signal with your browsing traffic
default: Off
helm: Helium moved this switch from the Third-party cookies page to Network and security, under Privacy signals.
pref: enable_do_not_track | boolean | false | true = send DNT: 1 with every request
related: global-privacy-control, fingerprinting-protection
order: 40
source: chrome/browser/resources/settings/privacy_page/do_not_track_toggle.html.ts
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:78
source: chrome/browser/ui/browser_ui_prefs.cc:204
source: helium-chromium/patches/helium/settings/network-and-security-page.patch
---

Sends a "Do Not Track" request with your browsing traffic, asking sites not to track you. Most sites ignore it. It's off by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Under **Privacy signals**, turn **Send a "Do Not Track" signal with your browsing traffic** on or off.

## Good to know

- The page itself says sites are "unlikely to comply". [[global-privacy-control]] is more likely to be respected.
- Each extra signal you send makes your browser a little easier to fingerprint, because fewer browsers send it.
