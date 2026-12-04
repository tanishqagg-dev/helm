---
title: Side panel position
synonyms: reading list panel, bookmarks panel, web panels, side panel left, side panel right, move side panel, reading list position, bookmarks panel side, customize panel position, panel on the left
origin: chromium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Side panel
default: Right
pref: side_panel.is_right_aligned | boolean | true | true puts the side panel on the right, false on the left
related: vertical-tabs-on-right, web-panels, themes
order: 15
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:165
source: chrome/browser/ui/side_panel/side_panel_prefs.cc:40
source: helium-chromium/patches/helium/settings/simplify-side-panel-position.patch
source: patches/helm/tabs/reading-list-and-bookmarks-panels.patch
---

The side panel holds your reading list and bookmarks, the agent panel and your [[web-panels]]. This setting picks which edge of the window it opens on.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, next to **Side panel**, pick **Left** or **Right**.

## Good to know

- Open the panels with the **Reading list panel** and **Bookmarks panel** commands: run them from the command bar (<kbd>⌘E</kbd>), or give them keys in **Keyboard & commands** > **Shortcuts**. They have no keys to start with.
- The top of the side panel has a button for each panel, so you can switch between them, and **+** to add the page you're on as a web panel. See [[web-panels]].
- History opens as its own page, with <kbd>⌘Y</kbd>, not in the side panel.
- The tab sidebar is separate. To move it, see [[vertical-tabs-on-right]].
