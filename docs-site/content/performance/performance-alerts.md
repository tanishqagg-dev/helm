---
title: Performance issue alerts
synonyms: performance notifications, slow tabs alert, high cpu warning, tab using too much memory notification, turn off performance alerts, performance suggestions
origin: chromium
status: shipped
path: helm://settings/performance
menu: Settings > Performance > General > Performance issue alerts
default: On
pref: performance_tuning.intervention_notification.enabled | boolean | true | true lets Helm suggest fixes when it detects a performance issue | local
related: memory-saver, tab-hover-previews
order: 7
source: chrome/browser/resources/settings/performance_page/performance_page.html.ts:13
source: components/performance_manager/user_tuning/prefs.cc:45
---

Helm can notify you when it detects a performance issue and suggest a way to fix it.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Performance**.
3. Under **General**, turn **Performance issue alerts** on or off.

## Good to know

- To see how much memory each tab uses, turn on memory usage in tab hover previews. See [[tab-hover-previews]].
