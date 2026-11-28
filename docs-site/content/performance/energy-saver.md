---
title: Energy Saver
synonyms: battery saver, save battery, battery life, low power mode, helm drains battery, power saving, laptop battery, unplugged, turn off energy saver, choppy video on battery, smooth scrolling off
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > Power > Energy Saver
default: On when your battery is at 20% or lower
pref: performance_tuning.battery_saver_mode.state | integer | 1 | 0 = off, 1 = at 20% battery or lower, 2 = whenever the Mac is unplugged | local
related: memory-saver, preload-pages
order: 5
source: chrome/browser/resources/settings/performance_page/battery_page.html.ts
source: chrome/browser/resources/settings/performance_page/performance_page_index.html.ts
source: components/performance_manager/user_tuning/prefs.cc:39
source: components/performance_manager/public/user_tuning/prefs.h:53
source: chrome/browser/performance_manager/user_tuning/battery_saver_mode_manager.cc:513
---

Energy Saver makes your battery last longer by limiting background activity and visual effects, such as smooth scrolling and video frame rates. It only shows on a Mac with a battery.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **Power**, turn **Energy Saver** on or off.
4. With it on, pick **Turn on only when your battery is at 20% or lower** or **Turn on when your computer is unplugged**.

## Good to know

- The **Power** section is missing on Macs without a battery, such as an iMac or Mac mini.
- If videos look less smooth or scrolling feels jumpy on battery, Energy Saver may be on.
