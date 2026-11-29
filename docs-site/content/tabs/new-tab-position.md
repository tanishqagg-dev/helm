---
title: Where new tabs open
synonyms: new tab position, new tabs at the top, new tabs at the bottom, new tab next to current, where new tabs open, cmd t position, new tab placement, open tab beside, newest tabs on top, new tab at the end
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > New tabs open
default: At the top
pref: helium.helm.tabs.new_tab_position | integer | 1 | 0 = at the bottom, 1 = at the top (under the pinned tabs, newest first), 2 = next to this tab
pref: helium.browser.new_tab_next_to_active | boolean | false | Helium's older switch for the same thing
related: vertical-tabs, after-closing-a-tab, tab-groups
order: 13
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/tab-behaviour.patch
---

Chooses where a new tab goes when you press <kbd>⌘T</kbd>, use **File** > **New Tab**, or click the **New Tab** row: **At the top** of today's tabs (newest first, like Arc), **At the bottom**, or **Next to this tab**.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, next to **New tabs open**, pick **At the top**, **At the bottom** or **Next to this tab**.

## Good to know

- With tabs across the top, **At the top** and **At the bottom** both put the new tab at the end.
- A tab added to a group stays where the group puts it.
- Links you open from a page still open next to it.
- Helium's older switch for this, `helium.browser.new_tab_next_to_active`, no longer has a row in Settings.
