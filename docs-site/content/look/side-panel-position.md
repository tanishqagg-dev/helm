---
title: Side panel position
synonyms: side panel left, side panel right, move side panel, reading list position, bookmarks panel side, customize panel position, panel on the left
origin: chromium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Side panel
default: Right
pref: side_panel.is_right_aligned | boolean | true | true puts the side panel on the right, false on the left
related: vertical-tabs-on-right, themes
order: 15
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:165
source: chrome/browser/ui/side_panel/side_panel_prefs.cc:40
source: helium-chromium/patches/helium/settings/simplify-side-panel-position.patch
---

The side panel holds things like bookmarks, the reading list and history. This setting picks which edge of the window it opens on.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, next to **Side panel**, pick **Left** or **Right**.

## Good to know

- The tab sidebar is separate. To move it, see [[vertical-tabs-on-right]].
