---
title: Split view by dragging a tab
synonyms: split screen, side by side tabs, two tabs at once, drag tab to edge, split view, tile tabs, safari split view, stop split view when dragging, accidental split view, turn off split drag
origin: chromium
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Tab behaviour > Drag a tab to a page's edge to split
default: On
pref: browser.split_view_drag_and_drop_enabled | boolean | true | true lets you drop a tab or link on the page's left or right edge to open a split view
related: vertical-tabs, keyboard-shortcuts
order: 15
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:35
source: chrome/browser/ui/browser_ui_prefs.cc:167
source: chrome/browser/ui/views/frame/multi_contents_view.cc:978
source: chrome/browser/ui/views/frame/multi_contents_view_drop_target_controller.h:33
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:42
---

Drag a tab or a link to the left or right edge of the page, and Helm shows it side by side with the page you're on. Turn this off if you keep opening split views by accident.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Tab behaviour**, turn **Drag a tab to a page's edge to split** on or off.

## Good to know

- With it off, you can still make a split view. Right-click a tab and click **Add Tab to New Split View**, or press <kbd>⌘⌥N</kbd>.
- Dropping onto a settings page or other Helm page doesn't start a split view. The new tab page works.
