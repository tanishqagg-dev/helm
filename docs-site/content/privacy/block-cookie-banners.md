---
title: Block cookie banners
kind: task
synonyms: cookie pop-up, cookie consent, cookie notice, gdpr banner, accept cookies pop-up, consent banner, hide cookie banners, i don't care about cookies, stop cookie pop-ups, consent manager
origin: helm
status: shipped
default: On. uBlock Origin's cookie-notice lists block them.
related: block-ads, hide-distractions, third-party-cookies
order: 2
source: third_party/ublock/assets/assets.json
source: patches/helm/ublock/enable-annoyance-lists.patch
---

Helm hides most cookie and consent banners without asking. uBlock Origin does it with three cookie-notice lists, plus Helm's extra lists for pop-up overlays and app banners. All of them are on by default.

## If a banner still shows

1. Reload the page with <kbd>⌘R</kbd>. Lists sometimes need a moment after Helm starts.
2. Check that uBlock Origin is on for the site: click the extensions button (the puzzle piece), then **uBlock Origin**. The power button should be blue. See [[block-ads]].
3. Still there? Hide it yourself: press <kbd>⌘E</kbd>, type `hide`, pick **Hide an item on this page**, click the banner and click **Create**. It stays hidden on that site. See [[hide-distractions]].

## Good to know

- Hiding a banner isn't the same as saying no. Most sites treat a hidden banner as no answer, so they don't set optional cookies, but that's up to the site. To limit cookies yourself, see [[third-party-cookies]].
