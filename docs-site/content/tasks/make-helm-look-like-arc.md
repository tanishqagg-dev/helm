---
title: Make Helm look like Arc
kind: task
synonyms: arc browser, arc style, like arc, sidebar browser, address bar in the sidebar, minimal browser, zen browser
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout
default: Vertical tabs on, compact sidebar off
related: vertical-tabs, compact-sidebar, frameless-mode, more-room-for-pages
order: 2
source: patches/helm/look/compact-sidebar.patch
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts
---

Arc keeps the tabs, the address bar and the buttons in one sidebar and gives the page the rest of the window. Helm gets the same shape with two settings.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Appearance and behavior**.
3. Under **Browser layout**, pick **Vertical** (Helm's default).
4. Turn on **Compact sidebar**. The address bar and buttons move into the sidebar, and pages use the full height of the window.
5. For even less, turn on **Frameless mode**: the sidebar hides until you move the pointer to the edge of the window.

## Good to know

- You can also turn on **Compact sidebar** from the new tab page: press <kbd>⌘T</kbd>, click **Customize**.
- More ways to free up space: [[more-room-for-pages]].
