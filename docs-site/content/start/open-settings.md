---
title: Open Settings
kind: task
synonyms: settings window, settings opens in a window, settings, preferences, options, where are settings, open preferences, cmd comma, ⌘,, settings page, configure helm, find a setting, search settings
origin: chromium
status: shipped
path: helm://settings
menu: Helm > Settings…
default: -
related: menu-bar, helm-pages, what-helm-changes
order: 1
source: chrome/browser/ui/cocoa/main_menu_builder.mm
source: chrome/browser/resources/settings/settings_menu/settings_menu.html
source: patches/helm/look/settings-like-system-settings.patch
source: patches/helm/look/settings-search-goes-to-control.patch
source: patches/helm/settings/one-settings-window.patch
---

Press ⌘, in any Helm window to open Settings. Most of what these docs describe lives there.

## Steps

1. Press <kbd>⌘,</kbd>. You can also choose **Helm** > **Settings…** in the menu bar, or type `helm://settings` in the address bar.
2. Pick a section in the sidebar on the left.
3. Or type in **Search settings** at the top. Helm jumps to the first match, and <kbd>⏎</kbd> puts you on its control. Searches use everyday words too: "tab position" finds **New tabs open**, and "translucent" finds **Sidebar material**.

## The sections

| Sidebar item | What's in it |
|---|---|
| **Profiles** | Your profile, and importing from other browsers |
| **Look** | Presets, colour, material, corners, size, app icon |
| **Sidebar & tabs** | Layout, tab rows, how tabs behave, showing and hiding the sidebar |
| **Toolbar & address** | Toolbar buttons, the address field, the command bar, the bookmarks bar |
| **Motion** | How much and how Helm animates |
| **New tab page** | The moving glow, and a link to the page's own Customise |
| **Keyboard & commands** | Shortcuts, shortcut switches, menu wording |
| **Website content** | Text size, fonts, page zoom, page filters and protected content |
| **Privacy and security** | Cookies, site permissions, clearing data, secure DNS |
| **Performance** | Memory Saver and Energy Saver |
| **Search engine** | The default engine and suggestions |
| **Default browser** | Make Helm your default browser |
| **On startup** | What opens when Helm starts |
| **Languages** | Languages and spell check |
| **Downloads** | Where files go |
| **Accessibility** | Increase contrast, captions, focus highlight and more |
| **System** | Hardware acceleration, proxy, letting AI agents control Helm |
| **Reset settings** | Put everything back |
| **Extensions** | Opens helm://extensions |
| **About Helm** | Version and updates |

## Good to know

- Settings opens in its own window, centred over the window you're in, with no address bar or tabs. Each profile has one: <kbd>⌘,</kbd> brings it to the front, and links that open a part of Settings (such as **⋮** > **Appearance…**) move it there.
- A new Settings window opens on the page you used last.
- In Incognito and Guest windows, and when you type `helm://settings` in the address bar, Settings opens in a tab instead.
- Settings looks like the Mac's own System Settings: grouped lists, Mac switches and pop-up menus.
- Each setting page in these docs gives a `helm://settings/...` address. Paste it into the address bar to go straight there.
- Older versions of macOS may show the menu item as **Preferences…**. <kbd>⌘,</kbd> works either way.
- The new tab page's background and shortcuts aren't in Settings. They're in the new tab page's **Customise** panel. See [[new-tab-page]].
