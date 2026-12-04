---
title: Quick window for links from other apps
kind: setting
synonyms: quick window, little arc, keep on top, always on top, float window, pin window on top, window above other apps, links from mail, links from slack, open links from other apps, small window for links, open in main window, open in helm, peek window
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Open links from other apps in a quick window
default: Off
helm: Like Arc's Little Arc: a link from Mail or Slack opens in a small window of its own, not as a new tab.
pref: helium.helm.tabs.quick_window | boolean | false | true opens links from other apps in a quick window while Helm has a window open
pref: helium.helm.tabs.quick_window_on_top | boolean | false | true keeps new quick windows over other apps' windows
related: preview-link, presets, default-browser
order: 12
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/tabs/presets-turn-spaces-off.patch
source: patches/helm/tabs/preview-click-and-tab-names.patch
source: patches/helm/settings/quickwins-prefs.patch
---

With this on, a web link you click in another app, such as Mail or Slack, opens in a small window of its own instead of a new tab. Read it, close it, or move it into your main window.

## Turn it on

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, turn on **Open links from other apps in a quick window**.

## Keep the page

Click **Open in Helm** in the quick window's toolbar, or choose **File** > **Open in Main Window**. The page moves into a tab of your main window, and the quick window closes.

## Keep it on top

Click **Keep on top** in the quick window's toolbar. The window stays over other apps' windows, so you can read it next to the app the link came from. The button then says **On top**; click it again to let other windows cover it.

Helm remembers your choice: new quick windows start on top too. You can also turn on **Keep quick windows on top** in **Settings** > **Sidebar & tabs** > **Tab behaviour**.

## Good to know

- The quick window is 960 × 680, or your main window's size if that's smaller, centred over it. Its address shows but can't be edited.
- If Helm has no window open, links open normally.
- **Open in main window** is in **Keyboard & commands** > **Shortcuts**, with no key until you give it one.
- The **Arc** card turns this on, and the **Helm**, **Chrome** and **Safari** cards turn it off. See [[presets]].
