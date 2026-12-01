---
title: Protected content (DRM)
synonyms: DRM, Widevine, play protected content, protected content, netflix won't play, disney plus not working, disney+, spotify web player, widevine missing, protected video not playing, protected content IDs, encrypted media, EME, streaming video won't play, netflix not working, spotify not working, content protection, copyrighted video, block DRM, turn off DRM, M7121-1331, netflix error
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Settings > Website content > Protected content > Play protected content
default: Off. Helm doesn't download Widevine until you turn this on.
helm: Helm doesn't come with Widevine. Turn on Play protected content and Helm downloads it from Google. Netflix still won't play.
pref: helm.widevine.enabled | boolean | false | true downloads Google's Widevine module from Google and keeps it updated | local
pref: webkit.webprefs.encrypted_media_enabled | boolean | true | true = Sites can use content protection services, false = Don't allow
related: helium-services, site-settings, picture-in-picture
order: 91
source: patches/helm/media/play-protected-content.patch
source: chrome/browser/resources/settings/site_settings/protected_content_page.html
source: chrome/browser/resources/settings/route.ts:104
source: chrome/browser/ui/prefs/prefs_tab_helper.cc:411
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:3570
source: helium-chromium/flags.gn
source: helium-chromium/patches/helium/core/component-updates.patch
---

Streaming services protect their video and music with Widevine, Google's content protection module. Helm doesn't come with it. Turn on **Play protected content** and Helm downloads it from Google, so services such as Disney+ play.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Protected content**, turn on **Play protected content**.
3. Wait a few seconds while Helm downloads the module, then reload the streaming site.

## What plays

| Service | With Play protected content on |
|---|---|
| Disney+ | Plays |
| Spotify | Partly |
| Netflix | Doesn't play. It shows error M7121-1331. |

Services that don't need a signed browser play, like Disney+. Netflix also checks for a signature (Verified Media Path) that Helm doesn't have yet.

## Where the module comes from

- Helm asks Google's update server (`update.googleapis.com`) for Widevine and nothing else. Every other component still comes from Helm's server. See [[helium-services]].
- The module downloads from Google's servers (`dl.google.com` and `edgedl.me.gvt1.com`). Helm checks it against Widevine's public key before installing it.
- Helm fetches it as soon as you turn the switch on, and checks for a newer version once each launch.
- Widevine is closed source. Helm can't inspect what it does.

## Block protected content on every site

This is Chromium's own setting. It's on by default, and turning it off stops every site from using Widevine, even with **Play protected content** on.

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **Protected content IDs**.
6. Under **Default behavior**, pick **Sites can use content protection services** or **Don't allow sites to use content protection services**.

## Good to know

- On a Mac, streaming services send browsers other than Safari at most 1080p. 4K and HDR need Safari, in Chrome too.
- **Protected content IDs** applies to every site on the Mac. There's no per-site list.
- Sites that use protected content may also see which browser you're using.
