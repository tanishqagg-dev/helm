---
title: Preview a link
kind: feature
synonyms: preview link, peek link, glance, quick look link, open link in a popup, look at a link without leaving, link preview, peek at a page, shift click link, option click link, alt click link, modifier click preview, shift click opens new window
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Preview a link with a click
default: Available on every link. ⇧-click previews a link.
pref: helium.helm.tabs.preview_click | integer | 1 | 0 = off (⇧-click opens a new window, ⌥-click downloads), 1 = ⇧-click previews, 2 = ⌥-click previews
related: split-view-drag, reopen-closed-tab, quick-window
order: 11
source: patches/helm/tabs/preview-link.patch
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
source: patches/helm/tabs/preview-click-and-tab-names.patch
source: patches/helm/settings/quickwins-prefs.patch
---

Look at a link without leaving the page you're on. **Preview Link** opens it in a window over the current one, at 80% of its size.

## Steps

1. Hold <kbd>⇧</kbd> and click a link, or right-click it and choose **Preview Link**.
2. Read the page in the window that opens over this one.
3. Close the preview to go back, or choose **Show as Tab** in its menu to keep the page as a tab.

## Choose the key

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, next to **Preview a link with a click**, pick **⇧-click**, **⌥-click** or **Off**.

## Good to know

- With **⌥-click**, a <kbd>⇧</kbd>-click opens the link in a new window, as in Chrome. With **⇧-click**, an <kbd>⌥</kbd>-click downloads the link. **Off** keeps both of Chrome's meanings.
- Only a click you make previews a link. Clicks a page fakes with a script, and links in a preview or quick window, open the usual way.
- To make links from pinned tabs to other sites always open as a preview, turn on **Sidebar & tabs** > **Tab behaviour** > **Preview other sites from pinned tabs**. See [[pinned-tabs]].
- The kept tab opens in the same profile as the page you were on.
