---
title: Apple's player (Netflix)
kind: feature
synonyms: apple's player, block trackers in apple's player, netflix trackers, easyprivacy, media keys netflix, now playing netflix, play pause key, netflix picture in picture, netflix didn't load, retry, sign out of netflix, clear netflix cookies, apple's player sign-ins, open in helm, apples player, netflix, watch netflix, netflix in helm, netflix won't play, netflix not working, netflix error, M7121-1331, fairplay, webkit window, safari engine, play in safari, open in apple's player, netflix sign in, netflix window
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Settings > Website content > Protected content > Play Netflix in Apple's player
default: On
helm: Helm's own. Netflix only plays in Safari's engine on a Mac, so Helm opens it in a window built on Apple's WebKit.
pref: helm.webkit_player.enabled | boolean | true | true opens the listed sites in Apple's player | local
pref: helm.webkit_player.sites | list | ["netflix.com"] | The sites that open in Apple's player | local
pref: helm.webkit_player.block_trackers | boolean | true | true blocks trackers in Apple's player | local
related: site-protected-content, picture-in-picture, command-bar
order: 3
source: patches/helm/media/apples-player.patch
source: webui/pages/command.js
source: patches/helm/media/apples-player-data-and-open-in-helm.patch
source: patches/helm/media/apples-player-title-bar.patch
source: patches/helm/media/apples-player-media-focus-footprint.patch
source: patches/helm/media/apples-player-tracker-rules.patch
---

On a Mac, Netflix only plays its videos in Safari's engine. So Helm opens Netflix in a separate window built on Apple's WebKit, the engine Safari uses. Netflix plays there with Apple's own content protection, FairPlay, so you don't need Widevine.

## Steps

1. Open a Netflix link, or type `netflix.com` in the address bar. Netflix opens in a window of its own.
2. Sign in to Netflix in that window. You only need to do it once.

## The window

- The title bar has **Back** and **Forward**, the site's name beside an **Apple's player** tag, and **Open in Helm**. There's no address field.
- While the page has a video that allows it, a **Picture in Picture** button shows too.
- The first time the player opens, a line under the bar explains it, such as "This window uses Apple's player so Netflix can play. Links elsewhere open in Helm." Click **Got it** and it doesn't come back.
- If a page doesn't load, a line says "*site* didn't load." with **Retry**. It goes away on the next load.
- In full screen, the title bar hides. Move the pointer to the top of the screen to bring it back.
- Closing the window takes you back to the Helm tab you opened it from, if you haven't switched tabs or windows since.

## Turn it off

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Protected content**, turn off **Play Netflix in Apple's player**.

With it off, Netflix opens in a Helm tab, where its videos show error M7121-1331.

## Trackers

**Block trackers in Apple's player** is on by default. It blocks trackers in the player with the privacy rules from Helm's ad blocker lists, EasyPrivacy and uBlock's privacy filters, that Apple's WebKit can apply.

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Protected content**, turn **Block trackers in Apple's player** on or off. Open player windows follow at once, from their next request.

- The rules come from the copies of those lists that ship with Helm. They change when Helm updates, not when uBlock updates its lists.
- The first time the player opens after you install or update Helm, WebKit takes about a second and a half to prepare the rules, and that first page isn't filtered. Every later page is.
- It doesn't hide page elements or run uBlock's scripts. About 650 of the roughly 58,000 filters are left out, because WebKit can't express them.
- Netflix's own servers (`netflix.com`, `nflxvideo.net`, `nflximg.net`, `nflxext.com` and `nflxso.net`) are never blocked, even where the lists name them.

## Sign out, or clear what it keeps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Protected content**, find **Sign-ins in Apple's player**. Its line names what the player keeps, such as "Sign-ins and data for netflix.com and 3 other sites it loaded".
3. Click **Clear…**, then **Clear and sign out**. Or click **Cancel**.

This signs you out of Netflix and every other site in Apple's player. Helm's own sign-ins and site data stay. With nothing kept, the line reads "Nothing is kept there yet".

## Try another page there

Open the page, press <kbd>⌘E</kbd>, then choose **Open in Apple's player**.

## Good to know

- The window keeps its own sign-ins and cookies, separate from Helm's.
- Links to other sites open back in a Helm tab.
- **Open in Helm** sends the page to a Helm tab, and it stays there, even a Netflix page. The next time you open Netflix in Helm, it goes to the player again.
- The play/pause key and **Now Playing** in Control Center follow whatever played last, a Helm tab or the player. Now Playing shows the show's title, or the site's name. Muted videos and clips under 5 seconds don't take them, so Netflix's silent trailers don't.
- It has full-screen video, AirPlay, and two-finger swipes to go back and forward.
- The window tells sites it's Safari.
- It's Apple's WebKit, not Helm, so Helm's extensions don't run there, uBlock Origin included. Tracker blocking there works another way, described under **Trackers**. Helm's site settings, such as [[page-filters]], zoom and permissions, don't apply either.
- Helm's saved passwords don't fill there. The window only has the sign-ins you made in it.
- Incognito windows don't use it. Netflix opens in an incognito tab as usual.
