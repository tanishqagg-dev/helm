---
title: Save a page with ⌘S
kind: task
synonyms: save page, save as, save web page, save html, download page, cmd s, command s, cmd s hides tabs, cmd s collapses sidebar, cmd s doesn't save, save page shortcut
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Behavior > Use ⌘+S to toggle vertical tabs in Vertical layout
default: On, so ⌘S collapses and expands the tab sidebar instead of saving
helm: Helm starts in the Vertical layout, so ⌘S toggles the sidebar from the first launch. In Chrome, ⌘S always saves the page.
pref: helium.settings.behavior.vertical_collapse_shortcut | boolean | true | true makes ⌘S collapse and expand the sidebar in the Vertical layout; false makes it save the page
related: collapse-sidebar, keyboard-shortcuts, change-keyboard-shortcuts, vertical-tabs
order: 12
source: chrome/browser/ui/browser_command_controller.cc:300
source: chrome/browser/ui/browser_command_controller.cc:1565
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:51
source: chrome/browser/global_keyboard_shortcuts_mac.mm:148
source: chrome/browser/ui/cocoa/main_menu_builder.mm:155
source: chrome/browser/ui/browser_shortcuts/browser_shortcut_metadata.cc
source: chrome/browser/resources/settings/appearance_page/appearance_behavior_page.html:25
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
---

In Helm, ⌘S collapses and expands the tab sidebar instead of saving the page. You can still save with the File menu, give saving its own keys, or turn ⌘S back into Save.

## Save the page now

1. Choose **File** > **Save Page As…** in the menu bar.
2. Pick a name and a folder, then click **Save**.

## Make ⌘S save again

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Behavior**, turn off **Use ⌘+S to toggle vertical tabs in Vertical layout**.

<kbd>⌘S</kbd> now saves the page. To collapse the sidebar, use the toolbar button instead. See [[collapse-sidebar]].

## Keep ⌘S for the sidebar and save with other keys

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **System**, then **Keyboard shortcuts**.
3. Find **Save page as** and click **Add**.
4. Press the keys you want, such as <kbd>⌘⇧S</kbd>, then click **Save**.

See [[change-keyboard-shortcuts]].

## Good to know

- <kbd>⌘S</kbd> only toggles the sidebar in the Vertical layout. In the Classic, Compact and other layouts it saves the page, whatever the setting says.
- **File** > **Save Page As…** shows no shortcut in Helm, even when <kbd>⌘S</kbd> saves.
