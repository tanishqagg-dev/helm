---
title: New tab shortcuts
kind: setting
synonyms: shortcut tiles, speed dial, most visited, top sites, favourite sites, add a site to new tab, remove a tile, hide a site from new tab, my shortcuts, quick links, reorder shortcuts, move shortcut, hide shortcuts, shortcut names
origin: helm
status: shipped
path: helm://newtab
menu: New tab page > Customise > Shortcuts
default: Most visited, 1 row, names shown
related: new-tab-page, new-tab-layout
order: 2
source: webui/pages/newtab.js
source: webui/pages/newtab.html
source: patches/helm/ntp/ntp-council-track2.patch
---

The row of site tiles under the search box. It shows your most visited sites, or a list you make yourself, or nothing.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Shortcuts**, pick **Most visited**, **My shortcuts** or **Hidden**.
3. Pick **1 row** or **2 rows**, and turn **Show names** on or off.

## Add, edit, move or remove a shortcut

With **My shortcuts**:

1. Click **Add shortcut** at the end of the row.
2. Type a **Name** and a **URL**, then click **Done**.
3. To change one, hover over it, click the **⋯** button, and pick **Edit shortcut** or **Remove**.
4. To reorder, drag a shortcut to its new place. Or select it with <kbd>Tab</kbd> and press <kbd>⌥</kbd> with an arrow key. Each move offers **Undo**.

With **Most visited**, the **⋯** button has **Don't show on this page**. The notice that follows has **Undo** and **Show all**.

## Good to know

- **My shortcuts** holds up to 10 sites. **Most visited** shows six per row, one per site, with short names. Search results and sign-in pages never show up.
- Hover over a shortcut to see the page's full title and address.
- A brand-new profile has no most visited sites yet, so Helm shows sites from your recent history instead.
