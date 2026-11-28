---
title: Graphics acceleration
synonyms: hardware acceleration, GPU acceleration, turn off hardware acceleration, disable GPU, video stutters, screen flickers, black screen, blank page, graphics glitches, GPU process
origin: chromium
status: shipped
path: helm://settings/system
menu: Settings > System > Use graphics acceleration when available
default: On
pref: hardware_acceleration_mode.enabled | boolean | true | false = draw everything without the graphics chip | local
related: warn-before-quitting, proxy-settings
order: 80
source: chrome/browser/resources/settings/system_page/system_page.html.ts:30
source: chrome/browser/gpu/gpu_mode_manager.cc:37
---

Lets Helm use your Mac's graphics chip to draw pages and play video. Turn it off only to test whether a drawing problem, such as flicker or blank pages, comes from graphics.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **System** in the sidebar.
3. Turn **Use graphics acceleration when available** off or on.
4. Click **Relaunch** next to the switch.

## Good to know

- The change only takes effect after a relaunch.
- It applies to every profile.
