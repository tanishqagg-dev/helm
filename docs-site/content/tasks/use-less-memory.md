---
title: Make Helm use less memory
kind: task
synonyms: save memory, save ram, helm uses too much memory, slow mac, too many tabs, speed up helm, battery, fan noise
origin: helm
status: shipped
path: helm://settings/performance
menu: Settings > Performance
related: memory-saver, energy-saver
order: 7
source: patches/helm/memory/memory-saver-default-1h.patch
---

Helm already puts background tabs to sleep after an hour. You can make it sleep them sooner, and see which tabs use the most.

## Steps

1. Press <kbd>⌘,</kbd> and click **Performance**.
2. Make sure **Memory Saver** is on. Pick **Maximum** to put tabs to sleep after 30 minutes instead of an hour. See [[memory-saver]].
3. To see what's using memory, choose **Window** > **Task Manager** in the menu bar. Select a tab and click **End Process** to stop it.
4. To see which tabs are asleep, go to helm://discards.

## Good to know

- Helm measured 36% less memory (1.9 GB down to 1.2 GB) with 7 of 9 background tabs asleep.
- On battery, [[energy-saver]] also cuts background work.
