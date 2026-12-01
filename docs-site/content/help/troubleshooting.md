---
title: Troubleshooting
kind: troubleshooting
synonyms: problems, not working, broken, fix, help, issue, bug, something wrong, doesn't work, won't open, can't open helm
origin: helm
status: shipped
related: open-settings, reset-settings, block-ads, hide-distractions, for-ai-agents
order: 1
source: README.md
source: extension/helm-core/README.md
source: patches/helm/media/play-protected-content.patch
source: patches/helm/media/apples-player.patch
source: patches/helm/media/widevine-offer.patch
---

Common problems and what to do about each. If yours isn't here, search for the feature by name: most pages end with a **Good to know** list of quirks.

## Helm won't open the first time

Helm isn't signed with an Apple Developer ID yet, so macOS stops the first launch.

1. In Finder, open **Applications**, hold <kbd>⌃</kbd> and click **Helm**, then choose **Open**.
2. If macOS still refuses, open **System Settings** > **Privacy & Security**, scroll down to the message about Helm, and click **Open Anyway**.

You only need to do this once.

## A site looks broken or won't work

Usually a blocker hid something the site needs.

1. Turn uBlock Origin off for the site: click the extensions button (the puzzle piece), then **uBlock Origin**, then the power button. See [[block-ads]].
2. If you hid parts of the site yourself, open uBlock Origin's dashboard, go to **My filters**, and delete the site's lines. See [[hide-distractions]].

## Netflix, Disney+ or Spotify won't play

Netflix opens in [[apples-player|Apple's player]], a separate window where it plays. If it shows error M7121-1331 in a Helm tab instead, turn on **Settings** > **Website content** > **Play Netflix in Apple's player**.

Disney+ and Spotify need Widevine, which Helm doesn't come with. Click **Install** on the bar that offers it, or turn on **Settings** > **Website content** > **Play protected content**, then reload. Disney+ plays and Spotify partly. See [[site-protected-content]].

## A video pops out every time I switch tabs

That's automatic picture-in-picture, which Helm turns on. Turn it off for the site in Site settings. See [[auto-picture-in-picture]].

## Videos start playing by themselves

Helm has no switch that stops autoplay. Mute the sites that do it, so their videos stay silent. See [[site-sound]]. On busy news sites, uBlock Origin also blocks many auto-playing ads.

## Tabs reload when I go back to them

Helm puts tabs you haven't looked at for an hour to sleep, to save memory. A sleeping tab reloads when you open it. Make it wait longer, or keep certain sites awake. See [[memory-saver]].

## No suggestions appear while I type

Check that search suggestions are on. See [[search-suggestions]].

## Pasting a picture into the address bar does nothing

The address bar only searches with a picture when the clipboard holds a picture and no text. Some apps copy both. Try pasting on the new tab page instead, or drag the picture onto it. See [[image-search-google-lens]].

## The command bar has no hide actions

**Hide an item on this page** and **Remove an item until reload** use uBlock Origin, so they only show while it's on. Turn it on at helm://extensions. See [[command-bar]].

## The agent panel asks me to connect Hitch

The agent panel reaches your AI through Hitch, which isn't released yet. See [[connect-your-ai]].

## My app icon changed back

macOS shows the icon you picked only while Helm is running. When Helm quits, the Dock shows the default icon until the next launch. See [[app-icon]].

## A banner or pop-up still shows

See [[block-cookie-banners]]. For anything else floating over a page, press <kbd>⌘E</kbd>, type `hide`, and pick it. See [[hide-distractions]].

## Something still says "Helium"

Helm is built on Helium, and a few names keep the original on purpose, such as uBlock's "Helium filters" lists and Helium's services. Anywhere else, it's a bug worth reporting.

## I changed too many settings

Put everything back with **Reset settings**. See [[reset-settings]].
