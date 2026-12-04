---
title: Grey icons for sleeping tabs
synonyms: hibernated tabs, differentiate hibernated tabs, faded tab icon, greyed out tab, gray tab icon, sleeping tab look, discarded tab indicator, why is my tab grey
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > General > Differentiate hibernated tabs
default: On
pref: performance_tuning.discard_ring_treatment.enabled | boolean | true | true shows sleeping tabs' icons in grayscale | local
related: memory-saver, tabs-keep-reloading
order: 4
source: chrome/browser/resources/settings/performance_page/performance_page.html.ts:20
source: components/performance_manager/user_tuning/prefs.cc:43
source: patches/helm/ui/track6-address-in-tab.patch
---

Tabs that [[memory-saver|Memory Saver]] or **Sleep tab** have put to sleep show their icon in grey, so you can tell which tabs will load again when you click them.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **General**, turn **Differentiate hibernated tabs** on or off.

## Good to know

- Settings calls sleeping tabs "hibernated" here and "inactive" under **Memory Saver**. They're the same tabs.
- Pinned tabs keep their icon in full colour even before they've loaded, in the sidebar and in tabs on top. See [[pinned-tabs]].
