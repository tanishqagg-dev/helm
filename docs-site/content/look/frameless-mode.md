---
title: Frameless mode
synonyms: hide the toolbar, hide browser ui, zen mode, focus mode, distraction free, auto hide toolbar, auto hide sidebar, hide address bar, kiosk look, minimal browser, show toolbar on hover, toolbar disappeared, address bar missing, turn off frameless mode
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Frameless mode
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
---

Hides the toolbar, address bar and tabs so the page fills the window. Move the pointer to the edge of the window and they slide back in.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, turn on **Frameless mode**.

## Keep part of the browser showing

Two more switches appear under **Frameless mode** once it's on:

- **Always show the top bar** keeps the toolbar and address bar in view. <kbd>⌘⇧L</kbd> turns it on and off.
- **Always show the sidebar** keeps the tab sidebar in view. It only shows in the Vertical layout. <kbd>⌘S</kbd> turns it on and off, unless you've turned that shortcut off (see [[collapse-sidebar]]).

## Good to know

- If the address bar has gone missing, Frameless mode is probably on. Press <kbd>⌘⇧L</kbd> to keep the top bar showing, or turn the mode off in Settings.
- The [[compact-sidebar]] is off while Frameless mode is on.
- While the sidebar is hidden, [[expand-tabs-on-hover|Auto expand tabs on hover]] shows as on and greyed out.
