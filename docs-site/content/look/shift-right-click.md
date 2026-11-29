---
title: Right-click on sites that block it
synonyms: right click blocked, right click disabled, force context menu, shift right click, can't right click, site blocks copy, enable right click, context menu not showing, save image blocked
origin: helium
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Keyboard shortcuts > ⇧ right-click shows Helm's menu on any page
default: On
pref: helium.browser.shift_right_click_context_menu | boolean | true | true makes Shift-right-click always open Helm's menu
related: picture-in-picture, copy-link-shortcut
order: 31
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:15
source: chrome/browser/ui/browser_ui_prefs.cc:137
source: third_party/blink/renderer/core/input/event_handler.cc:2213
---

Some sites replace or block the right-click menu. Hold <kbd>⇧</kbd> while you right-click and Helm's own menu opens anyway, with options like copy, save image and open link in a new tab.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands** in the sidebar.
2. Under **Keyboard shortcuts**, turn **⇧ right-click shows Helm's menu on any page** on or off.

## Good to know

- While it's on, sites can't use Shift-right-click for their own menus. Turn it off if a web app or game needs Shift-right-click for something of its own.
