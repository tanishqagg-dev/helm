---
title: Make Helm use less memory
kind: task
synonyms: save memory, save ram, helm uses too much memory, slow mac, too many tabs, speed up helm, battery, fan noise
origin: helm
status: shipped
path: helm://settings/performance
menu: Settings > Performance
related: memory-saver, energy-saver, ai-mode, how-helm-stays-fast
order: 7
source: patches/helm/memory/memory-saver-default-1h.patch
source: bench/RESULTS.md
---

Helm already puts background tabs to sleep after an hour. You can make it sleep them sooner, and see which tabs use the most.

## Steps

1. Press <kbd>⌘,</kbd> and click **Performance**.
2. Make sure **Memory Saver** is on. Pick **Maximum** to put tabs to sleep after 30 minutes instead of an hour. See [[memory-saver]].
3. To see what's using memory, choose **Window** > **Task Manager** in the menu bar. Select a tab and click **End Process** to stop it.
4. To see which tabs are asleep, go to helm://discards.

## Good to know

- With 30 tabs left alone for 70 minutes, Helm used 882 MB and Helium 3,600 MB. See [[how-helm-stays-fast]].
- On battery, [[energy-saver]] also cuts background work.
- Tabs from the same site already share a page process, up to 5 at a time, so a few tabs from one site cost less than the same number from different sites. See [[same-site-tabs]].
- Running a model on your Mac? Turn on [[ai-mode]] from the command bar (<kbd>⌘E</kbd>). Helm empties its caches until you turn it off.
