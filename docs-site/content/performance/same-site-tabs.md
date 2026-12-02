---
title: Tabs from the same site share a process
kind: feature
synonyms: process per site, renderer process, tabs share memory, same site tabs, too many helm processes, helm helper renderer, activity monitor helm, why one tab froze another, aw snap several tabs, process sharing
origin: helm
status: shipped
default: On, for every site. Up to 5 tabs share a process.
helm: Chrome and Helium only do this for the default search engine's pages. Helm does it for every site.
related: how-helm-stays-fast, memory-saver, use-less-memory, ai-mode
order: 4
source: patches/helm/memory/same-site-tabs-share.patch
source: bench/RESULTS.md
---

Each web page in Helm runs in a page process. When you open several tabs from the same site, Helm puts up to 5 of them in one process instead of giving each its own, which saves memory. It's on for everyone, and there's nothing to set.

## How much it saves

- In Helm's test with 12 tabs from 4 sites, 3 tabs each, Helm used 1,424 MB without sharing and 1,116 MB with it, 21.6% less, 5 minutes after opening them. The tabs ran in 7 page processes instead of 15.
- Sharing didn't slow anything down in that test. Page loads, tab switches and new tabs stayed as fast.
- Tabs that are all from different sites don't change, since there's nothing to share.

## Good to know

- Tabs in one process take turns. If one of them is busy, or paused in Developer Tools, the others in that process wait with it.
- If a shared process crashes, every tab in it shows the crash page at once. Reload each to bring it back.
- A tab with Developer Tools or an AI agent attached keeps its process to itself only while the debugger is attached. A tab from the same site opened meanwhile gets its own process. Once the debugger detaches, new tabs from that site can join the tab's process again.
- In Activity Monitor, page processes show up as **Helm Helper** processes with "Renderer" in the name.
