---
title: Collapse the sidebar
synonyms: hide sidebar, hide tabs, shrink sidebar, minimize sidebar, icons only, collapse tabs, expand tabs, toggle sidebar, cmd s, command s, sidebar toggle shortcut, narrow sidebar, show sidebar again
origin: helium
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Keyboard shortcuts > ⌘S shows or hides the sidebar
default: On. ⌘S collapses and expands the sidebar, and the toolbar has a Collapse Tabs button.
pref: helium.settings.behavior.vertical_collapse_shortcut | boolean | true | true makes ⌘S collapse and expand the sidebar with tabs in the sidebar
pref: helium.browser.show_vertical_tabs_collapse_button | boolean | true | true shows the Collapse Tabs button in the toolbar
related: vertical-tabs, expand-tabs-on-hover, compact-sidebar, frameless-mode, toolbar-buttons
order: 3
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:25
source: chrome/browser/ui/browser_ui_prefs.cc:225
source: chrome/browser/ui/browser_ui_prefs.cc:188
source: chrome/browser/ui/browser_command_controller.cc
source: chrome/browser/global_keyboard_shortcuts_mac.mm
source: chrome/browser/ui/views/toolbar/toolbar_view.cc
source: chrome/browser/ui/tabs/vertical_tab_strip_state.h:18
source: patches/helm/look/apple-native-presets-toolbar.patch
source: patches/helm/ui/track7-toolbar-editor.patch
---

Shrinks the tab sidebar to a narrow strip that shows only each tab's icon, so pages get more room. Expand it again the same way.

## Steps

1. Press <kbd>⌘S</kbd>, or click the sidebar button in the toolbar. Its tooltip says **Collapse Tabs**.
2. To bring the full sidebar back, press <kbd>⌘S</kbd> again or click **Expand Tabs**.

## Turn off the ⌘S shortcut

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands** in the sidebar.
2. Under **Keyboard shortcuts**, turn off **⌘S shows or hides the sidebar**.

With the switch off, or in any layout other than Vertical, <kbd>⌘S</kbd> saves the page as it does in Chrome.

## Good to know

- **View** > **Show Sidebar** / **Hide Sidebar** does the same, and **View** > **Reset Sidebar Width** puts the width back to Helm's default. Helm remembers a width for each layout.
- The collapsed sidebar is 42 pixels wide. You can also drag the sidebar's edge to the left until it snaps shut.
- To peek at the full sidebar without expanding it for good, turn on [[expand-tabs-on-hover|Auto expand tabs on hover]].
- In the collapsed sidebar, point at a tab (or move to it with the keyboard) to see its name and site. Opening a folder there briefly expands the sidebar so you can read what's inside; it folds back once the pointer leaves. Pages inside a folder keep a short line at their left edge.
- With the [[compact-sidebar]] on, collapsing the sidebar puts the address bar back in a normal toolbar row across the top.
- In [[frameless-mode]], <kbd>⌘S</kbd> turns **Always show the sidebar** on and off instead.
- To hide the **Collapse Tabs** button, choose **View** > **Customize Toolbar…** and drag the **Sidebar** item off the row. Click its **Sidebar** tile in the palette to bring it back. See [[toolbar-buttons]].
