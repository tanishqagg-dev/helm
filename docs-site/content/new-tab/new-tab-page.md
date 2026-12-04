---
title: New tab page
kind: feature
synonyms: new tab, ntp, start page, home page, speed dial, blank tab, google style start page, newtab, customise, customize, customise new tab
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise (bottom right)
default: Helm's search page, with your most visited sites, following the window's light or dark look
helm: Helm draws its own new tab page, in the shape of google.com. There's no AI on it.
related: new-tab-search-card, new-tab-background, new-tab-shortcuts, new-tab-layout, new-tab-sections, search-from-the-new-tab-page
order: 1
source: webui/pages/newtab.html
source: webui/pages/newtab.js
source: patches/helm/ntp/native-new-tab-page.patch
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/ntp/ntp-owns-focus.patch
pref: helium.helm.ntp.settings | dictionary | {} | The Customise panel's choices: background, layout, shortcuts, rows, columns, tile size, names, logo, sections, dim and blur
pref: helium.helm.ntp.dials | dictionary | {} | Your shortcut groups, your own shortcuts and folders, and the most visited sites you hid. See [[new-tab-shortcuts]]
source: patches/helm/look/experience-preset-format.patch
source: patches/helm/settings/new-tab-page-options.patch
---

Helm's new tab page is a search page: the Helm mark, one search box, and a row of shortcuts to sites. It follows the window's light or dark look. The **Customise** button in the bottom right changes everything on it.

## Steps

1. Press <kbd>⌘T</kbd>. (If you set **⌘T opens** to **Search card**, press <kbd>⏎</kbd> with nothing typed; see [[new-tab-search-card]].)
2. Click **Customise** in the bottom right corner.
3. Change any section. Changes apply at once.
4. Close the panel with the ✕, <kbd>esc</kbd>, or a click outside it.

The page slides aside while the panel is open, so you can still see the search box.

## What the Customise panel has

| Section | Choices | Page |
|---|---|---|
| **Background** | Automatic (default), Plain, Aurora, Paper, Your photo | [[new-tab-background]] |
| **Layout** | Centred (default), Left, Search only; **Show the Helm logo** | [[new-tab-layout]] |
| **Shortcuts** | Most visited (default), My shortcuts, Bookmarks (a folder you pick), Hidden; 1, 2 or 3 rows, or all; Auto or 4 to 8 in a row; Small, Medium or Large; **Show names**; **Add a group** | [[new-tab-shortcuts]], [[new-tab-layout]] |
| **Sections** | **Recently closed** and **Reading list**, both off | [[new-tab-sections]] |
| **Reset shortcut tiles** | Removes the shortcuts and folders in the group on screen and brings back sites you hid, with **Undo** | [[new-tab-shortcuts]] |
| **Reset appearance and layout** | Puts the choices above back to Helm's, with **Undo**. Your shortcut tiles stay, and your photo stays saved. | |

## Good to know

- **Settings** > **New tab page** has the same options (all but the photo and your own shortcuts), **Choose bookmark folder** for **Bookmarks**, the **Moving glow** switch, and **Your photo and shortcut tiles**, which opens this panel. Changes there show on open new tab pages straight away.
- **Reset appearance and layout** in Settings does what the panel's button does: the options go back to Helm's, with **Undo** for 10 seconds. Your shortcut tiles stay, and your photo stays saved.
- When a new tab page opens, the cursor is in its search box, not the address bar. Press <kbd>⌘L</kbd> to jump to the address bar, or <kbd>/</kbd> to come back to the box.
- The box has a steady ring in your accent colour. With **Ink**, it uses the macOS focus colour.
- Light or dark follows **Mode** in **Settings** > **Look**, not a setting on this page. See [[light-and-dark]].
- The app icon and the compact sidebar used to be in this panel. They're in Settings now: **Look** and **Sidebar & tabs**. See [[app-icon]] and [[compact-sidebar]].
- The panel's choices are also saved in your profile (`helium.helm.ntp.settings`), so a **Work like…** card can set them and every open new tab page follows. A card can switch the shortcuts to **Bookmarks**, but the folder stays yours. Your shortcut groups, shortcuts and hidden sites are in their own pref (`helium.helm.ntp.dials`), so a card never changes them. See [[presets]].
