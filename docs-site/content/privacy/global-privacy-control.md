---
title: Global Privacy Control
synonyms: GPC, Sec-GPC, do not sell my data, do not sell or share, opt out of data sale, CCPA opt out, privacy signal, don't share my personal data, turn on GPC, turn off GPC
origin: helium
status: shipped
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Global Privacy Control
default: Off
helm: Chrome has no Global Privacy Control switch. Helium added it.
pref: helium.global_privacy_control | boolean | false | true = send Sec-GPC: 1 with every request
related: do-not-track, fingerprinting-protection
order: 41
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:73
source: chrome/browser/ui/browser_ui_prefs.cc:207
source: content/renderer/render_frame_impl.cc:4696
source: third_party/blink/common/loader/loader_constants.cc:10
source: helium-chromium/patches/helium/core/network/global-privacy-control-pref.patch
---

Tells websites not to sell or share your personal data by sending a `Sec-GPC: 1` header with your requests. It's off by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Under **Privacy signals**, turn **Global Privacy Control** on or off.

## Good to know

- A signal is a request, not a block. Each site decides whether to honour it.
- The page notes that Global Privacy Control is more likely to be respected than [[do-not-track]].
- Turning on more signals can make your browser easier to fingerprint.
