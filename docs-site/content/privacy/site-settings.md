---
title: Site settings
kind: reference
synonyms: site permissions, website permissions, permissions, content settings, website settings, allow sites, block sites, what sites can do, helm://settings/content, chrome://settings/content, permission list, additional permissions, additional content settings
origin: chromium
status: shipped
path: helm://settings/content
menu: Settings > Privacy and security > Site settings
default: -
helm: Helium hides Chrome's Intrusive ads row. Helm blocks ads with uBlock Origin.
related: site-settings-one-site, all-sites-data, auto-remove-unused-permissions, notifications, site-location, block-ads
order: 70
source: chrome/browser/resources/settings/site_settings/site_settings_page.html
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:509
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:58
source: chrome/browser/resources/settings/route.ts:36
source: components/content_settings/core/browser/content_settings_registry.cc
---

**Site settings** decides what websites may do: ask for your location or camera, send notifications, open pop-ups, save cookies and more. Each item has a default for all sites and a list of sites that follow a different rule.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click an item to change its default. Click **Additional permissions** or **Additional content settings** to see the rest.

## What's on the page

**Recent activity** lists sites whose permissions changed lately. **View permissions and data stored across sites** opens every site at once (see [[all-sites-data]]).

| Group | Items |
|---|---|
| **Permissions** | **Location**, **Camera**, **Microphone**, **Notifications**, **Embedded content** |
| **Additional permissions** | **Background sync**, **Motion sensors**, **Automatic downloads**, **Protocol handlers**, **MIDI device control & reprogram**, **USB devices**, **Serial ports**, **File editing**, **HID devices**, **Clipboard**, **Payment handlers**, **Augmented reality**, **Virtual reality**, **Your device use**, **Window management**, **Fonts**, **Automatic picture-in-picture**, **Scrolling and zooming shared tabs**, **Web app installations**, **Local network**, **Apps on device** |
| **Content** | **Third-party cookies**, **JavaScript**, **Images**, **Pop-ups and redirects** |
| **Additional content settings** | **Sound**, **Zoom levels**, **PDF documents**, **Protected content IDs**, **Insecure content**, **Third-party sign-in**, **Auto-verify**, **On-device site data**, **Performance**, **JavaScript optimization & security**, **Automatic full screen** |

At the bottom, **Automatically remove permissions from unused sites** is on. See [[auto-remove-unused-permissions]].

## Defaults in Helm

| Item | Default | Page |
|---|---|---|
| **Location** | Sites can ask | [[site-location]] |
| **Camera** | Sites can ask | [[site-camera]] |
| **Microphone** | Sites can ask | [[site-microphone]] |
| **Notifications** | Sites can ask | [[notifications]] |
| **Embedded content** | Sites can ask | [[site-embedded-content]] |
| **Third-party cookies** | Blocked | [[third-party-cookies]] |
| **JavaScript** | Allowed | [[site-javascript]] |
| **Images** | Allowed | [[site-images]] |
| **Pop-ups and redirects** | Blocked | [[site-pop-ups]] |
| **Sound** | Allowed | [[site-sound]] |
| **Clipboard** | Sites can ask | [[site-clipboard]] |
| **Automatic downloads** | Sites can ask | [[site-automatic-downloads]] |
| **PDF documents** | Open in Helm | [[site-pdfs]] |
| **Protected content IDs** | Allowed | [[site-protected-content]] |
| **Third-party sign-in** | Allowed | [[site-third-party-sign-in]] |
| **Insecure content** | Blocked | [[site-insecure-content]] |
| **On-device site data** | Allowed | [[on-device-site-data]] |
| **JavaScript optimization & security** | Allowed | [[javascript-optimization]] |
| **Automatic picture-in-picture** | Allowed | [[auto-picture-in-picture]] |
| Everything else | See the table | [[site-other-permissions]] |

## Good to know

- To change what one site may do, use the site information icon in the address bar. See [[site-settings-one-site]].
- Exception lists accept `[*.]example.com` to cover a whole domain.
- **Performance** opens the Performance page, where you pick sites that never sleep.
