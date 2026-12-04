---
title: New tab shortcuts
kind: setting
synonyms: bookmarks on new tab, favourites folder on new tab, start page from bookmarks, bookmark tiles, shortcut tiles, speed dial, speed dial groups, shortcut groups, tabs above shortcuts, shortcut folders, folder of shortcuts, most visited, top sites, favourite sites, add a site to new tab, remove a tile, hide a site from new tab, my shortcuts, quick links, reorder shortcuts, move shortcut, hide shortcuts, shortcut names, more shortcuts, more than 12 shortcuts, columns, tile size, bigger tiles, smaller tiles
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise > Shortcuts
default: Most visited, 1 row, automatic columns, medium tiles, names shown, one group
related: new-tab-page, new-tab-layout
order: 2
pref: helium.helm.ntp.settings | dictionary | {} | Among the Customise choices: `mode` ("most", "mine", "folder" or "hidden", for the first group), `folder`, `rows` (1, 2, 3, or 0 for all), `cols` ("auto" or 4 to 8), `size` ("small", "medium" or "large") and `labels`
pref: helium.helm.ntp.dials | dictionary | {} | Your shortcut groups: `groups` (each with `id`, `name`, `kind`, `folder` and `items`, where an item is a shortcut `{name, url}` or a folder `{id, name, items}`), `active` (the group shown) and `hidden` (most visited sites you hid)
source: webui/pages/newtab.js
source: webui/pages/newtab.html
source: webui/pages/boot.js
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/ntp/start-page-from-a-bookmarks-folder.patch
source: patches/helm/ntp/speed-dial-groups.patch
source: patches/helm/settings/new-tab-page-options.patch
source: patches/helm/settings/look-page-glow-panels-new-tab.patch
---

The site tiles under the search box. They show your most visited sites, a list you make yourself, a bookmarks folder, or nothing. You can have as many rows as you like, pick the number of columns and the tile size, sort shortcuts into folders, and keep several groups, such as Work and Reading, each with its own tiles.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Shortcuts**, pick **Most visited**, **My shortcuts**, **Bookmarks** or **Hidden**.
3. Pick how many rows: **1 row**, **2 rows**, **3 rows** or **All**.
4. Pick how many in a row: **Auto** or **4** to **8**. **Auto** fits six medium tiles, seven small or five large, and wraps in a narrow window.
5. Pick a size: **Small**, **Medium** or **Large**. Turn **Show names** on or off.

## Add, edit, move or remove a shortcut

With **My shortcuts**:

1. Click **Add shortcut** at the end of the tiles.
2. Type a **Name** and a **URL**, then click **Done**.
3. To change one, hover over it and click the **⋯** button, or right-click it. Pick **Edit shortcut** or **Remove**.
4. To reorder, drag a shortcut to the side of another. A bar shows where it lands. Or select it with <kbd>Tab</kbd> and press <kbd>⌥</kbd> with an arrow key.

Every change offers **Undo**.

## Folders

1. Drag a shortcut onto the middle of another. A ring shows round its icon, and the two become a folder.
2. Drop more shortcuts on the folder to add them.
3. Click the folder to open it in place of the tiles. Its name is at the top: click it to rename the folder.
4. To leave, click the back button with the group's name, or press <kbd>esc</kbd>.

In an open folder, **Add shortcut** adds to the folder. To take a shortcut out, drag it onto the back button, or pick **Move out of folder** from its **⋯** menu. A folder's **⋯** menu has **Open folder**, **Rename folder** and **Remove folder**. A folder you empty goes away.

## Groups

1. In **Customise**, under **Shortcuts**, click **Add a group**.
2. Type its name and press <kbd>⏎</kbd>. A new group starts as your own shortcuts, empty.
3. The group names now sit above the tiles. Click one to show its tiles. The next new tab opens on the last group you picked.

To change a group, click the arrow next to its name, or right-click the name:

- **Rename group**. Or double-click the name.
- **My shortcuts**, **Most visited** or **Bookmarks folder**: what the group shows. **Choose folder…** picks the folder.
- **Move left** and **Move right**. Or drag the name, or select it and press <kbd>⌥</kbd> with an arrow key.
- **Delete group**, with **Undo**.

The **+** after the names adds another group. To move a shortcut to another of your groups, drag it onto the group's name, or pick **Move to** and the group from its **⋯** menu.

With more than one group, **Shortcuts** in **Customise** sets what the group on screen shows. **Hidden** hides every group. Rows, columns, size and names apply to all groups.

## Show a bookmarks folder

1. Under **Shortcuts**, pick **Bookmarks**. Or, for a group, pick **Bookmarks folder** in its menu.
2. **Choose bookmark folder** shows at once. Pick a folder there. The first choice, **Automatic: Favourites, or the bookmarks bar**, uses a folder called Favourites (or Favorites) if you have one, and the bookmarks bar if not.

The tiles are the folder's sites, in the folder's order. To change them, edit the folder in Bookmarks: the tiles follow straight away. Folders inside it are skipped, and the tiles have no **⋯** menu. A group showing a folder takes the folder's name until you rename it.

## Reset shortcut tiles

With **Most visited** or **My shortcuts**, **Reset shortcut tiles** in **Customise** removes the shortcuts and folders in the group on screen, and brings back the sites you hid from **Most visited**. A notice offers **Undo**. **Reset appearance and layout**, at the bottom of the panel, leaves your tiles and groups alone.

## Hide a most visited site

With **Most visited**, the **⋯** button has **Don't show on this page**. The notice that follows has **Undo** and **Show all**.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Next to **Shortcuts**, pick **Most visited**, **My shortcuts**, **Bookmarks** or **Hidden**, set **Rows of shortcuts** to **1**, **2**, **3** or **All**, **Shortcuts in a row** to **Auto** or **4** to **8**, and **Shortcut size** to **Small**, **Medium** or **Large**. Under **Show**, tick or untick **Shortcut names**. With groups, these are the first group's.
3. With **Bookmarks**, **Choose bookmark folder** shows right under it. Pick a folder, or **Automatic: Favourites, or the bookmarks bar**.

Groups, folders and your own shortcuts are set on the page itself: **Your photo and shortcut tiles** at the bottom of Settings opens its **Customise** panel.

## Good to know

- **Most visited** shows up to 24 sites, one per site, with short names. Search results and sign-in pages never show up.
- Hover over a shortcut to see the page's full title and address. Hover over a folder to see how many shortcuts it holds.
- A brand-new profile has no most visited sites yet, so Helm shows sites from your recent history instead.
- With one group, nothing above the tiles changes: there are no group names until you add a second group.
- Your groups, shortcuts and hidden sites are saved in your profile (`helium.helm.ntp.dials`), so every open new tab page shows the same ones. Shortcuts you made before groups came along are in the first group, unchanged.
- Switching groups and opening a folder fade the tiles briefly. With **Look** > **Motion** set to **Off**, they change at once.
