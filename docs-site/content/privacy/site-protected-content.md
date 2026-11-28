---
title: Protected content (DRM)
synonyms: DRM, Widevine, protected content, protected content IDs, encrypted media, EME, streaming video won't play, netflix not working, spotify not working, content protection, copyrighted video, block DRM, turn off DRM
origin: chromium
status: shipped
path: helm://settings/content/protectedContent
menu: Settings > Privacy and security > Site settings > Additional content settings > Protected content IDs
default: Sites can use content protection services
pref: webkit.webprefs.encrypted_media_enabled | boolean | true | true = Sites can use content protection services, false = Don't allow
related: helium-services, site-settings
order: 91
source: chrome/browser/resources/settings/site_settings/protected_content_page.html
source: chrome/browser/resources/settings/route.ts:104
source: chrome/browser/ui/prefs/prefs_tab_helper.cc:411
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:3570
source: helium-chromium/flags.gn
source: helium-chromium/patches/helium/core/component-updates.patch
---

Lets sites play copyright-protected video and music through a content protection service, Widevine. It's allowed by default. Blocking it stops those streams from playing.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **Protected content IDs**.
6. Under **Default behavior**, pick **Sites can use content protection services** or **Don't allow sites to use content protection services**.

## Good to know

- On the Mac this applies to every site. There's no per-site list.
- Sites that use protected content may also see which browser you're using.
- Helm downloads the Widevine module as a component update through Helm services. If streaming sites won't play, check that **Allow connecting to Helm services** and **Allow automatic browser updates** are on. See [[helium-services]].
