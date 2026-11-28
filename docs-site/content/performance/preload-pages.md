---
title: Preload pages
synonyms: preloading, prefetch, prerender, faster browsing, load pages in advance, speed up browsing, network prediction, extended preloading, standard preloading, turn off preloading
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > Speed > Preload pages
default: Off
helm: Off in Helm and Helium. Chrome turns on standard preloading.
pref: net.network_prediction_options | integer | 2 | 0 = Standard preloading, 2 = off, 3 = Extended preloading
related: memory-saver, energy-saver
order: 6
source: chrome/browser/resources/settings/performance_page/speed_page.html.ts
source: chrome/browser/resources/settings/performance_page/constants.ts:9
source: chrome/browser/preloading/preloading_prefs.cc:17
source: chrome/browser/preloading/preloading_prefs.h:20
source: helium-chromium/patches/inox-patchset/modify-default-prefs.patch
---

Helm can load pages it thinks you'll visit next, so they open faster when you click. It's off by default, because it means fetching pages you may never open.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **Speed**, turn on **Preload pages**.
4. Pick **Standard preloading** or **Extended preloading**.

## The two levels

| Level | What it does |
|---|---|
| Standard preloading | Some of the pages you visit are preloaded. |
| Extended preloading | More pages are preloaded. Pages may be preloaded through Google servers when requested by other sites. |

## Good to know

- If you allow cookies, Helm may use them when preloading.
- With **Extended preloading**, when a site asks to preload links privately, Helm goes through Google's servers. The preloaded site doesn't learn who you are, but Google learns which sites get preloaded.
