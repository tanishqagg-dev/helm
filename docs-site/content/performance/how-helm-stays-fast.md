---
title: How Helm stays fast
kind: reference
synonyms: is helm fast, how fast is helm, is helm faster, helm speed, helm vs helium speed, faster than helium, benchmarks, benchmark results, speed test, speedometer, jetstream, performance numbers, why is helm fast, helm starts slowly, slow startup, startup time, launch time, gpu use, graphics work, new tab speed
origin: helm
status: shipped
related: memory-saver, ai-mode, tabs-keep-reloading, new-tab-background, download-speed, block-ads, use-less-memory
order: 0
source: bench/RESULTS.md
source: patches/helm/memory/memory-saver-default-1h.patch
source: patches/helm/downloads/parallel-downloading.patch
source: patches/helm/ublock/bundle-annoyance-lists.patch
source: patches/helm/ublock/defer-annoyance-lists.patch
source: webui/pages/newtab.css
source: webui/pages/glow.js
source: patches/helm/memory/fewer-saved-frames.patch
source: patches/helm/memory/ai-mode.patch
source: patches/helm/memory/reopened-windows-load-few-tabs.patch
source: patches/helm/memory/same-site-tabs-share.patch
source: patches/helm/ntp/glow-follows-motion.patch
---

Helm runs the same Chromium engine as Helium, so web pages and JavaScript run at the same speed in both. Where Helm measurably gets ahead is in two places. It puts tabs you aren't using to sleep sooner, and its new tab page opens sooner. Every number on this page comes from Helm's own tests against Helium.

## What Helm does

| What Helm does | What you get | Page |
|---|---|---|
| Tabs you haven't looked at for an hour go to sleep. Chrome and Helium wait 4 hours. | Much less memory once tabs sit for an hour. | [[memory-saver]] |
| The new tab glow draws its blur and colour itself, with no page filters, and its intro lasts about a third of a second. | New tabs appear sooner. | [[new-tab-background]] |
| The glow stays still until you move the pointer or press a key, and stops 5 seconds after you stop. | No drawing work while the page just sits there. | [[new-tab-background]] |
| Large downloads use up to 6 connections at once. | Big files often arrive sooner. | [[download-speed]] |
| uBlock Origin's extra lists ship inside Helm instead of downloading on first launch. | A new profile blocks ads as soon as Helium does. | [[block-ads]] |

## Measured against Helium

| Test | Helium | Helm | Result |
|---|---|---|---|
| Memory with 30 tabs left alone for 70 minutes | 3,600 MB | 882 MB | 76% less |
| New tab appears on screen | 125 ms | 88.6 ms | 29% sooner |
| New tab finishes loading | 88.5 ms | 59.7 ms | 33% sooner |
| First new tab after launch appears | 154 ms | 100 ms | 35% sooner |
| Speedometer 3.1 (higher is better) | 59.6 | 59.7 | Same |
| JetStream 2.2 (higher is better) | 629 | 626 | Same |
| uBlock ready on a brand-new profile | 1.47 s | 1.25 s | Same |

Page loads on 10 recorded sites, switching tabs, memory before tabs reach an hour, and power use with tabs open idle all came out level too. Helm is no slower than Helium there, and no faster.

## Newer memory savings

These landed after the tests above, so the numbers there don't include them yet.

- Hidden tabs keep a saved picture of themselves for 30 seconds instead of 5 minutes, and only the 2 most recent tabs keep one instead of 10. Switching to a tab without one draws it fresh, which measured just as fast (59 to 62 ms).
- When no Helm window has been on screen for 2 seconds, the graphics process empties its caches. Tabs keep their saved pictures, so the window comes back without a blank frame.
- Together, those two took 55 to 140 MB off release Helm with 30 tabs open, all of it in the graphics process, measured at 1, 5 and 15 minutes. The whole browser used about 3.75 to 3.9 GB then, and 3.1 GB of that was the pages themselves.
- Reopening a closed window loads only 2 or 3 of its background tabs, not up to 20. The rest load when you click them.
- Tabs from the same site share one page process, up to 5 tabs a process. In Helm's test with 12 tabs from 4 sites, Helm went from 1,424 MB to 1,116 MB at 5 minutes, 21.6% less, with 7 page processes instead of 15. Page loads, tab switches and new tabs stayed as fast. Tabs that are all different sites don't change. See [[same-site-tabs]].
- [[ai-mode]] empties every cache while a model runs on your Mac.

## The new tab glow, before and after

Any animation that covers the whole window makes the Mac redraw the whole window on every frame. The glow's intro used to last 1.8 seconds, which is about 216 redraws on a 120 Hz screen. Cutting it to about a third of a second cut the graphics work for each new tab from 754 ms to 264 ms, 65% less.

Together with moving the glow's blur and colour out of page filters and into the glow itself, the graphics work in the first 10 seconds after launch fell from 1.93 s to 0.86 s.

The glow now draws on a small canvas with the Mac's processor, with no WebGL, and its fade and breathing are drawn there too instead of by the page. It looks the same and uses less graphics memory. In Helm's test, 15 seconds after moving the pointer on a new tab, the graphics process used 203 MB with the new glow and 282 MB with the old one, 79 MB less. That's about what a plain background costs once it settles. Right after the pointer moves, the new glow briefly adds 30 MB, against 82 MB for the old one. With **Motion** set to **Subtle** or **Off**, it measured the same as no glow.

## Good to know

- The memory gap only lasts from hour 1 to hour 4. At 4 hours, Helium puts tabs to sleep too.
- In the 70-minute test, Helm had put 28 of 29 background tabs to sleep and was running 8 page processes. Helium was running 40.
- A sleeping tab loads again when you click it, which took about 0.7 seconds in Helm's tests. To keep a site awake, see [[keep-sites-active]].
- Helm doesn't start faster than Helium today. Current Helm builds are signed without an Apple Developer ID, and macOS checks those more slowly at every launch. The same Helium app signed this way starts 13% slower. Signed the same way, Helm and Helium start equally fast, so the gap is the signature.
- Helm's new tab page still uses more graphics work than Helium's plainer one (264 ms against 32 ms per tab), mostly to draw the full-window glow. It still appears sooner.
- Before Helm shipped uBlock's extra lists inside the app, uBlock took 10.2 seconds to get ready on a new profile.
- The tests compared release builds of Helm with Helium 0.22.4.1 on an M5 MacBook with 24 GB of memory, on December 1, 2026. The browsers ran in turns, and each number is a median. The method and raw data are in `bench/RESULTS.md` in the Helm repo.
