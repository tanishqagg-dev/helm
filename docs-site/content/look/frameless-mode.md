---
title: Frameless mode (hide the sidebar and toolbar)
synonyms: hide the toolbar, hide browser ui, zen mode, focus mode, distraction free, auto hide toolbar, auto hide sidebar, hide address bar, kiosk look, minimal browser, show toolbar on hover, toolbar disappeared, address bar missing, turn off frameless mode
origin: helium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Showing and hiding > Hide the sidebar and toolbar until you need them
default: Off
pref: helium.browser.zen_mode | boolean | false | true hides the toolbar and tabs until you hover the window edge
pref: helium.browser.zen_mode_sidebar_pinned | boolean | false | true keeps the tab sidebar showing in Frameless mode
pref: helium.browser.zen_mode_top_chrome_pinned | boolean | false | true keeps the top bar showing in Frameless mode
related: compact-sidebar, collapse-sidebar, expand-tabs-on-hover, browser-layouts
order: 6
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:74
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:43
source: chrome/browser/ui/views/frame/browser_view.cc:1788
source: chrome/browser/global_keyboard_shortcuts_mac.mm
source: chrome/browser/ui/browser_command_controller.cc
source: patches/helm/settings/home-button-and-frameless-pins.patch
---

Hides the toolbar, address bar and tabs so the page fills the window. Move the pointer to the edge of the window and they slide back in.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Showing and hiding**, turn on **Hide the sidebar and toolbar until you need them**.

## Keep part of the browser showing

Two more switches appear under **Hide the sidebar and toolbar until you need them** while it's on:

- **Always show the sidebar** keeps the tab sidebar in view. It shows with tabs in the sidebar. <kbd>⌘S</kbd> does the same, unless you've turned that shortcut off (see [[collapse-sidebar]]).
- **Always show the top bar** keeps the toolbar and address bar in view. <kbd>⌘⇧L</kbd> does the same.

## Good to know

- If the address bar has gone missing, Frameless mode is probably on. Press <kbd>⌘⇧L</kbd> to keep the top bar showing, or turn it off in **Sidebar & tabs** > **Showing and hiding**.
- The [[compact-sidebar]] is off while Frameless mode is on.
- While the sidebar is hidden this way, it slides out when you point at the window's edge.
