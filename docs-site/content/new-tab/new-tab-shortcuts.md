---
title: New tab shortcuts
kind: setting
synonyms: shortcut tiles, speed dial, most visited, top sites, favourite sites, add a site to new tab, remove a tile, hide a site from new tab, my shortcuts, quick links
origin: helm
status: shipped
path: helm://newtab
menu: ⌘T > Customise > Shortcuts
default: Most visited, shown
related: new-tab-page, new-tab-background
order: 2
source: webui/pages/newtab.js
source: webui/pages/newtab.html
---

The row of site tiles under the search box. It shows your most visited sites, or a list you make yourself.

## Steps

1. Press <kbd>⌘T</kbd>, then click **Customise** in the bottom right.
2. Under **Shortcuts**, pick **Most visited** or **My shortcuts**.
3. To hide the row, turn off **Show shortcuts**.

## Add, edit or remove a shortcut

With **My shortcuts**:

1. Click **Add shortcut** at the end of the row.
2. Type a **Name** and a **URL**, then click **Done**.
3. To change one, hover over it, click the **⋯** button, and pick **Edit shortcut** or **Remove**.

With **Most visited**, the **⋯** button has **Don't show on this page**. The notice that follows has **Undo** and **Show all**.

## Good to know

- **My shortcuts** holds up to 10 sites. **Most visited** shows six, one per site, with short names. Search results and sign-in pages never show up.
- Hover over a shortcut to see the page's full title and address.
- A brand-new profile has no most visited sites yet, so Helm shows sites from your recent history instead.
