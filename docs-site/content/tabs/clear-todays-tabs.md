---
title: Clear today's tabs
kind: feature
synonyms: clear, undo clear, close all tabs, close today's tabs, clean up tabs, arc clear, tidy sidebar, close everything except pinned
origin: helm
status: shipped
menu: Sidebar > Clear
default: Shown above today's tabs in the vertical layout
helm: Like Arc, a Clear button closes the day's loose tabs and keeps your pins and folders.
related: vertical-tabs, pinned-tabs, tab-groups, reopen-closed-tab
order: 3
source: patches/helm/ui/clear-row.patch
source: patches/helm/ui/arc-sidebar-order.patch
source: patches/helm/ui/council-clear-undo.patch
---

In the sidebar, a thin line with **Clear** at its end sits above today's tabs. Click **Clear** to close them all at once. Your pinned tabs, tabs in folders, and the tab you're on stay.

## Steps

1. With vertical tabs, find the line above today's tabs in the sidebar.
2. Click **Clear** at its end. The line then reads "Closed 5 tabs" with **Undo**.
3. Changed your mind? Click **Undo** within 8 seconds and the tabs come back where they were. After that, <kbd>⌘⇧T</kbd> still reopens them one by one.

## Good to know

- With [[spaces]] on, **Clear** only closes tabs in the space you're in.
- **Clear** only shows when it would close something and the sidebar is wide enough to read it. In the narrow icon rail, the line is a short divider.
- Tab groups count as folders, so their tabs stay. See [[tab-groups]].
