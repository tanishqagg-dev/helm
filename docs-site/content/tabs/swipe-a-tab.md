---
title: Swipe a tab
kind: setting
synonyms: swipe to close, swipe to archive, swipe to pin, trackpad swipe tab, two finger swipe
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Swipe a tab to
default: Close it
pref: helium.helm.look.swipe_action | integer | 0 | 0 = close, 1 = archive, 2 = pin
related: vertical-tabs, archive-unused-tabs, pinned-tabs
order: 10
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/tab-behaviour.patch
---

In the sidebar, swipe left on a tab with two fingers to act on it. Choose what the swipe does: **Close it**, **Archive it** or **Pin it**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, next to **Swipe a tab to**, pick **Close it**, **Archive it** or **Pin it**.

## Good to know

- A short swipe springs back and does nothing.
- Archived tabs wait in **History** > **Recently closed**. See [[archive-unused-tabs]].
