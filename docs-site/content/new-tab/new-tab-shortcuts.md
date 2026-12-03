---
title: New tab shortcuts
kind: setting
synonyms: bookmarks on new tab, favourites folder on new tab, start page from bookmarks, bookmark tiles, shortcut tiles, speed dial, most visited, top sites, favourite sites, add a site to new tab, remove a tile, hide a site from new tab, my shortcuts, quick links, reorder shortcuts, move shortcut, hide shortcuts, shortcut names
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise > Shortcuts
default: Most visited, 1 row, names shown
related: new-tab-page, new-tab-layout
order: 2
source: webui/pages/newtab.js
source: webui/pages/newtab.html
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/ntp/start-page-from-a-bookmarks-folder.patch
source: patches/helm/settings/new-tab-page-options.patch
---

The row of site tiles under the search box. It shows your most visited sites, a list you make yourself, a bookmarks folder, or nothing.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Shortcuts**, pick **Most visited**, **My shortcuts**, **Bookmarks** or **Hidden**.
3. Pick **1 row** or **2 rows**, and turn **Show names** on or off.

## Add, edit, move or remove a shortcut

With **My shortcuts**:

1. Click **Add shortcut** at the end of the row.
2. Type a **Name** and a **URL**, then click **Done**.
3. To change one, hover over it, click the **⋯** button, and pick **Edit shortcut** or **Remove**.
4. To reorder, drag a shortcut to its new place. Or select it with <kbd>Tab</kbd> and press <kbd>⌥</kbd> with an arrow key. Each move offers **Undo**.

## Show a bookmarks folder

1. Under **Shortcuts**, pick **Bookmarks**.
2. **Choose bookmark folder** shows at once. Pick a folder there. The first choice, **Automatic: Favourites, or the bookmarks bar**, uses a folder called Favourites (or Favorites) if you have one, and the bookmarks bar if not.

The tiles are the folder's sites, in the folder's order. To change them, edit the folder in Bookmarks: the tiles follow straight away. Folders inside it are skipped, and the tiles have no **⋯** menu.

## Reset shortcut tiles

With **Most visited** or **My shortcuts**, **Reset shortcut tiles** in **Customise** removes the shortcuts you added and brings back the sites you hid from **Most visited**. A notice offers **Undo**. **Reset appearance and layout**, at the bottom of the panel, leaves your tiles alone.

## Hide a most visited site

With **Most visited**, the **⋯** button has **Don't show on this page**. The notice that follows has **Undo** and **Show all**.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Next to **Shortcuts**, pick **Most visited**, **My shortcuts**, **Bookmarks** or **Hidden**, and set **Rows of shortcuts** to **1** or **2**. Under **Show**, tick or untick **Shortcut names**.
3. With **Bookmarks**, **Choose bookmark folder** shows right under it. Pick a folder, or **Automatic: Favourites, or the bookmarks bar**.

Editing your own shortcuts, and **Reset shortcut tiles**, happen on the page itself: **Your photo and shortcut tiles** at the bottom of Settings opens its **Customise** panel.

## Good to know

- **My shortcuts** holds up to 10 sites. **Most visited** shows six per row, one per site, with short names. Search results and sign-in pages never show up.
- Hover over a shortcut to see the page's full title and address.
- A brand-new profile has no most visited sites yet, so Helm shows sites from your recent history instead.
