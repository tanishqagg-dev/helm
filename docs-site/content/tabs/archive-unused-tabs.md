---
title: Archive unused tabs
kind: setting
synonyms: archive tabs, auto close old tabs, close unused tabs, tab cleanup, arc archive, tabs close themselves, where did my tab go
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Archive unused tabs
default: Never
pref: helium.helm.tabs.auto_archive_hours | integer | 0 | 0 = never; 12, 24 or 168 hours
related: clear-todays-tabs, memory-saver, reopen-closed-tab
order: 9
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/tab-behaviour.patch
---

Closes tabs you haven't looked at for a while: after **12 hours**, **1 day** or **1 week**. They wait in History so you can bring them back.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, next to **Archive unused tabs**, pick **Never**, **12 hours**, **1 day** or **1 week**.

## Good to know

- With [[spaces]] on, it only archives tabs in the space you're in.
- Archived tabs are in **History** > **Recently closed**.
- These always stay open: pinned tabs and favourites, tabs in a group or split view, the tab you're on, and tabs playing sound, sharing your screen or camera, in picture-in-picture, or with unsaved changes.
- To close your other unpinned tabs right now, see [[clear-todays-tabs]].
