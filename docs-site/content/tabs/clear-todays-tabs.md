---
title: Close other unpinned tabs
kind: feature
synonyms: clear, clear today's tabs, close today's tabs, undo clear, close all tabs, close other tabs, clean up tabs, arc clear, tidy sidebar, close everything except pinned
origin: helm
status: shipped
menu: Sidebar > Close other unpinned tabs
default: Shown above your open tabs in the vertical layout
helm: Like Arc's Clear, one click closes your loose tabs and keeps your pins and folders. Helm tells you how many it will close and how many actually closed.
related: vertical-tabs, pinned-tabs, tab-groups, reopen-closed-tab
order: 3
source: patches/helm/ui/clear-row.patch
source: patches/helm/ui/arc-sidebar-order.patch
source: patches/helm/ui/council-clear-undo.patch
source: patches/helm/tabs/bulk-close-tells-the-truth.patch
---

In the sidebar, a thin line sits above your open tabs with **Close 5 other unpinned tabs** at its end. The number is how many tabs it will close. Your pinned tabs, tabs in folders, and the tab you're on stay.

## Steps

1. With vertical tabs, find the line above your open tabs in the sidebar.
2. Click **Close 5 other unpinned tabs**. The line then says how many tabs closed, for example "Closed 5 tabs", with **Undo**.
3. Changed your mind? Click **Undo** within 8 seconds. Exactly those tabs come back, in their space and in the order they were in. After that, the **Tabs** menu can still undo it, and <kbd>⌘⇧T</kbd> reopens them one by one.

## Good to know

- A page with unsaved work can ask to stay open. While it asks, the line says "Closed 4 tabs, 1 waiting". If you keep the page, it says "Closed 4 tabs, 1 stayed open", and **Undo** brings back only the 4 that closed.
- Tabs you close yourself, in this window or another one, are never part of **Undo**.
- A new tab page that was closed comes back as a fresh new tab page.
- With [[spaces]] on, it only closes tabs in the space you're in.
- The line only shows when there's something to close and the sidebar is wide enough to read it. When the sidebar is narrow, it shortens to **Close 5 tabs**. In the narrow icon rail, the line is a short divider.
- Tab groups count as folders, so their tabs stay. See [[tab-groups]].
