---
title: Block ads and trackers
kind: setting
synonyms: ad blocker, adblock, adblocker, ublock, ublock origin, block trackers, stop ads, no ads, youtube ads, filter lists, block pop-up ads, malware sites, turn off ad blocking for a site, whitelist a site, allow ads on a site
origin: helium
status: shipped
path: helm://extensions
menu: Toolbar > Extensions > uBlock Origin
default: On, on every site
helm: Helm also turns on three of uBlock's annoyance lists that are off in Helium: AdGuard Popup Overlays, Mobile App Banners and Other Annoyances.
related: block-cookie-banners, hide-distractions, manage-extensions
order: 1
source: third_party/ublock/assets/assets.json
source: patches/helm/ublock/enable-annoyance-lists.patch
source: components/helium_services/extension_ids.h
source: extensions/browser/ui_util.cc
source: patches/helm/ublock/defer-annoyance-lists.patch
---

Helm comes with uBlock Origin built in and turned on. It blocks ads, trackers and known malware sites on every page, with nothing to set up.

## Turn it off for one site

1. Open the site.
2. Click the extensions button (the puzzle piece) in the toolbar, then **uBlock Origin**.
3. Click the large power button. The page reloads with uBlock off for that site. Click it again to turn it back on.

## Change uBlock's lists and settings

1. Open uBlock Origin from the extensions button, as above.
2. Click the gear button to open its dashboard.
3. On **Filter lists**, tick or untick lists, then click **Apply changes**.

## Lists that are on in Helm

| Group | Lists |
|---|---|
| Built-in | uBlock filters (Ads, Badware risks, Privacy, Quick fixes, Unbreak), Helium filters (Annoyances, Unbreak) |
| Ads | EasyList, AdGuard – Ads |
| Privacy | EasyPrivacy, AdGuard/uBO – URL Tracking Protection |
| Malware | Online Malicious URL Blocklist |
| Cookie notices | AdGuard – Cookie Notices, EasyList – Cookie Notices, uBlock filters – Cookie Notices |
| Annoyances | AdGuard – Popup Overlays, AdGuard – Mobile App Banners, AdGuard – Other Annoyances, EasyList – Newsletter Notices, EasyList – Notifications, uBlock filters – Annoyances |
| Hosts | Peter Lowe's Ad and tracking server list |

## Good to know

- uBlock Origin is part of Helm and shows up at helm://extensions and in the extensions menu. Its filter lists update in the background; see [[helium-services]] for where updates come from.
- Its extension ID is `blockjmkbacgjkknlgpkjjiijinjdanf`.
- Helm's three extra annoyance lists ship inside the app. On a new profile they switch on once, about a minute after uBlock first starts, so the first launch stays quick. After that they stay on, and any list you turn off stays off.
- For one box that uBlock misses, use [[hide-distractions]].
