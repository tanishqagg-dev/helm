---
title: Apple's player (Netflix)
kind: feature
synonyms: apple's player, apples player, netflix, watch netflix, netflix in helm, netflix won't play, netflix not working, netflix error, M7121-1331, fairplay, webkit window, safari engine, play in safari, open in apple's player, netflix sign in, netflix window
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Settings > Website content > Protected content > Play Netflix in Apple's player
default: On
helm: Helm's own. Netflix only plays in Safari's engine on a Mac, so Helm opens it in a window built on Apple's WebKit.
pref: helm.webkit_player.enabled | boolean | true | true opens the listed sites in Apple's player | local
pref: helm.webkit_player.sites | list | ["netflix.com"] | The sites that open in Apple's player | local
related: site-protected-content, picture-in-picture, command-bar
order: 3
source: patches/helm/media/apples-player.patch
source: webui/pages/command.js
---

On a Mac, Netflix only plays its videos in Safari's engine. So Helm opens Netflix in a separate window built on Apple's WebKit, the engine Safari uses. Netflix plays there with Apple's own content protection, FairPlay, so you don't need Widevine.

## Steps

1. Open a Netflix link, or type `netflix.com` in the address bar. Netflix opens in a window of its own.
2. Sign in to Netflix in that window. You only need to do it once.

## Turn it off

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Protected content**, turn off **Play Netflix in Apple's player**.

With it off, Netflix opens in a Helm tab, where its videos show error M7121-1331.

## Try another page there

Open the page, press <kbd>⌘E</kbd>, then choose **Open in Apple's player**.

## Good to know

- The window keeps its own sign-ins and cookies, separate from Helm's.
- Links to other sites open back in a Helm tab.
- It has full-screen video, AirPlay, and two-finger swipes to go back and forward.
- For now it's a plain Mac window with the page's title.
- The window tells sites it's Safari.
- It's Apple's WebKit, not Helm, so Helm's extensions don't run there, uBlock Origin included. Helm's site settings, such as [[page-filters]], zoom and permissions, don't apply either.
- Helm's saved passwords don't fill there. The window only has the sign-ins you made in it.
- Incognito windows don't use it. Netflix opens in an incognito tab as usual.
