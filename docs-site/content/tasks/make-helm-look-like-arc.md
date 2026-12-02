---
title: Make Helm look like Arc
kind: task
synonyms: arc browser, arc style, like arc, sidebar browser, address bar in the sidebar, minimal browser, zen browser
origin: helm
status: shipped
path: helm://settings/appearance
menu: Settings > Sidebar & tabs > Layout
default: Already on: vertical tabs, the toolbar in the sidebar, the Graphite colour
related: vertical-tabs, compact-sidebar, frameless-mode, more-room-for-pages
order: 2
source: patches/helm/look/compact-sidebar.patch
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts
---

Arc keeps the tabs, the address bar and the buttons in one sidebar and gives the page the rest of the window. Helm gets the same shape with two settings.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, next to **Tabs**, pick **In the sidebar** (Helm's default).
3. Check that **Toolbar in the sidebar** is on (it is by default). The address bar and buttons sit in the sidebar, and pages use the full height of the window.
4. For even less, under **Showing and hiding**, turn on **Hide the sidebar and toolbar until you need them**: the sidebar hides until you move the pointer to the edge of the window.
5. To work like Arc in one step, click the **Arc** card under **Look** > **Work like…**. See [[presets]].

Coming from Arc? On Helm's first run, setup's **Bring your cargo** step imports your Arc spaces, pinned tabs and favourites. See [[setup]].

## Good to know

- Helm also borrows Arc's **Clear** button, newest tabs on top, swipe to close, and the ⌘T search card. See [[clear-todays-tabs]] and [[new-tab-search-card]].
- More ways to free up space: [[more-room-for-pages]].
