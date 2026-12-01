---
title: Tab groups
kind: feature
synonyms: folders, sidebar folders, new folder, close folder, folders, tab folders, group tabs into folders, group tabs, tab folders, organize tabs, arc spaces, safari tab groups, saved tab groups, tab groups in bookmarks bar, stop pinning tab groups, hide tab groups bookmarks bar, ungroup
origin: chromium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Pin new tab groups
default: Groups show in the bookmarks bar, and new groups are pinned there.
pref: bookmark_bar.show_tab_groups | boolean | true | true shows saved tab groups in the bookmarks bar
pref: auto_pin_new_tab_groups | boolean | true | true pins each new tab group to the bookmarks bar
related: pinned-tabs, bookmarks-bar, vertical-tabs
order: 11
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:152
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:30
source: components/bookmarks/browser/bookmark_utils.cc:466
source: components/saved_tab_groups/public/pref_names.cc:35
source: chrome/browser/ui/tabs/tab_menu_model.cc:479
source: chrome/browser/ui/cocoa/main_menu_builder.mm:539
source: patches/helm/ui/quiet-group-header.patch
source: patches/helm/ui/track6-spaces-folders.patch
source: patches/helm/ui/verify-fixes.patch
---

A tab group keeps related tabs together under one name and colour. You can collapse a group to tuck its tabs away.

## Make a group

1. Right-click a tab.
2. Click **Add Tab to New Group**.

To take a tab out, right-click it and click **Remove From Group**. **Tabs** > **Group Tab** in the menu bar also groups the current tab.

## Stop groups from showing in the bookmarks bar

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Bookmarks bar**, turn off **Tab groups in the bookmarks bar**.
3. To stop new groups being pinned there, click **Sidebar & tabs** and, under **Tab behaviour**, turn off **Pin new tab groups**.

## Good to know

- In the sidebar, tab groups are folders: a folder icon that shows whether it's open, the name ("Folder" until you name it), a chevron, and the tabs under it. A small gap after an open folder shows where it ends. After eight tabs, **Show more** and **Show less** keep it short.
- Helm's commands call them folders: **New folder**, **Next folder**, **Previous folder**, **Close folder** and **New tab in this folder**. With [[spaces]] on, they become spaces.
- Select several tabs first (hold <kbd>⌘</kbd> and click them) to group them all at once. The menu item then reads **Add Tabs to New Group**.
- Groups only show in the bookmarks bar when the bar itself is showing. See [[bookmarks-bar]].
